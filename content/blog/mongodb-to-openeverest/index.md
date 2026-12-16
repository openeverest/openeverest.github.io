---
title: "Move MongoDB to OpenEverest, Managed Workflow Included"
date: 2026-12-16T12:30:00
draft: false
image:
  url: cover.jpg
  alt: "A pixel-art green leaf following a blue path toward an OpenEverest mountain"
authors:
  - spron-in
tags:
  - blog
  - mongodb
  - migration
  - kubernetes
  - monitoring
  - plugins
summary: "Move a running MongoDB replica set or sharded cluster to infrastructure you control without giving up the managed UI, online migration, monitoring, users, backups, and recovery workflows."
---

<style>
.migration-ui{margin:2rem 0 2.5rem}
.migration-ui figure{margin:0}
.migration-ui img,.migration-image{display:block;width:100%;height:auto;border:1px solid #dfe4ec;border-radius:14px;background:#fff;box-shadow:0 14px 34px rgba(22,22,65,.10)}
.migration-ui figcaption{margin:.65rem auto 0;max-width:62rem;color:#6b7280;font-size:.9rem;line-height:1.5;text-align:center}
.migration-gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;margin-top:1rem}
.migration-gallery .migration-wide{grid-column:1/-1}
.migration-gallery img{border-radius:10px;box-shadow:0 8px 22px rgba(22,22,65,.08)}
.migration-table{margin:1.75rem 0 2.25rem;overflow-x:auto;border:1px solid #dce2ec;border-radius:14px;background:#fff;box-shadow:0 10px 28px rgba(22,22,65,.05)}
.migration-table table{width:100%;min-width:680px;border-collapse:collapse;margin:0;font-size:.94rem;line-height:1.5}
.migration-table th,.migration-table td{padding:.8rem 1rem;text-align:left;vertical-align:top;border-bottom:1px solid #e8ecf2}
.migration-table tr:last-child td{border-bottom:0}
.migration-table th{background:#f4f6fa;color:#161641;font-weight:700}
.migration-table th:first-child,.migration-table td:first-child{width:28%;white-space:nowrap;font-weight:650;color:#161641}
.migration-note{margin:1.75rem 0;padding:1rem 1.15rem;border-left:4px solid #1769e0;border-radius:0 10px 10px 0;background:#f5f8ff;color:#26334d}
.migration-note strong{color:#161641}
.migration-cta{display:flex;align-items:center;justify-content:space-between;gap:1.5rem;margin:2.5rem 0 2rem;padding:1.5rem;border:1px solid #dce2ec;border-radius:14px;background:#f7f9fc}
.migration-cta h2{margin:0 0 .35rem;color:#161641;font-size:1.35rem}
.migration-cta p{margin:0;color:#5f6b7d}
.migration-cta-actions{display:flex;flex:0 0 auto;flex-wrap:wrap;gap:.65rem}
.migration-cta a{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:.65rem 1rem;border:1px solid #161641;border-radius:7px;background:#161641;color:#fff;font-weight:650;text-decoration:none}
.migration-cta a.secondary{background:#fff;color:#161641}
@media(max-width:820px){.migration-cta{align-items:flex-start;flex-direction:column}.migration-cta-actions{width:100%}.migration-cta a{flex:1 1 180px}}
@media (max-width:720px){.migration-gallery{grid-template-columns:1fr}.migration-gallery .migration-wide{grid-column:auto}.migration-table th,.migration-table td{padding:.7rem .8rem}}
</style>

MongoDB Atlas and MongoDB Ops Manager solve a real problem: teams get a control plane for databases, not just MongoDB processes. OpenEverest changes who owns that control plane and where the data runs. The database runs on Kubernetes you control, while OpenEverest provides the same category of managed workflow through its web UI, providers, and plugins.

That distinction is easy to miss if OpenEverest is described only as a Kubernetes project. It is not a YAML-first experience. You provision databases, inspect topology, manage users, connect monitoring, schedule backups, restore data, and now migrate a live MongoDB workload from the UI.

<div class="migration-ui not-prose">
  <figure>
    <img src="ui-explorer.jpg" alt="OpenEverest MongoDB explorer showing databases, collections, and a query result">
    <figcaption>OpenEverest includes a MongoDB explorer connected to the selected database cluster.</figcaption>
  </figure>
</div>

The result is a different operating model, not an argument that Atlas or Ops Manager are broken. With OpenEverest, your team owns Kubernetes, networking, storage, capacity, and incident response. In exchange, the database, its backups, and the operational control plane stay on infrastructure and in networks you choose.

## What stays in the managed workflow

The migration is only useful if the destination is operational after cutover. OpenEverest brings the migration into the same console used to run the cluster afterward.

<div class="migration-table">

| Workflow | How OpenEverest handles it |
| --- | --- |
| MongoDB topology | Provision a replica set or a sharded cluster with mongos and config servers through the MongoDB provider |
| Online migration | Copy the initial data, follow ongoing changes with CDC, and trigger cutover with the Migrations plugin |
| High availability | The Percona Operator for MongoDB manages replica-set failover |
| Access management | Create a separate least-privilege `InstanceUser` for each application or job |
| Observability | Attach PMM, Prometheus, or VictoriaMetrics integrations |
| Backup and recovery | Schedule S3-compatible backups and restore a snapshot or a point in time |
| Infrastructure control | Use your Kubernetes cluster, network, storage, cloud, or on-premises environment |

</div>

This covers the MongoDB engine and its day-2 workflow. Atlas Search, Data Federation, Atlas Functions, and other Atlas-only services are outside that core path and need a separate migration plan.

## The migration path

The target is an OpenEverest `Instance`. The Migrations plugin reads the source through MongoDB change streams and writes through the target's mongos endpoint. The plugin does not choose the target topology; you create that first.

![A simple three-stage view of MongoDB migration from source through the OpenEverest Migrations plugin to an OpenEverest target](migration-evidence.svg)

## 1. Build the destination

Start in the OpenEverest UI. Choose **MongoDB**, select either a replica set or a sharded cluster, and set the shard, replica, mongos, storage, and resource counts. This is a real topology decision: a sharded source does not automatically make a replica-set target sharded.

<div class="migration-ui not-prose">
  <figure>
    <img src="ui-provisioning.jpg" alt="OpenEverest create database form with replica set and sharded topology options">
    <figcaption>Create the MongoDB target first. Its version, topology, resources, storage, and integrations are visible in the same workflow.</figcaption>
  </figure>
</div>

Keep the source and target on the same MongoDB major version. For a sharded migration, the source can have a different shard count, but PCSM recreates the logical sharding definition on the target. Shard keys and sharded collections are preserved; source-specific chunk history, balancer state, and zone history are not.

The wizard produces an `Instance`, so the same topology remains usable through Git and automation. A compact example is:

```yaml
apiVersion: core.openeverest.io/v1alpha1
kind: Instance
metadata:
  name: orders
  namespace: team-a
spec:
  providerRef:
    name: percona-server-mongodb
  version: "8.0.32"
  topology:
    type: sharded
    parameters:
      numShards: 2
  components:
    engine:
      type: mongod
      replicas: 3
      storage:
        size: 100Gi
    proxy:
      type: mongod
      replicas: 2
```

Treat the example as a topology illustration, not a sizing recommendation.

## 2. Prepare the source

Create a dedicated source identity for migration instead of reusing the application's MongoDB user. PCSM needs source privileges equivalent to MongoDB's `backup`, `clusterMonitor`, and `readAnyDatabase` roles. Use your source platform's controls to grant those capabilities; the label can differ between Atlas, Ops Manager, and self-managed MongoDB.

Before starting, confirm that the worker can reach the source from inside Kubernetes, that the source CA is available when a private CA is used, and that schema and sharding changes can be frozen until cutover. A URI that works from a laptop is not proof that a pod can reach it.

## 3. Start the migration from the UI

Install the [Migrations plugin](https://github.com/openeverest/plugin-migrations) from the Extension Hub or with Helm:

```bash
helm upgrade --install plugin-migrations \
  oci://ghcr.io/openeverest/charts/plugin-migrations \
  --namespace everest-system
```

Open **Migrations** in the sidebar and select MongoDB, the source connection, the prepared target, and the namespaces to copy. Namespace filters use the `database.collection` form. Starting with a narrow set makes validation easier before expanding the scope.

<div class="migration-ui not-prose">
  <figure>
    <img src="migration-wizard.jpg" alt="OpenEverest Migrations plugin options step for selecting namespaces and pausing after the initial sync">
    <figcaption>The migration itself is managed in OpenEverest: choose what to copy, control the pause point, and continue to review.</figcaption>
  </figure>
</div>

The optional pause after the initial sync is useful for a cautious cutover. It lets you inspect the target before the worker begins continuously applying new changes.

## What happens behind the progress bar

**Full load.** PCSM creates collections, creates non-unique versions of indexes where needed, copies the initial snapshot, and reconstructs sharded collections from the source metadata.

**Catch-up and CDC.** MongoDB change streams capture writes made while the full load runs. Once the target is current, the migration continues applying changes and reports replication progress. Write a test document on the source, require it on the target, update it, and delete it. That is more reliable than waiting for an idle source's lag value to reach a perfect zero.

**Cutover.** Stop application writes, send a final heartbeat, verify counts and critical query results, and trigger cutover. PCSM finishes catalog work during finalization, then the application can switch to the target connection. A unique index, for example, is held as non-unique while replication is active and restored as unique after writes stop.

<div class="migration-note">
  <strong>One small but important boundary:</strong> do not perform <code>movePrimary</code>, <code>reshardCollection</code>, <code>unshardCollection</code>, shard-key refinement, or broad index and database redesign during an active migration. Freeze topology changes until cutover.
</div>

## Evidence from a two-shard migration

We tested a MongoDB 8.0 migration between a two-shard source and a two-shard OpenEverest target. The workload contained 20,000 documents, multiple indexes, a sharded `orders` collection, and a smaller unsharded collection. A marker added after the full load reached the target, so the final result contained 20,001 documents.

PCSM copied 4,090,460 bytes, placed data on both target shards, recreated the `{ tenantId: "hashed" }` shard key, restored the source's unique index at cutover, and completed target finalization. The Migrations plugin also removed its temporary target identity when the migration was deleted.

For the source's 20,000-document baseline, data distribution came out as 9,401 documents on `rs0` and 10,600 documents on `rs1`. The exact chunk UUIDs and catalog timestamps correctly remained cluster-specific rather than being copied.

## Keep the day-2 workflow visible

The migration UI is only one part of the experience. After the data moves, the same OpenEverest console is used to inspect topology, manage identities, observe the database, and recover it.

<div class="migration-ui not-prose">
  <div class="migration-gallery">
    <figure>
      <img src="ui-users.jpg" alt="OpenEverest database users table with roles">
      <figcaption>Application users and operator-owned users are visible with their roles.</figcaption>
    </figure>
    <figure>
      <img src="ui-metrics.jpg" alt="OpenEverest MongoDB operations-per-second and latency charts">
      <figcaption>MongoDB operation rate and latency are available beside the database view.</figcaption>
    </figure>
    <figure>
      <img src="ui-backups-pitr.jpg" alt="OpenEverest point-in-time restore dialog">
      <figcaption>Restore a backup or choose a point inside the recovery window.</figcaption>
    </figure>
    <figure>
      <img src="ui-inspector.jpg" alt="OpenEverest inspector listing MongoDB config server, shard, and mongos pods">
      <figcaption>Inspect config servers, shard members, and mongos routers when you need infrastructure-level detail.</figcaption>
    </figure>
  </div>
</div>

PCSM creates a short-lived target identity for migration work because it must create collections, indexes, sharding metadata, and checkpoint state. Applications should not use it, the provider's connection user, or the operator's `clusterAdmin`. Create an `InstanceUser` for each service before cutover:

```yaml
apiVersion: plugin-user-management.plugins.openeverest.io/v1alpha1
kind: InstanceUser
metadata:
  name: payments-api
  namespace: team-a
spec:
  instanceRef:
    name: orders
  username: payments-api
  roles:
    - role: readWrite
      database: shop
```

Attach monitoring and backup storage while the migration is still running. Watching only pod readiness is not enough: the cutover window should include mongos and shard health, replica-set state, connection pressure, operation latency, replication and migration lag, slow queries, and target restarts. PMM, Prometheus, and VictoriaMetrics are alternatives or complements, not a forced single backend.

Treat the first successful target backup as a migration milestone. Verify the backup connection and retention policy, take a baseline backup, enable the intended schedule and PITR settings, and complete a restore test. Migration proves that the data arrived; restore testing proves that it can be recovered under pressure.

## The cutover sequence

A useful production cutover is deliberately boring. The target topology and capacity have been reviewed, source and target versions match, network and TLS trust are verified, the selected namespaces have been counted, and shard keys and indexes match. Continuous writes have been observed on the target. Application users, monitoring, a baseline backup, and a restore test are already in place.

At the cutover boundary, stop source writes, send and confirm the final heartbeat, complete PCSM finalization, switch the application to the OpenEverest target, run a read/write smoke test, and keep monitoring open. Revoke the source migration account only after the final validation.

## Make the boundaries explicit

OpenEverest takes over the target database and the surrounding operational workflow, but it does not make infrastructure ownership disappear. Your team still owns the Kubernetes platform, storage, upgrades, incident response, and recovery tests. MongoDB support also remains part of the commercial or community agreement you choose.

Atlas-only services must be mapped separately, Ops Manager alerting and runbooks need explicit equivalents, and schema or topology changes should not be mixed into the CDC window. Cross-major migration is also outside this path: match the MongoDB major version first and plan a version upgrade as a separate change.

That is the practical alternative to Atlas or Ops Manager: not "manage everything by hand," but keep MongoDB, its data, and the control plane open, modular, and replaceable—while the team works through a real UI before, during, and after the move.

<div class="migration-cta not-prose">
  <div>
    <h2>Plan your MongoDB move</h2>
    <p>Try OpenEverest in your cluster, or review the topology and cutover plan with a maintainer.</p>
  </div>
  <div class="migration-cta-actions">
    <a href="https://openeverest.io/docs/next/quick-install/">Try OpenEverest</a>
    <a class="secondary" href="https://talk.openeverest.tech/30min">Talk to a maintainer</a>
  </div>
</div>

*UI screenshots are from the OpenEverest MongoDB experience and are shown here to explain the product workflow. MongoDB, MongoDB Atlas, and Ops Manager are trademarks of MongoDB, Inc. Percona, Percona Server for MongoDB, Percona ClusterSync for MongoDB, and Percona Monitoring and Management are trademarks of Percona, LLC. OpenEverest is not affiliated with, endorsed by, or sponsored by MongoDB, Inc. or Percona, LLC.*
