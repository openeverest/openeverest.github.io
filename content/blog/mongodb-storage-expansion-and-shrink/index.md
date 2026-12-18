---
title: "Grow and Shrink MongoDB Storage in OpenEverest"
date: 2026-12-18T15:00:00+03:00
draft: false
image:
  url: mongo-storage-shrink.png
toc: true
authors:
  - spron-in
tags:
  - mongodb
  - storage
  - kubernetes
  - autoscaling
  - openeverest
summary: "OpenEverest can expand MongoDB volumes online and reclaim over-provisioned capacity through a guarded, data-preserving shrink. Here is how the workflow works and what it means for teams moving MongoDB to infrastructure they control."
---

<style>
.mongo-storage-flow{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:1.5rem 0 2rem}
.mongo-storage-flow>div{position:relative;min-height:92px;padding:14px;border:1px solid #dce2ec;border-radius:10px;background:#f7f9fc}
.mongo-storage-flow>div:not(:last-child)::after{content:"→";position:absolute;right:-12px;top:31px;z-index:1;color:#7790de;font-size:20px;font-weight:700}
.mongo-storage-flow b{display:block;margin-bottom:5px;color:#161641;font-size:14px}
.mongo-storage-flow span{display:block;color:#5f6b7d;font-size:13px;line-height:1.4}
.mongo-resize-ui{display:block;width:100%;max-width:480px;height:auto;margin:1.5rem auto 2rem}
.mongo-shrink{margin:1.75rem 0 2.25rem;border:1px solid #dce2ec;border-radius:14px;overflow:hidden;background:#fff;color:#161641;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
.mongo-shrink-head{display:flex;justify-content:space-between;gap:1rem;align-items:flex-end;padding:18px 20px 14px;background:#f7f9fc;border-bottom:1px solid #dce2ec}
.mongo-shrink-head h3{margin:0;color:#161641;font-size:19px}
.mongo-shrink-head p{margin:3px 0 0;color:#657188;font-size:13px}
.mongo-shrink-live{font-size:12px;color:#047857;background:#e8f7f0;border:1px solid #a7dbc8;border-radius:999px;padding:4px 9px;white-space:nowrap}
.mongo-shrink-tabs{display:flex;flex-wrap:wrap;background:#f7f9fc;border-bottom:1px solid #dce2ec}
.mongo-shrink-tabs button{flex:1 1 145px;appearance:none;border:0;border-right:1px solid #dce2ec;border-bottom:2px solid transparent;background:transparent;color:#657188;padding:11px 10px;font:inherit;font-size:13px;font-weight:650;cursor:pointer}
.mongo-shrink-tabs button:last-child{border-right:0}
.mongo-shrink-tabs button:hover{background:#eef2f8;color:#161641}
.mongo-shrink-tabs button[aria-selected="true"]{background:#fff;color:#161641;border-bottom-color:#0aa66e}
.mongo-shrink-tabs button:focus-visible{outline:2px solid #0aa66e;outline-offset:-3px}
.mongo-shrink svg{display:block;width:100%;height:auto;min-height:260px;background:linear-gradient(180deg,#fff 0%,#fbfcfe 100%)}
.mongo-shrink-caption{display:grid;grid-template-columns:180px 1fr;gap:18px;align-items:center;padding:14px 20px 18px;border-top:1px solid #e5e9f0}
.mongo-shrink-caption strong{font-size:14px;color:#161641}
.mongo-shrink-caption p{margin:0;color:#5f6b7d;font-size:13px;line-height:1.55}
.mongo-shrink .disk{transition:height .35s ease,y .35s ease,fill .25s ease,opacity .25s ease}
.mongo-shrink .pod{transition:opacity .25s ease}
.mongo-shrink .sync-path{stroke-dasharray:7 6;animation:mongo-sync 1.2s linear infinite}
@keyframes mongo-sync{to{stroke-dashoffset:-13}}
@media (prefers-reduced-motion:reduce){.mongo-shrink .disk,.mongo-shrink .pod{transition:none}.mongo-shrink .sync-path{animation:none}}
@media (max-width:720px){.mongo-storage-flow{grid-template-columns:1fr 1fr}.mongo-storage-flow>div:nth-child(2)::after{display:none}.mongo-shrink-head{align-items:flex-start}.mongo-shrink-live{display:none}.mongo-shrink-caption{grid-template-columns:1fr;gap:5px}}
</style>

One question comes up early in every MongoDB migration:

> What happens when the storage estimate is wrong?

That is a reasonable concern. At the start, a team may move a working database
and pick a cautious volume size. Later, traffic grows faster than expected, or
the initial migration needs more space. The opposite also happens: a team moves
an oversized database, finishes a cleanup project, or sees a temporary dataset
disappear, only to remain attached to the original storage bill.

Storage choices should not decide the future of the database.

OpenEverest uses the [Percona Server for MongoDB
Operator](https://github.com/percona/percona-server-mongodb-operator) to resize
MongoDB volumes. Starting with the MongoDB provider v0.6.2 and operator version
1.24.0, the provider supports both directions:

* **increase** the requested volume size when the StorageClass supports
  expansion;
* **shrink** by replacing and resynchronizing PVCs, with the operation explicitly
  enabled first.

This gives teams moving to OpenEverest two useful properties:

1. They do not need to overfit the initial storage number.
2. A sizing correction is an operational change, not a database migration.

## Expansion and shrink are different operations

MongoDB storage growth is the simple case. Kubernetes expands an existing PVC
when the selected StorageClass has `allowVolumeExpansion: true`. MongoDB keeps
the existing volume and continues using it.

Shrink cannot work that way. Kubernetes does not support reducing the size of a
live PVC in place. The operator must:

1. confirm that the target size still leaves enough headroom;
2. choose one non-primary member;
3. remove its pod and old PVC;
4. create a smaller PVC;
5. resynchronize that member from the replica set;
6. repeat for the remaining members, handling the primary during the final
   stages.

That is why expansion can be a normal day-2 action while shrink should be a
planned change.

OpenEverest keeps the difference visible. Expansion works through the normal
disk-size field. Shrink requires the **Allow storage shrink** option and passes
the operation through the operator's guarded PVC replacement workflow.

## Increase storage from the UI

For a replica set, open the database, edit its resources, and increase the
**Disk** value. For a sharded cluster, the same field controls storage for every
data-bearing shard member. Config servers have their own disk field.

The StorageClass must support expansion. OpenEverest reads that capability
from Kubernetes and disables the disk field when the selected class has
`allowVolumeExpansion: false`.

<img class="mongo-resize-ui" src="mongodb-storage-resize-ui.png" alt="Edit MongoDB resources in OpenEverest and increase the Disk field from 10 Gi to 12 Gi" width="480" height="338">

From that point, the platform updates the MongoDB `Instance`. The provider
sets a larger PVC request on the PerconaServerMongoDB custom resource, and the
operator expands the PVCs.

For a GitOps or API-driven deployment, the field is the same one used by the
UI:

```yaml
apiVersion: core.openeverest.io/v1alpha1
kind: Instance
metadata:
  name: orders
  namespace: databases
spec:
  providerRef:
    name: percona-server-mongodb
  version: "8.0.32"
  topology:
    type: replicaSet
  components:
    engine:
      type: mongod
      replicas: 3
      storage:
        size: 200Gi
```

If the Instance currently requests `100Gi`, changing this value to `200Gi` is
the expansion request. No new database, backup, restore, or application
endpoint is required.

### Manual increase versus automatic increase

There is one terminology point worth keeping clear.

OpenEverest currently exposes **operator-managed resizing**: an administrator
or platform policy changes the requested storage size, and the operator applies
that change. The underlying Percona Operator also has threshold-based
autoscaling controls, but those are not part of the OpenEverest provider
contract yet.

That means the current OpenEverest workflow is:

<div class="mongo-storage-flow not-prose" role="img" aria-label="The resize request flows from monitoring to a reviewed capacity decision, then to the Instance, the provider, and the MongoDB operator">
  <div><b>Observe</b><span>Use your monitoring integration to spot sustained growth.</span></div>
  <div><b>Decide</b><span>Review the next size, headroom, and maintenance window.</span></div>
  <div><b>Change</b><span>Update the disk field in the UI, API, or GitOps manifest.</span></div>
  <div><b>Reconcile</b><span>The provider and operator apply the new PVC request.</span></div>
</div>

This is deliberate. It gives the team a clear size change to review, audit, and
version while keeping future threshold-based policy separate from the core
storage primitive.

## Shrink storage without losing the data

Shrinking requires two changes:

1. enable shrink in the instance parameters;
2. lower the relevant component's disk size.

In the UI, enable **Allow storage shrink** under **Advanced configuration**,
then edit the disk value. In YAML, the equivalent is:

```yaml
apiVersion: core.openeverest.io/v1alpha1
kind: Instance
metadata:
  name: orders
  namespace: databases
spec:
  providerRef:
    name: percona-server-mongodb
  topology:
    type: replicaSet
  parameters:
    storageScaling:
      enableVolumeShrink: true
      maxDiskUsagePercent: 75
  components:
    engine:
      type: mongod
      replicas: 3
      storage:
        size: 100Gi
```

Here, `maxDiskUsagePercent: 75` means the operator rejects a target volume when
the member's used data would consume more than 75 percent of it. If the field
is omitted, the operator's default threshold is 80 percent.

The threshold is a platform guardrail, not a resize guarantee. Before planning
the operation, check:

* the replica set is healthy and all members are available;
* there is enough headroom for future writes;
* no backup or restore is running;
* the target StorageClass can provision the new PVC;
* application retry behavior can handle a brief primary election.

Once shrink starts, each member is replaced and resynchronized. For a
three-node replica set, the main sequence is "replace, catch up, repeat." The
operation does not replace the whole cluster at once, and it preserves the
MongoDB topology and endpoint.

Because Kubernetes creates new PVCs, this operation cannot be treated as an
in-place volume edit. Wait for the provider and the MongoDB cluster to return
to `Ready`, then verify replica-set health, connection availability, and data
on the new volumes.

### Follow the rolling shrink

The primary stays available while secondaries move to new volumes one at a
time. Select each stage to see why the cluster is replaced member by member,
not all at once.

<div class="mongo-shrink not-prose">
  <div class="mongo-shrink-head">
    <div>
      <h3>MongoDB storage shrink</h3>
      <p>Illustrative three-member replica set</p>
    </div>
    <span class="mongo-shrink-live" id="mongo-shrink-status">Replica set healthy</span>
  </div>
  <div class="mongo-shrink-tabs" role="tablist" aria-label="Storage shrink stages">
    <button type="button" role="tab" aria-selected="true" aria-controls="mongo-shrink-panel" data-stage="0">1. Check</button>
    <button type="button" role="tab" aria-selected="false" aria-controls="mongo-shrink-panel" data-stage="1">2. Replace a secondary</button>
    <button type="button" role="tab" aria-selected="false" aria-controls="mongo-shrink-panel" data-stage="2">3. Repeat</button>
    <button type="button" role="tab" aria-selected="false" aria-controls="mongo-shrink-panel" data-stage="3">4. Handoff primary</button>
    <button type="button" role="tab" aria-selected="false" aria-controls="mongo-shrink-panel" data-stage="4">5. Ready</button>
  </div>
  <div id="mongo-shrink-panel" role="tabpanel" tabindex="0">
    <svg id="mongo-shrink-svg" viewBox="0 0 920 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="mongo-shrink-svg-title mongo-shrink-svg-desc">
      <title id="mongo-shrink-svg-title">MongoDB storage shrink workflow</title>
      <desc id="mongo-shrink-svg-desc">A three-member MongoDB replica set moves from three large persistent volume claims to three smaller claims one member at a time.</desc>
      <defs>
        <marker id="mongo-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#0aa66e"/></marker>
        <pattern id="mongo-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="8" fill="#dfe5ed"/></pattern>
      </defs>
      <rect x="24" y="20" width="872" height="260" rx="14" fill="#fff"/>
      <line x1="48" y1="62" x2="872" y2="62" stroke="#e1e6ee"/>
      <text x="48" y="47" fill="#5f6b7d" font-size="12" font-weight="650">ROLLING REPLACEMENT</text>
      <g data-node="0"><rect class="pod" x="90" y="85" width="210" height="92" rx="12" fill="#e8f7f0" stroke="#0aa66e" stroke-width="2"/><text class="member-name" x="195" y="115" text-anchor="middle" fill="#161641" font-size="15" font-weight="700">MongoDB A</text><text class="member-role" x="195" y="138" text-anchor="middle" fill="#047857" font-size="12">secondary</text><text class="member-state" x="195" y="158" text-anchor="middle" fill="#5f6b7d" font-size="11">serving the replica set</text><rect class="disk" x="125" y="197" width="140" height="54" rx="8" fill="#161641"/><text class="disk-label" x="195" y="230" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">200 Gi</text></g>
      <g data-node="1"><rect class="pod" x="355" y="85" width="210" height="92" rx="12" fill="#e8f7f0" stroke="#0aa66e" stroke-width="2"/><text class="member-name" x="460" y="115" text-anchor="middle" fill="#161641" font-size="15" font-weight="700">MongoDB B</text><text class="member-role" x="460" y="138" text-anchor="middle" fill="#047857" font-size="12">secondary</text><text class="member-state" x="460" y="158" text-anchor="middle" fill="#5f6b7d" font-size="11">serving the replica set</text><rect class="disk" x="390" y="197" width="140" height="54" rx="8" fill="#161641"/><text class="disk-label" x="460" y="230" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">200 Gi</text></g>
      <g data-node="2"><rect class="pod" x="620" y="85" width="210" height="92" rx="12" fill="#eef2ff" stroke="#7790de" stroke-width="2"/><text class="member-name" x="725" y="115" text-anchor="middle" fill="#161641" font-size="15" font-weight="700">MongoDB C</text><text class="member-role" x="725" y="138" text-anchor="middle" fill="#4f67b0" font-size="12">primary</text><text class="member-state" x="725" y="158" text-anchor="middle" fill="#5f6b7d" font-size="11">accepting writes</text><rect class="disk" x="655" y="197" width="140" height="54" rx="8" fill="#161641"/><text class="disk-label" x="725" y="230" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">200 Gi</text></g>
      <path class="sync-path" d="M620 126 C570 55 350 55 300 126" fill="none" stroke="#0aa66e" stroke-width="3" marker-end="url(#mongo-arrow)" opacity="0"/>
    </svg>
  </div>
  <div class="mongo-shrink-caption" aria-live="polite">
    <strong id="mongo-shrink-caption-title">Check the target</strong>
    <p id="mongo-shrink-caption-copy">The operator checks health and the configured disk-usage ceiling. The current replica set remains unchanged until the target size is safe to use.</p>
  </div>
</div>

<script>
(function () {
  var widget = document.currentScript.previousElementSibling;
  var states = [
    {
      status: "Replica set healthy",
      title: "Check the target",
      copy: "The operator checks health and the configured disk-usage ceiling. The current replica set remains unchanged until the target size is safe to use.",
      sizes: [200, 200, 200], roles: ["secondary", "secondary", "primary"], states: ["serving the replica set", "serving the replica set", "accepting writes"], active: -1,
      path: ""
    },
    {
      status: "Replacing member A",
      title: "Replace one secondary",
      copy: "One secondary leaves the set, its old PVC is removed, and Kubernetes creates a smaller PVC. The primary continues to serve applications.",
      sizes: [100, 200, 200], roles: ["joining", "secondary", "primary"], states: ["syncing from the primary", "serving the replica set", "accepting writes"], active: 0,
      path: "M620 126 C570 55 350 55 300 126"
    },
    {
      status: "Replacing members A and B",
      title: "Catch up, then repeat",
      copy: "The replacement waits for a complete replica-set sync before the operator moves to the next secondary. At no point are all members replaced together.",
      sizes: [100, 100, 200], roles: ["secondary", "joining", "primary"], states: ["synced and serving", "syncing from the primary", "accepting writes"], active: 1,
      path: "M620 131 C590 105 595 105 565 131"
    },
    {
      status: "Primary handoff in progress",
      title: "Move the primary last",
      copy: "The operator hands primary duties to a synchronized member, replaces the old primary's PVC, and lets that member join again on the smaller volume.",
      sizes: [100, 100, 100], roles: ["primary", "secondary", "joining"], states: ["accepting writes", "serving the replica set", "syncing from the primary"], active: 2,
      path: "M300 131 C350 55 570 55 620 131"
    },
    {
      status: "Ready on three smaller PVCs",
      title: "Return to Ready",
      copy: "All members are synchronized on 100 Gi volumes. MongoDB keeps the same replica set and application endpoint throughout the rolling change.",
      sizes: [100, 100, 100], roles: ["primary", "secondary", "secondary"], states: ["accepting writes", "serving the replica set", "serving the replica set"], active: -1,
      path: ""
    }
  ];

  function render(index) {
    var state = states[index];
    var svg = widget.querySelector("svg");
    var nodes = svg.querySelectorAll("[data-node]");
    widget.querySelector("#mongo-shrink-status").textContent = state.status;
    widget.querySelector("#mongo-shrink-caption-title").textContent = state.title;
    widget.querySelector("#mongo-shrink-caption-copy").textContent = state.copy;
    widget.querySelectorAll("[role=tab]").forEach(function (tab) {
      tab.setAttribute("aria-selected", tab.dataset.stage === String(index));
      tab.tabIndex = tab.dataset.stage === String(index) ? 0 : -1;
    });
    nodes.forEach(function (node, nodeIndex) {
      var small = state.sizes[nodeIndex] === 100;
      var active = state.active === nodeIndex;
      var role = state.roles[nodeIndex];
      var primary = role === "primary";
      var pod = node.querySelector(".pod");
      var disk = node.querySelector(".disk");
      pod.setAttribute("fill", active ? "#fff7e6" : primary ? "#eef2ff" : "#e8f7f0");
      pod.setAttribute("stroke", active ? "#f59e0b" : primary ? "#7790de" : "#0aa66e");
      node.querySelector(".member-role").textContent = role;
      node.querySelector(".member-role").setAttribute("fill", active ? "#b45309" : primary ? "#4f67b0" : "#047857");
      node.querySelector(".member-state").textContent = state.states[nodeIndex];
      disk.setAttribute("y", small ? "215" : "197");
      disk.setAttribute("height", small ? "36" : "54");
      disk.setAttribute("fill", active ? "url(#mongo-hatch)" : small ? "#0aa66e" : "#161641");
      disk.setAttribute("stroke", active ? "#9ca3af" : "none");
      var label = node.querySelector(".disk-label");
      label.setAttribute("y", small ? "239" : "230");
      label.setAttribute("fill", active ? "#374151" : "#fff");
      label.textContent = state.sizes[nodeIndex] + " Gi";
    });
    var syncPath = svg.querySelector(".sync-path");
    syncPath.setAttribute("d", state.path);
    syncPath.setAttribute("opacity", state.active < 0 ? "0" : "1");
  }

  widget.querySelectorAll("[role=tab]").forEach(function (tab) {
    tab.addEventListener("click", function () { render(Number(tab.dataset.stage)); });
    tab.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      var tabs = Array.from(widget.querySelectorAll("[role=tab]"));
      var offset = event.key === "ArrowRight" ? 1 : -1;
      var next = tabs[(tabs.indexOf(tab) + offset + tabs.length) % tabs.length];
      next.focus();
      next.click();
    });
  });
  render(0);
}());
</script>

## What this changes for a migration

When a company [moves MongoDB to
OpenEverest](/blog/mongodb-to-openeverest/), storage sizing becomes less of a
one-time bet.

Before the move, the team can choose a practical starting point. After the
move, growth is a reviewed Instance change. If the migration was oversized,
capacity can be reclaimed later through a controlled maintenance operation.

That has direct value for platform teams:

* **lower migration risk:** the destination does not require a destructive
  resize path just because the estimate changed;
* **less operational glue:** UI users and GitOps users change the same fields;
* **clearer ownership:** the database team sees the requested size, the cluster
  owns the actual PVC lifecycle, and the provider exposes the supported
  operation;
* **better cost control:** temporary over-provisioning can become temporary
  instead of permanent;
* **infrastructure portability:** the workflow stays Kubernetes-native and
  works with the StorageClasses the company already operates.

There are still boundaries. The StorageClass determines whether expansion is
possible, the underlying block storage determines its performance and billing
model, and the team still owns monitoring, maintenance, backup, and recovery.
For a StorageClass with the `Retain` reclaim policy, old underlying volumes may
also remain after shrink by design. Check that policy and its cleanup process
before running the operation.

That is a fair trade for moving to infrastructure you control. OpenEverest does
not remove storage operations. It turns them into explicit database primitives
that are available from the UI, the CR, and automation.

## An operating playbook for storage changes

Use expansion when demand grows. Treat shrink as a planned maintenance change
when the data profile has changed and the smaller size leaves useful headroom.
In either case, make the operation observable and keep the desired size
explicit.

1. **Watch real usage.** Connect the MongoDB instance to one of the available
   monitoring integrations, such as your Prometheus- or VictoriaMetrics-based
   stack, and plan from a sustained usage trend rather than a single spike.
2. **Validate the storage path.** Expansion requires a StorageClass with volume
   expansion enabled. Shrink requires the cluster to provision replacement
   PVCs and enough capacity to resynchronize one member at a time.
3. **Review the desired size.** Change the same disk field from the UI, API, or
   GitOps. Enable storage shrink only when the requested size is decreasing.
4. **Let the operator finish one member at a time.** Watch PVC creation, pod
   readiness, replica health, and primary transitions. Do not start another
   disruptive maintenance action in parallel.
5. **Verify the database and application path.** Confirm the instance is
   `Ready`, every member is healthy, connections recover as expected, and
   monitoring returns to its normal baseline.
6. **Close out storage cleanup.** If the StorageClass uses a `Retain` reclaim
   policy, remove obsolete underlying volumes according to the platform's
   retention process after the new replica set is stable.

For teams evaluating OpenEverest as a destination for MongoDB, that is the
important outcome: storage remains adjustable after cutover, without turning
capacity correction into another migration.

<div style="display:flex;align-items:center;justify-content:space-between;gap:1.5rem;margin:2.5rem 0 2rem;padding:1.5rem;border:1px solid #dce2ec;border-radius:14px;background:#f7f9fc;flex-wrap:wrap">
  <div>
    <strong style="display:block;margin-bottom:.35rem;color:#161641;font-size:1.2rem">Plan the MongoDB move on infrastructure you control</strong>
    <span style="color:#5f6b7d">Try OpenEverest or review the target topology and storage plan with a maintainer.</span>
  </div>
  <div style="display:flex;flex-wrap:wrap;gap:.65rem">
    <a href="https://openeverest.io/docs/next/quick-install/" style="display:inline-flex;align-items:center;min-height:42px;padding:.65rem 1rem;border-radius:7px;background:#161641;color:#fff;font-weight:650;text-decoration:none">Try OpenEverest</a>
    <a href="https://talk.openeverest.tech/30min" style="display:inline-flex;align-items:center;min-height:42px;padding:.65rem 1rem;border:1px solid #161641;border-radius:7px;background:#fff;color:#161641;font-weight:650;text-decoration:none">Talk to a maintainer</a>
  </div>
</div>
