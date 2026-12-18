---
title: "Grow and Shrink MongoDB Storage in OpenEverest"
date: 2026-12-18T15:00:00+03:00
draft: false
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
MongoDB volumes. With operator version 1.24.0, the MongoDB provider supports
both directions:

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

```text
monitor disk usage
        |
        v
change requested disk size
        |
        v
operator expands the PVCs
```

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

## What was verified

The end-to-end check used a three-node MongoDB replica set and the same
OpenEverest `Instance` fields shown above:

1. provision three `10Gi` PVCs;
2. write a test document;
3. change the Instance to `12Gi`;
4. verify all PVCs expand;
5. enable shrink and change the Instance back to `10Gi`;
6. verify every member receives a different PVC UID;
7. read the test document after the cluster becomes ready.

The test confirms the important boundary: shrink is not a cosmetic CR update.
The actual volumes are replaced, all three members resynchronize, and the data
survives the complete transition.

## What this changes for a migration

When a company moves MongoDB to OpenEverest, storage sizing becomes less of a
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

## A simple operating rule

Use expansion when demand grows. Plan shrink when the data profile has
changed and the new size has enough headroom.

Keep the workflow boring:

1. monitor disk usage;
2. confirm the StorageClass;
3. change the requested size;
4. enable shrink only when decreasing capacity;
5. let the operator resynchronize members;
6. verify MongoDB health and the application path.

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
