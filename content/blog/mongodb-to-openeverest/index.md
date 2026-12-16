---
title: "Move MongoDB to OpenEverest Without Losing the Managed Workflow"
date: 2026-12-16T12:30:00
draft: false
image:
  url: cover.png
  alt: "Moving a MongoDB workload from a traditional managed setup to OpenEverest on Kubernetes"
authors:
  - spron-in
tags:
  - blog
  - mongodb
  - migration
  - kubernetes
  - monitoring
  - plugins
summary: "Run MongoDB on infrastructure you control without giving up managed migration, sharding, user management, monitoring, backup, and recovery workflows. This guide shows how to move an existing MongoDB replica set or sharded deployment into OpenEverest."
---

MongoDB Atlas and MongoDB Ops Manager are established ways to run MongoDB. One is a managed cloud service; the other automates MongoDB operations in an environment your organization operates. Choosing OpenEverest is not a claim that either product is broken. It is a different operating model:

- MongoDB runs on Kubernetes you control.
- The cluster keeps the production MongoDB features your application needs.
- OpenEverest and its providers supply the managed workflow around it.

The important question is not whether a Kubernetes operator can start a MongoDB pod. It can. The real question is whether the complete path is there: migrate data, preserve a sharded topology, create least-privilege application users, connect the monitoring stack, establish backups and recovery, and cut over with evidence.

