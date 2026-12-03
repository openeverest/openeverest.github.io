---
title: "Solanica Open Sources OpenEverest Branching: Branch or Checkpoint?"
date: 2026-12-03T12:00:00Z
draft: false
authors:
  - spron-in
image:
  url: branching-cover.png
  alt: "OpenEverest - Blog - The tree is branching - you can do the same with databases on OpenEverest"
tags:
  - OpenEverest
  - database branching
  - checkpoints
  - PostgreSQL
  - MariaDB
  - open source
summary: Solanica is open-sourcing its OpenEverest branching plugin under Apache 2.0. Learn when to use an isolated database branch and when a checkpoint gives you a faster recovery path.
---

<style>
.oe-table-wrap{margin:1.6rem 0 2rem;overflow-x:auto;border:1px solid #dce3ee;border-radius:16px;background:#fff;box-shadow:0 10px 30px rgba(22,22,65,.06)}
.oe-table{width:100%;min-width:720px;border-collapse:collapse;margin:0;font-size:14px;line-height:1.45;color:#263b54}
.oe-table th,.oe-table td{padding:14px 18px;text-align:left;vertical-align:middle;border-bottom:1px solid #e7ebf2}
.oe-table thead th{color:#fff;font-weight:700}
.oe-table thead th:first-child{background:#161641}
.oe-table thead th.oe-branch{background:#5777ca}
.oe-table thead th.oe-checkpoint{background:#d56b49}
.oe-table thead b{display:block;font-size:17px;line-height:1.2}
.oe-table thead small{display:block;margin-top:3px;color:rgba(255,255,255,.78);font-size:12px;font-weight:500}
.oe-table tbody th{width:25%;color:#526274;font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;background:#f8f9fc}
.oe-table tbody td{background:#fff}
.oe-table tbody tr:nth-child(even) td{background:#fbfcff}
.oe-table tbody tr:last-child th,.oe-table tbody tr:last-child td{border-bottom:0}
.oe-table .oe-value{font-weight:600;color:#161641}
.oe-table .oe-soft{display:block;margin-top:2px;color:#6b7280;font-size:12px;font-weight:400}
.oe-benchmark .oe-engine{white-space:nowrap}
.oe-benchmark .oe-engine b{display:block;color:#161641;font-size:14px}
.oe-benchmark .oe-engine small{display:block;color:#6b7280;font-size:12px}
.oe-benchmark thead th{background:#161641}
.oe-benchmark th:not(:first-child),.oe-benchmark td:not(:first-child){text-align:right;white-space:nowrap}
.oe-benchmark .oe-time{font-variant-numeric:tabular-nums;font-weight:750;color:#161641}
.oe-benchmark .oe-outage{color:#b74c31}
.oe-cta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:20px;margin:2rem 0;padding:24px;border:1px solid #dce3ee;border-left:4px solid #7790de;border-radius:14px;background:#f8f9fc}
.oe-cta-copy{flex:1 1 320px}
.oe-cta h3{margin:0 0 6px;color:#161641;font-size:20px}
.oe-cta p{margin:0;color:#526274}
.oe-cta-actions{display:flex;flex-wrap:wrap;gap:10px}
.oe-cta-actions a{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:9px 16px;border-radius:8px;font-size:14px;font-weight:700;text-decoration:none}
.oe-cta-primary{background:#161641;color:#fff!important}
.oe-cta-secondary{border:1px solid #bfc9d8;background:#fff;color:#161641!important}
@media (max-width: 640px){
  .oe-table-wrap{margin-left:-1rem;margin-right:-1rem;border-left:0;border-right:0;border-radius:0}
  .oe-table{font-size:13px}
  .oe-table th,.oe-table td{padding:12px 14px}
}
</style>

OpenEverest gives users primitives for working safely with databases. A database branch is one of those primitives. It gives you an isolated writable copy of an existing database so you can test a migration, reproduce a bug, or let an agent work without touching the original instance.

Now [Solanica](https://solanica.io) is opening up the code behind it.

The [OpenEverest branching plugin](https://github.com/solanicaio/plugin-branching) is in the `solanicaio` organization and become an Apache License 2.0 open source project. The repository contains the Kubernetes resources, controllers, provider engines, API, and UI used to create branches, reset them, take restore points, roll back, and promote a branch.

Opening the plugin makes room for contributions where this feature grows fastest: more database providers, more storage backends, stronger recovery semantics, and better automation around migrations and agents.

Read the [Branching Plugin documentation](https://solanica.io/docs/extensions/plugin-branching/overview) for installation, supported providers, storage requirements, Kubernetes resources, and API examples.

![A side-by-side diagram showing an isolated database branch and an in-place checkpoint with rollback](branch-vs-checkpoint.svg)

*A branch isolates new work on another Instance. A checkpoint keeps the same Instance and preserves a destructive rollback path.*

## Branch and checkpoint solve different problems

The plugin's UI calls a checkpoint a **restore point**. In this post, "checkpoint" means the point in time to which the whole instance can be rolled back. It is not only the PostgreSQL `CHECKPOINT` command, although PostgreSQL checkpoints are one part of the implementation.

A branch and a checkpoint can both start with a Kubernetes `VolumeSnapshot`. After that, they optimize for different outcomes.

<div class="oe-table-wrap">
  <table class="oe-table" aria-label="Database branch and checkpoint comparison">
    <thead>
      <tr>
        <th>Decision point</th>
        <th class="oe-branch"><b>Database branch</b><small>Move work elsewhere</small></th>
        <th class="oe-checkpoint"><b>Checkpoint + rollback</b><small>Keep work in place</small></th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">Where work runs</th>
        <td><span class="oe-value">A new database Instance</span></td>
        <td><span class="oe-value">The original Instance</span></td>
      </tr>
      <tr>
        <th scope="row">Isolation</th>
        <td><span class="oe-value">Full data and compute isolation</span></td>
        <td><span class="oe-value">No isolation</span></td>
      </tr>
      <tr>
        <th scope="row">Extra compute</th>
        <td><span class="oe-value">Yes, for an instance branch</span></td>
        <td><span class="oe-value">No</span></td>
      </tr>
      <tr>
        <th scope="row">Endpoint</th>
        <td><span class="oe-value">New endpoint</span></td>
        <td><span class="oe-value">Same endpoint</span></td>
      </tr>
      <tr>
        <th scope="row">If the test fails</th>
        <td><span class="oe-value">Delete the branch</span><span class="oe-soft">The original never moved.</span></td>
        <td><span class="oe-value">Roll the Instance back</span><span class="oe-soft">It restarts from the snapshot.</span></td>
      </tr>
      <tr>
        <th scope="row">Later writes</th>
        <td><span class="oe-value">Stay on the original</span></td>
        <td><span class="oe-value">Are discarded</span></td>
      </tr>
      <tr>
        <th scope="row">Client impact</th>
        <td><span class="oe-value">None on the original</span></td>
        <td><span class="oe-value">Reconnects required during rollback</span></td>
      </tr>
      <tr>
        <th scope="row">Best fit</th>
        <td>Previews, parallel tests, risky production-like work</td>
        <td>Schema experiments, migrations, bounded agent work</td>
      </tr>
    </tbody>
  </table>
</div>

The short version is:

> A branch gives risky work another place to run. A checkpoint gives risky work a way back.

## How a branch works

A Snapshot branch is a new single-node Instance created from a copy-on-write snapshot of the source.

1. The plugin chooses a healthy standby when one is available.
2. It waits until the standby contains the writes committed when the branch was requested.
3. It asks the database to checkpoint or reach a recoverable storage state.
4. It creates a `VolumeSnapshot`.
5. The provider creates a new Instance from that snapshot.

The source keeps running. The branch gets separate pods, CPU, memory, configuration, credentials, and an endpoint. Changes on either side do not leak into the other.

That isolation has a cost: a new database Instance has to start. The plugin can make the storage copy in seconds when the CSI driver supports copy-on-write cloning, but it still needs to schedule and start another database.

## How a checkpoint and rollback work

A checkpoint takes the inverse approach. No new compute Instance is created.

1. The plugin snapshots the volumes of the current Instance.
2. Applications keep using the same endpoint.
3. If the change succeeds, delete the restore point when it is no longer needed.
4. If the change fails, stop the Instance, recreate its PVCs from the snapshots, and start it again.

For PostgreSQL, the plugin checkpoints each Instance and snapshots standbys before the primary. The restored database starts with crash recovery from the snapshot's own `pg_wal`.

MariaDB restore points capture the replicas before the primary. Branch creation waits for a replica to reach the requested GTID when replication is enabled, and synchronizes a Galera node before snapshotting. InnoDB performs crash recovery when the restored volume starts.

Rollback is deliberately destructive. Every database change after the restore point disappears. The database also restarts, so connected clients must reconnect. External side effects—emails, payments, queue consumers, API calls—are not rolled back.

## What we measured

We tested five idle and five busy checkpoint/rollback cycles for PostgreSQL and MariaDB. The PostgreSQL source contained 40 million `pgbench` rows and was about 6.5 GB. The MariaDB source contained eight `sysbench` tables with 1 million rows each, about 1.8 GB of data and indexes.

The storage was OpenEBS ZFS LocalPV with copy-on-write snapshots. The busy PostgreSQL run sustained about 600 transactions per second with eight clients. The busy MariaDB run sustained about 170 to 180 transactions per second with eight threads.

The table shows medians across five runs. The client outage is the period in which new database connections could not succeed.

![Stacked bars comparing checkpoint creation time and rollback client outage for PostgreSQL and MariaDB](checkpoint-benchmark.svg)

<div class="oe-table-wrap">
  <table class="oe-table oe-benchmark" aria-label="Checkpoint and rollback benchmark results">
    <thead>
      <tr>
        <th>Database</th>
        <th>Workload</th>
        <th>Create checkpoint</th>
        <th>Rollback ready</th>
        <th>Client outage</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><span class="oe-engine"><b>PostgreSQL 18.7</b><small>two nodes</small></span></td>
        <td>Idle</td>
        <td class="oe-time">6.23 s</td>
        <td class="oe-time">19.76 s</td>
        <td class="oe-time oe-outage">17.74 s</td>
      </tr>
      <tr>
        <td><span class="oe-engine"><b>PostgreSQL 18.7</b><small>two nodes</small></span></td>
        <td>Busy · ~600 TPS</td>
        <td class="oe-time">7.11 s</td>
        <td class="oe-time">22.00 s</td>
        <td class="oe-time oe-outage">19.25 s</td>
      </tr>
      <tr>
        <td><span class="oe-engine"><b>MariaDB 12.3</b><small>standalone</small></span></td>
        <td>Idle</td>
        <td class="oe-time">2.19 s</td>
        <td class="oe-time">26.04 s</td>
        <td class="oe-time oe-outage">24.61 s</td>
      </tr>
      <tr>
        <td><span class="oe-engine"><b>MariaDB 12.3</b><small>standalone</small></span></td>
        <td>Busy · ~170–180 TPS</td>
        <td class="oe-time">2.20 s</td>
        <td class="oe-time">28.93 s</td>
        <td class="oe-time oe-outage">26.98 s</td>
      </tr>
    </tbody>
  </table>
</div>

Creating the checkpoint did not cause an obvious throughput interruption. PostgreSQL's median TPS change during checkpoint creation was -3.6% and MariaDB's was +0.2%, both within normal run-to-run variation in this test.

For comparison, one Snapshot branch of the 6.5 GB PostgreSQL source became ready in 24.8 seconds and contained all 40 million rows. That is a representative run, not a five-run median.

## The consistency test matters more than the clock

Speed is only useful if rollback has the right transaction boundary.

For every test, we:

1. committed a marker row before the restore point;
2. created the restore point;
3. committed another marker after it;
4. rolled the Instance back;
5. verified that the first row remained and the second one disappeared.

All 20 cases passed.

That test does not turn a crash-consistent volume snapshot into a distributed transaction. Applications still need to consider queues, object storage, and third-party services. But it confirms the database checkpoint/rollback contract tested here: committed data before the point survives, and later database writes do not.

## Copy-on-write changes the storage story

A copy-on-write snapshot is initially cheap in space because it records metadata and continues to reference the existing blocks. Space starts growing when either the live volume or its snapshot-backed clones need to keep different versions of a block.

In the PostgreSQL test, creating the restore point caused no measurable increase at the storage pool's reporting precision. After writing a 196 MB table, aggregate physical allocation grew by about 210 MB across the primary and standby volumes. Rolling back removed the table.

The exact numbers depend on the CSI driver, compression, database engine, and workload. The important rule is that a retained restore point is not permanent metadata-only storage. It pins the old state and should have a lifetime or retention policy.

## Which primitive should you choose?

Use a **branch** when:

- the original database must keep serving without rollback risk;
- you need several experiments to run in parallel;
- preview environments need their own endpoints and credentials;
- the test can justify extra compute.

Use a **checkpoint** when:

- you intend to test on the existing endpoint;
- duplicate database compute is unnecessary;
- losing writes after the checkpoint is the expected failure behavior;
- a short restart and client reconnect window are acceptable.

For agents, the distinction is useful too. A branch is the safer default for autonomous work. A checkpoint is faster when the task is explicit, bounded, and easy to revert: "take a restore point, apply the migration, run the checks, and either keep the result or roll back."

OpenEverest keeps these as separate primitives. Automation can combine them into workflows without hiding the isolation and durability tradeoffs from users.

## What Solanica is open-sourcing

The branching plugin repository contains:

- the `Branch`, `RestorePoint`, and `Operation` CRDs;
- the resumable controller and HTTP API;
- PostgreSQL, MariaDB, and SQL Server snapshot engines;
- in-instance PostgreSQL clone support;
- the OpenEverest UI extension;
- Helm packaging, tests, architecture notes, and storage guidance.

It will be licensed under Apache License 2.0, like the core OpenEverest project and its providers.

We want the next improvements to happen with the community. Useful contributions include:

- engines for additional database providers;
- tests against more CSI snapshot implementations;
- better retention and capacity visibility;
- automatic migration and agent workflows built on the existing CRDs;
- recovery improvements for multi-node topologies.

## More branching posts

- [Database Branching for AI Agents: PostgreSQL Copies in Milliseconds, Not Minutes](https://solanica.io/blog/agentic-databases-branching/)
- [Database Branching for Microsoft SQL Server](https://solanica.io/blog/sql-server-database-branching/)
- [Bringing MariaDB to the Agentic World: Database Branching, Tested](https://solanica.io/blog/mariadb-database-branching/)

## Try both recovery models

<div class="oe-cta">
  <div class="oe-cta-copy">
    <h3>Start with the branching guide</h3>
    <p>Install the plugin, create one branch and one restore point on a disposable Instance, and see which recovery model fits your workload.</p>
  </div>
  <div class="oe-cta-actions">
    <a class="oe-cta-primary" href="https://solanica.io/docs/extensions/plugin-branching/overview">Read the branching docs</a>
    <a class="oe-cta-secondary" href="https://github.com/solanicaio/plugin-branching">Explore the source</a>
  </div>
</div>

Choose a **branch** when you need another isolated database. Choose a **checkpoint** when the right answer is a fast way back to a known state.