The [Migrations plugin](https://github.com/openeverest/plugin-migrations) closes the largest gap in that path. It uses Percona ClusterSync for MongoDB (PCSM) for the full load and ongoing change replication, while OpenEverest manages the target database and the surrounding operational integrations.

This post walks through that workflow.

![A controlled two-shard MongoDB migration copied 4,090,460 bytes and 20,001 matching documents, distributed data across both target shards, restored the unique index at cutover, and removed the temporary migration user.](migration-evidence.svg)

## What you keep

| Capability | OpenEverest approach |
| --- | --- |
| MongoDB topology | Replica set or sharded cluster, provisioned by the Percona Server for MongoDB provider |
| Online migration | PCSM full load plus change data capture |
| High availability | Replica-set failover managed by the Percona Operator for MongoDB |
| Horizontal scale | Multiple shards behind mongos |
| Access management | One `InstanceUser` per application, team, or job |
| Observability | PMM, Prometheus, or VictoriaMetrics integrations |
| Backup and recovery | Scheduled and on-demand backups, with point-in-time recovery where configured |
| Infrastructure control | Your Kubernetes cluster, network, storage, cloud, or on-premises environment |

That is the scope of “without compromise” in this article: the MongoDB workload and the day-2 workflows around it. It does not mean every service in the MongoDB Atlas ecosystem has an identical OpenEverest feature. We return to that boundary at the end.

## The architecture

The target is an OpenEverest `Instance`. The MongoDB provider turns that declaration into a Percona Server for MongoDB cluster managed by the Percona Operator for MongoDB.

```mermaid
flowchart LR
  SRC["Existing MongoDB<br/>Atlas, Ops Manager, or self-managed"]
  MIG["OpenEverest Migrations plugin<br/>PCSM worker"]
  DST["OpenEverest MongoDB Instance<br/>replica set or sharded"]
  USERS["User Management plugin"]
  MON["PMM, Prometheus, or VictoriaMetrics"]
  BAK["Backup storage and PITR"]

  SRC -->|"full load + CDC"| MIG
  MIG -->|"target through mongos"| DST
  USERS --> DST
  DST --> MON
  DST --> BAK
```

The source can be an external deployment or another OpenEverest-managed instance. The target must already exist in OpenEverest. The Migrations plugin moves data into that target; it does not choose the target topology or resize it on your behalf.

## Step 1: Create the target topology

This distinction matters for sharded deployments.

If you want the result to remain sharded, create the target as a sharded OpenEverest Instance before starting the migration:

1. Choose *MongoDB* in the create-instance flow.
2. Select the `sharded` topology.
3. Choose the intended number of shards.
4. Set replica counts, mongos routers, config servers, storage, and resource limits.
5. Enable TLS and choose the storage and monitoring integrations you will use after cutover.

The important API shape is:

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
    configServer:
      type: mongod
      replicas: 3
      storage:
        size: 25Gi
```

This YAML is a topology illustration; use resource sizes and replica counts appropriate for your workload.

The migration worker connects through mongos. PCSM reads the source collection metadata and recreates sharded collections on the target. It does not turn a replica-set target into a sharded cluster automatically, and it does not treat the target's shard count as something copied from the source.

If simplifying the topology is intentional, a sharded source can migrate into a replica-set target. In that case, the data arrives, but the target remains a single replica set. Do that as an explicit architecture decision, not as an accidental side effect.

## Step 2: Prepare the source connection

For the source, create a dedicated migration user. Reusing the application user makes it harder to audit, rotate, and revoke the migration access.

PCSM needs source privileges equivalent to the MongoDB `backup`, `clusterMonitor`, and `readAnyDatabase` roles. Use your source platform's role controls to grant the same capabilities. The exact UI labels vary between Atlas, Ops Manager, and self-managed MongoDB.

You need:

- a source URI reachable from the Migrations worker;
- the dedicated username and password;
- the source CA certificate when the deployment uses a private CA;
- the same MongoDB major version on source and target;
- a plan to freeze schema and sharding changes during the migration.

Network access should be tested before the migration starts. A source that is reachable from your laptop is not automatically reachable from a worker running in Kubernetes.

## Step 3: Install the Migrations plugin

Install the plugin from the OpenEverest Extension Hub or with Helm:

```bash
helm upgrade --install plugin-migrations \
  oci://ghcr.io/openeverest/charts/plugin-migrations \
  --namespace everest-system
```

Then open *Migrations* in the OpenEverest sidebar.

Create a migration with:

- *Engine:* MongoDB
- *Source:* the external URI or an OpenEverest MongoDB instance
- *Target:* the OpenEverest instance you prepared
- *Namespaces:* for example, `shop.*`

Namespace filters are useful when a cluster hosts both application data and system data. Start narrow, validate, and expand if needed.

## What happens during the migration

The Migrations plugin drives PCSM through three useful stages:

### 1. Full load

PCSM estimates the selected data set, creates collections, creates non-unique forms of indexes where required, and copies the initial snapshot.

For a sharded source and target, the worker also reads each source collection's shard key and runs the equivalent sharding operation on the target.

### 2. Catch-up and CDC

While the full load completes, MongoDB change streams keep track of writes that happened after the snapshot. Once the initial copy catches up, the page moves into *Replicating* and continues applying changes.

This is the phase to run continuous validation:

- insert a test document through the application source;
- wait for it to appear on the target;
- verify an update and delete the same way;
- check PCSM progress and lag in the migration details.

The lag field represents time since the last replicated operation. On an idle source, do not wait for an endlessly perfect zero. A deliberate heartbeat document is a better cutover check: write it on the source, require it on the target, then stop normal writes.

### 3. Cutover

Before cutover:

1. Stop application writes to the source.
2. Write a final heartbeat and confirm it on the target.
3. Verify document counts and critical query results.
4. Confirm the target's indexes, shard keys, users, monitoring, and backup storage.
5. Trigger *Cutover* in OpenEverest.
6. Switch the application connection to the target.
7. Run a read/write smoke test and watch monitoring.

During finalization, PCSM completes the catalog work that should happen after writes stop. One visible example is a unique index: it is held as non-unique during replication so the live copy can proceed, then restored as unique at cutover.

## Verified sharded behavior

We tested a two-shard MongoDB 8.0 source and target with 20,000 documents, multiple indexes, a sharded `orders` collection, and a smaller unsharded collection.

The migration:

- copied 4,090,460 bytes during the full load;
- moved into CDC and applied a post-load marker;
- recreated the source shard key `{ tenantId: "hashed" }`;
- placed chunks and data on both target shards;
- kept the unsharded collection and its documents;
- restored the source's unique index at cutover;
- completed target finalization successfully.

The source's exact chunk UUIDs and catalog timestamps are not copied because they belong to the source cluster. Treat sharding as logical topology: shard keys and sharded collections matter; source-specific chunk history, balancer state, and zones should not be assumed to move.

During an active migration, avoid:

- `movePrimary`
- `reshardCollection`
- `unshardCollection`
- `refineCollectionShardKey`
- collection, index, and database redesigns

Freeze those changes until cutover. Same-major MongoDB versions are required.

## The migration user is not your application user

PCSM needs a short-lived target identity with enough privileges to create collections, indexes, sharding metadata, and checkpoint state. The Migrations plugin creates that identity for the migration, uses it only for the worker, and removes it when the migration is deleted.

Your applications should never use that user, the provider's connection user, or the operator's `clusterAdmin`.

Create application identities with the [User Management plugin](https://github.com/openeverest/plugin-user-management). Each identity gets a generated Secret and the roles it actually needs. For example:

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

When the plugin reconciles this object, the user becomes ready and its credentials are stored in a Secret. The same workflow gives you:

- one user per service;
- auditable role changes;
- password rotation;
- revocation without resetting the shared admin connection;
- a clean deletion path when a service is retired.

This is the right point to replace temporary migration credentials in connection strings and Secrets. The migration source account can be revoked after the final validation.

## Attach monitoring before cutover

Do not wait until after the application switches to discover that the target is healthy only in Kubernetes terms. Attach observability while the migration is still running.

OpenEverest supports separate monitoring integrations:

- *PMM* for MongoDB dashboards, query analytics, and operational views;
- *Prometheus* when your platform already owns Prometheus and alerting;
- *VictoriaMetrics* for the same native metrics model with a VictoriaMetrics backend.

Install the integration from the Extension Hub, create its `MonitoringDestination`, and attach the destination to the target Instance:

```yaml
spec:
  monitoring:
    destinations:
      - name: prometheus
        destinationRef:
          name: prometheus-prod
      - name: pmm
        destinationRef:
          name: pmm-prod
```

For the cutover window, watch:

- mongos and shard health;
- replica-set member state;
- available connections and pool pressure;
- operation latency and queue depth;
- replication and migration lag;
- cache, memory, CPU, and storage growth;
- slow or regressed queries;
- target errors and restarts.

The monitoring backends are alternatives or complements, not one forced observability stack.

## Re-establish backup and recovery

Treat the first successful target backup as a migration milestone, not a cleanup task.

On the target:

1. Attach the intended S3-compatible backup storage.
2. Verify the backup connection and retention policy.
3. Take an on-demand baseline backup.
4. Enable the backup schedule and PITR settings you intend to operate.
5. Perform a restore test before declaring the migration complete.

The migration proves the new database contains the right data. A restore test proves you can recover it under pressure.

## What to migrate from Atlas or Ops Manager

The data path is the same for a replica set or a sharded cluster:

```text
Source MongoDB
  -> dedicated read/backup source user
  -> full load
  -> continuous change replication
  -> heartbeat reaches target
  -> source writes stop
  -> cutover
  -> application uses OpenEverest target
```

Atlas and Ops Manager continue to be responsible for the source during the migration. OpenEverest becomes responsible for the target, and the migration worker is the bridge.

That gives teams a practical way to move from a vendor-operated or separately managed MongoDB control plane to a Kubernetes control plane without replacing the application's MongoDB client model.

## Honest boundaries

Some tradeoffs remain, and they should be part of the plan:

- *Infrastructure ownership stays with you.* Kubernetes, networking, storage, capacity, upgrades, incident response, and recovery testing are now part of your operating model.
- *MongoDB support is part of the agreement you choose.* OpenEverest is open source; the underlying database, operator, Kubernetes platform, and support contracts still need an owner.
- *Atlas-only services are outside the core migration.* If the application uses Atlas Search, Data Federation, Atlas Functions, or another cloud-specific service, migrate or replace that dependency separately.
- *Ops Manager workflows may have local equivalents to reproduce.* Alert policies, deployment automation, access workflows, and runbooks should be mapped rather than assumed.
- *Topology changes are not part of CDC.* Freeze schema and shard-key work until cutover.
- *Cross-major migration is not supported by this path.* Match the MongoDB major version and plan the major upgrade separately.

These are operating-model differences, not reasons to hide the work. A good migration plan names them.

## The final checklist

Before switching production traffic, require all of the following:

- Target topology and capacity reviewed
- Source and target MongoDB major versions matched
- Network path and TLS trust verified
- Source migration account created with the required read privileges
- Selected namespaces migrated and counted
- Shard keys and indexes verified on the target
- Continuous source writes observed on the target
- Application users created with least privilege
- Monitoring destination live and alerting
- Baseline backup complete
- Restore test complete
- Final heartbeat confirmed after stopping source writes
- Application connection changed and smoke-tested
- Source migration account revoked

The outcome is a production MongoDB cluster on infrastructure you control, with a visible migration process and the same operational workbench before and after the switch.

That is the useful alternative to Atlas or Ops Manager: not “manage everything by hand,” but keep the control plane open, modular, and replaceable while the database runs under your policies.

*MongoDB, MongoDB Atlas, and Ops Manager are trademarks of MongoDB, Inc. Percona, Percona Server for MongoDB, Percona ClusterSync for MongoDB, and Percona Monitoring and Management are trademarks of Percona, LLC. OpenEverest is not affiliated with, endorsed by, or sponsored by MongoDB, Inc. or Percona, LLC. These names are used only to identify products and compare documented deployment workflows.*
