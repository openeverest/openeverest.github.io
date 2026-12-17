---
title: "PgBouncer on Kubernetes: What It Pools, What It Routes, and What Can Break"
date: 2026-12-18T00:00:00Z
draft: false
toc: true
image:
  url: pgbouncer-blog.png
authors:
  - spron-in
tags:
  - blog
  - postgresql
  - pgbouncer
  - kubernetes
  - performance
  - openeverest
summary: "PgBouncer does not split reads and writes. It reduces PostgreSQL connection work, while separate endpoints and pool modes decide where traffic goes and which session behavior survives. We tested both OpenEverest PostgreSQL providers with the same pgbench workloads."
---

The first thing to get straight is this: **PgBouncer is not a read/write splitter.**

It sits in front of PostgreSQL, accepts many client connections, and multiplexes
them onto a smaller number of server connections. If your application needs
reads to go to replicas and writes to go to the primary, the application or
another routing layer must make that decision. PgBouncer only sees the endpoint
its client used.

That distinction matters because OpenEverest has two PostgreSQL providers:
CloudNativePG and Percona PostgreSQL. Both use PgBouncer, but they expose
different controls around it.

We ran the same PostgreSQL workload through both providers to answer four
practical questions:

1. When does PgBouncer improve throughput or tail latency?
2. What changes between `session` and `transaction` pooling?
3. What does a read-only Pooler add?
4. What happens when a primary or PgBouncer pod disappears?

## The short version

<div class="pgb-callout">
  <p><strong>PgBouncer helps most when connections come and go.</strong> With 100 clients reconnecting for every transaction, mean throughput increased from 35.9 to 95.3 TPS on the CloudNativePG path and from 58.8 to 89.6 TPS on the Percona path.</p>
  <p><strong>It is not a read/write router.</strong> OpenEverest can create separate read-write and read-only endpoints; the client chooses one.</p>
  <p><strong>Pool mode is an application contract.</strong> Transaction pooling can reuse more backend connections, but temp tables, session variables, SQL-level prepared statements, and session locks can stop behaving the way an application expects.</p>
  <p><strong>Failover needs reconnect logic.</strong> PgBouncer can keep the database endpoint stable, but it cannot turn an in-flight failed transaction into a successful one.</p>
</div>

## What we tested

<div class="pgb-test-grid">
  <article class="pgb-test-card">
    <span class="pgb-test-card__eyebrow">Stack</span>
    <strong>PostgreSQL 18 + PgBouncer 1.26</strong>
    <p>Three database pods and two Pooler pods per provider on a three-node Kubernetes cluster.</p>
  </article>
  <article class="pgb-test-card">
    <span class="pgb-test-card__eyebrow">Resources</span>
    <strong>1 CPU + 1 GiB per database pod</strong>
    <p>A warm scale-20 pgbench dataset kept the database cost comparable across paths.</p>
  </article>
  <article class="pgb-test-card">
    <span class="pgb-test-card__eyebrow">Clients</span>
    <strong>20 and 100 clients</strong>
    <p>Both persistent connections and clients reconnecting for every transaction.</p>
  </article>
  <article class="pgb-test-card">
    <span class="pgb-test-card__eyebrow">Paths</span>
    <strong>Direct, read-write, and read-only</strong>
    <p>The same pgbench client exercised direct PostgreSQL and PgBouncer endpoints.</p>
  </article>
</div>

CloudNativePG provider `0.4.7` used PostgreSQL `18.7`; Percona PostgreSQL
provider `0.7.3` used `18.7.1-2`. These operators do not have identical
defaults, so this is a comparison of connection paths, not a declaration that
one provider is universally faster.

## Connection churn is where pooling shows up

With persistent clients, direct PostgreSQL and PgBouncer were in the same
performance range in the 20-client control run. PostgreSQL still had to
execute the same transactions, and the extra proxy hop did not make those
transactions cheaper.

The reconnect-heavy case was different. Every client opened a new TLS
connection, ran one transaction, and disconnected. Switch between throughput
and tail latency below:

<div class="pgb-chart-tabs" data-pgb-chart>
  <div class="pgb-chart-tabs__nav" role="tablist" aria-label="Reconnect-heavy benchmark metric">
    <button type="button" class="pgb-chart-tab is-active" role="tab" aria-selected="true" data-src="pgbouncer-connection-churn-tps.svg" data-alt="Bar chart comparing direct PostgreSQL, session pooling, and transaction pooling throughput for 100 reconnecting clients.">Throughput</button>
    <button type="button" class="pgb-chart-tab" role="tab" aria-selected="false" data-src="pgbouncer-connection-churn-p95.svg" data-alt="Bar chart comparing direct PostgreSQL and PgBouncer p95 latency for 100 reconnecting clients.">p95 latency</button>
  </div>
  <a class="pgb-chart-tabs__link" href="pgbouncer-connection-churn-tps.svg">
    <img class="pgb-chart-tabs__image" src="pgbouncer-connection-churn-tps.svg" width="1200" height="720" loading="lazy" alt="Bar chart comparing direct PostgreSQL, session pooling, and transaction pooling throughput for 100 reconnecting clients.">
  </a>
</div>

<div class="pgb-table-wrap" role="region" aria-label="Reconnect-heavy benchmark results" tabindex="0">

| Provider | Path | Mean TPS | p95 latency |
|---|---|---:|---:|
| CloudNativePG | Direct PostgreSQL | 35.9 | 5.83 s |
| CloudNativePG | PgBouncer session | 83.8 | — |
| CloudNativePG | PgBouncer transaction | 95.3 | 1.96 s |
| Percona | Direct PostgreSQL | 58.8 | 4.36 s |
| Percona | PgBouncer session | 90.5 | — |
| Percona | PgBouncer transaction | 89.6 | 1.89 s |

</div>

The gain is not evidence that PgBouncer accelerates SQL. It reduces the amount
of PostgreSQL connection setup and teardown performed by the reconnect-heavy
clients. That is why p95 matters as much as TPS in this test: fewer connections
spent waiting, authenticating, and getting a backend.

With 20 persistent clients, the difference was much smaller:

[![Mean throughput for 20 persistent clients through direct PostgreSQL, session pooling, and transaction pooling.](pgbouncer-persistent-clients-tps.svg)](pgbouncer-persistent-clients-tps.svg)

*Pooling still adds an extra hop. The gain only appears when it can reuse connection work that would otherwise be repeated.*

## Session pooling and transaction pooling are not interchangeable

`session` and `transaction` are not two performance levels. They make different
promises to the client.

<div class="pgb-table-wrap" role="region" aria-label="PgBouncer pool mode behavior" tabindex="0">

| Mode | Server connection is returned | Session behavior |
|---|---|---|
| `session` | When the client disconnects | Temp tables, `SET`, session advisory locks, SQL-level `PREPARE`, and `LISTEN/NOTIFY` stay tied to that client |
| `transaction` | When the transaction ends | State must be safe to reset or move to a different server connection |
| `statement` | After each statement | Only suitable for clients that do not rely on multi-statement transaction or session state |

</div>

`statement` mode is a PgBouncer option, but a provider may not expose it as a
first-class choice. CloudNativePG in OpenEverest offers `session` and
`transaction`. The Percona provider accepts PgBouncer global configuration as
YAML, so an administrator can set `pool_mode` explicitly. We did not use
`statement` mode for the main benchmark because the pgbench workload contains
multi-statement transactions.

### What actually broke in transaction mode

We ran four session-sensitive workloads against the CloudNativePG Pooler with
100 concurrent clients:

- temp tables;
- SQL-level `PREPARE`;
- session advisory locks;
- a per-session `SET`.

In session mode, they completed without errors. In transaction mode, the
temp-table test produced duplicate-key collisions because a different client
could land on a server connection that still owned the temp table. SQL-level
`PREPARE` alternated between `prepared statement already exists` and
`prepared statement does not exist`.

[![Compatibility matrix showing session and transaction pool mode behavior for temp tables, SQL PREPARE, advisory locks, and SET.](pgbouncer-pool-mode-compatibility.png)](pgbouncer-pool-mode-compatibility.png)

The prepared-statement result needs one precise distinction: this test used
SQL-level `PREPARE` and `EXECUTE`, not only PostgreSQL protocol-level prepared
statements issued by a driver. Protocol prepared statements can be tracked by
newer PgBouncer versions when configured for them, but the driver and
PgBouncer settings still need to be tested together.

Session variables were also not the strongest correctness signal by themselves.
The dangerous part is assuming every client session has a private server
session. It does in session mode. It does not in transaction mode.

## `SHOW POOLS` makes the queue visible

A useful PgBouncer test is not complete with TPS and average latency alone.
At 100 connected clients, each CloudNativePG Pooler pod had about 20 active
server connections and dozens of client connections waiting:

[![Time series showing waiting client connections on two CNPG PgBouncer pods.](pgbouncer-client-queue.png)](pgbouncer-client-queue.png)

The first samples showed 20 active clients and 23 waiting clients on one pod,
and 20 active clients and 38 waiting clients on the other. The backend was
busy; PgBouncer was doing exactly what its pool limit required and queueing
the excess.

That is the shape to watch in production:

- PostgreSQL connections stop at the pool size;
- client connections continue to arrive;
- `cl_waiting` and `maxwait` rise;
- application latency increases before PostgreSQL reports a connection storm.

If you tune only `max_connections` in PostgreSQL, you can miss that the
bottleneck has moved to the PgBouncer queue.

## A read-only endpoint is not automatic read/write splitting

There are two different designs:

```text
One endpoint, SQL inspection:
client -> proxy -> primary or replica

Two endpoints, client routing:
client -> RW Pooler -> primary
client -> RO Pooler -> replicas
```

PgBouncer implements the second model when it is connected to a dedicated
read-only backend service. It does not inspect a statement and decide that
`SELECT` belongs on a replica.

CloudNativePG in OpenEverest can create both Pooler types. Its connection
Secret contains the RW host in `host` and the RO Pooler in `host-ro`:

[![OpenEverest database details showing the CloudNativePG PgBouncer endpoint, session mode, read-only pooling, and two Pooler instances.](openeverest-cnpg-pgbouncer.png)](openeverest-cnpg-pgbouncer.png)

The Percona provider exposes its PgBouncer endpoint and arbitrary PgBouncer
configuration, but the OpenEverest connection Secret currently contains one
host:

[![OpenEverest database details showing Percona PgBouncer configuration and the published connection endpoint.](openeverest-percona-pgbouncer.png)](openeverest-percona-pgbouncer.png)

The Percona operator creates a direct replica Service as well. It is usable
from Kubernetes, but the provider does not publish it as `host-ro` in the
OpenEverest connection details. A client that wants that route has to
discover or configure it separately.

On the CNPG RO Pooler, 100 read-only clients produced:

<div class="pgb-table-wrap pgb-table-wrap--compact" role="region" aria-label="Read-only endpoint throughput" tabindex="0">

| Endpoint | Mean queries/s |
|---|---:|
| RW Pooler to primary | 2,512.8 |
| RO Pooler to replicas | 4,198.4 |

</div>

[![Bar chart comparing CloudNativePG read throughput through the RW Pooler and RO Pooler.](pgbouncer-read-routing-tps.svg)](pgbouncer-read-routing-tps.svg)

A write sent to the RO endpoint failed in PostgreSQL:

```text
ERROR: cannot execute UPDATE in a read-only transaction
```

That is a useful guardrail, but it is not routing. The application still
needs a separate read connection.

### Read replicas trade consistency for read capacity

We paused WAL replay on both CNPG replicas, changed `pgbench_accounts` on the
primary, and read the row through the RO Pooler:

```text
replica value before primary write: 0
new primary value: 97531546
RO Pooler while replay paused: 0
RO Pooler after replay resumed: 97531546
```

The replica endpoint did its job. It returned the most recent value available
on the replica, not the newest committed value on the primary. A read-after-write
request can therefore go to the wrong version of the truth from the
application's point of view.

Use an RO endpoint for feeds, reports, caches, search indexes, or pages that
tolerate replica lag. Keep the first read after a write on the primary unless
the system explicitly handles lag.

## Failover keeps the endpoint, not every TCP session

PgBouncer helps clients find the current primary because it sits in front of
the PostgreSQL services. It does not make an interrupted transaction
retryable.

We ran 40 clients through transaction-mode PgBouncer and deleted the primary
pod. Both operators promoted a surviving replica, but almost every in-flight
pgbench client received a terminated connection:

- CNPG: 40 of 40 clients aborted;
- Percona: 39 of 40 clients aborted.

[![Timeline of PgBouncer transaction throughput during a primary failure for CNPG and Percona PostgreSQL.](pgbouncer-primary-failover.png)](pgbouncer-primary-failover.png)

The remaining pool can reconnect after the new primary is available. The
application still needs:

- bounded retry with backoff;
- a transaction timeout;
- correct handling for an ambiguous commit;
- idempotent operations, or an idempotency key, before retrying writes.

We also removed a PgBouncer pod while the workload was running. With a normal,
graceful rollout, the clients saw no failed transactions and only a temporary
throughput dip. That is a pod replacement problem. A failed PostgreSQL primary
is a different event because existing backend work is terminated.

## Which mode should you use?

Start with session mode unless measurement and application behavior justify a
change. It preserves the PostgreSQL session model and is the safer default for
an existing application.

<div class="pgb-mode-grid">
  <article class="pgb-mode-card pgb-mode-card--recommended">
    <span class="pgb-mode-card__badge">Default</span>
    <h3>Session mode</h3>
    <p>Use it when compatibility matters more than squeezing the backend pool.</p>
    <ul>
      <li>Temporary tables or session-level <code>SET</code></li>
      <li><code>LISTEN/NOTIFY</code>, cursors, or session advisory locks</li>
      <li>SQL-level prepared statements or state across requests</li>
    </ul>
  </article>
  <article class="pgb-mode-card">
    <span class="pgb-mode-card__badge">Opt in</span>
    <h3>Transaction mode</h3>
    <p>Use it after testing the actual driver and ORM.</p>
    <ul>
      <li>Transactions are short and application state is stateless</li>
      <li>Connection count is the measured bottleneck</li>
      <li>A larger client queue is acceptable during backend saturation</li>
    </ul>
  </article>
  <article class="pgb-mode-card">
    <span class="pgb-mode-card__badge">Specialized</span>
    <h3>Statement mode</h3>
    <p>Use only for clients that do not rely on multi-statement transactions or session state.</p>
    <p>It is not a performance switch to combine with an untested production rollout.</p>
  </article>
</div>

## What OpenEverest exposes

The CloudNativePG provider gives the pool shape first-class fields:

```yaml
spec:
  providerRef:
    name: provider-cloudnative-pg
  components:
    proxy:
      type: pgbouncer
      replicas: 2
      parameters:
        poolMode: transaction
        readOnly: true
```

This creates a RW Pooler and an optional RO Pooler. The connection Secret's
`host` and `host-ro` point at those endpoints.

The Percona provider exposes PgBouncer's global configuration directly:

```yaml
spec:
  providerRef:
    name: provider-percona-postgresql
  components:
    proxy:
      type: pgbouncer
      replicas: 2
      parameters:
        configuration: |
          pool_mode: transaction
          max_client_conn: "2000"
          default_pool_size: "40"
          reserve_pool_size: "10"
          query_wait_timeout: "30"
```

That is a different product choice: CNPG emphasizes explicit RW/RO Pooler
primitives, while the Percona provider gives the DBA direct access to the
PgBouncer global parameter surface.

## Questions DBAs usually ask

<details class="pgb-faq">
<summary>Does PgBouncer do read/write splitting?</summary>
<div class="pgb-faq__answer">
No. PgBouncer does not parse SQL to route reads to replicas. Use separate RW and
RO endpoints, or a router designed for query routing.
</div>
</details>

<details class="pgb-faq">
<summary>Is transaction mode always faster?</summary>
<div class="pgb-faq__answer">
No. It can accept more client sessions on fewer PostgreSQL backends, but the
database still executes every transaction. In this test, transaction mode did
not materially improve reconnect throughput over session mode because the
database CPU and the transaction itself were the limiting factors.
</div>
</details>

<details class="pgb-faq">
<summary>Can I send read-after-write traffic to a replica?</summary>
<div class="pgb-faq__answer">
Not without accepting or managing replica lag. Use the primary immediately
after a write unless the application has a consistency policy.
</div>
</details>

<details class="pgb-faq">
<summary>Does PgBouncer make PostgreSQL failover transparent?</summary>
<div class="pgb-faq__answer">
It keeps the client endpoint stable and reconnects server-side pool
connections. An application transaction interrupted during failover still
fails and must be retried safely.
</div>
</details>

<details class="pgb-faq">
<summary>Which OpenEverest provider should I use?</summary>
<div class="pgb-faq__answer">
Choose based on the behavior you need. The CloudNativePG provider gives a
first-class optional RO Pooler in OpenEverest connection details. The Percona
provider exposes PgBouncer global configuration directly and the underlying
operator provides a separate replica Service. Your application, monitoring,
and operational requirements should make the choice.
</div>
</details>

## Method and downloadable data

The full tests used three repetitions for the benchmark matrix, a warm
scale-20 dataset, fixed resource limits, and the same pgbench client scripts
for each provider. The p95 values came from raw per-transaction pgbench logs in
one 60-second reconnect test per path.

The results answer what this configuration did. They are not a universal
ranking of CloudNativePG, Percona, or PostgreSQL versions. Run the same tests
against your transaction length, driver, TLS setup, and pool limits before
changing a production mode.

<details class="pgb-data-details">
  <summary>Open the result data and test notes</summary>
  <ul>
    <li><a href="benchmark-summary.csv">Full benchmark summary (CSV)</a></li>
    <li><a href="tail-latency.csv">p50, p95, p99, and maximum reconnect latency (CSV)</a></li>
  </ul>
  <p>Throughput is the mean of three repetitions unless the methodology section calls out a one-run tail-latency sample. Error bars in the charts show observed minimum and maximum values.</p>
</details>

For a PgBouncer deployment, the useful question is not “Which proxy is
fastest?” It is “Which connection and session behavior does this application
need?” Once that is clear, the pool mode, queue limits, and read endpoint
become concrete choices rather than defaults you hope are safe.

<section class="pgb-cta" aria-labelledby="pgb-cta-title">
  <div class="pgb-cta__copy">
    <h3 id="pgb-cta-title">Try PgBouncer on OpenEverest</h3>
    <p>Install OpenEverest, then choose the PostgreSQL provider whose pooling and routing controls fit your application.</p>
  </div>
  <div class="pgb-cta__actions">
    <a class="pgb-cta__primary" href="https://openeverest.io/docs/next/quick-install/">Try OpenEverest</a>
    <a href="https://github.com/openeverest/provider-cloudnative-pg">CloudNativePG provider</a>
    <a href="https://github.com/openeverest/provider-percona-postgresql">Percona provider</a>
  </div>
</section>

<style>
.pgb-callout {
  margin: 1.5rem 0 2rem;
  padding: 1.25rem 1.4rem;
  border: 1px solid rgba(52, 100, 216, 0.25);
  border-left: 5px solid #3464d8;
  border-radius: 0.75rem;
  background: #f7f9ff;
}
.pgb-callout p:last-child { margin-bottom: 0; }
.pgb-test-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .9rem;
  margin: 1.4rem 0 1.5rem;
}
.pgb-test-card {
  padding: 1rem 1.05rem;
  border: 1px solid #dce3ee;
  border-radius: .8rem;
  background: #fff;
  box-shadow: 0 5px 18px rgba(22, 22, 65, .05);
}
.pgb-test-card__eyebrow {
  display: block;
  margin-bottom: .35rem;
  color: #66758a;
  font-size: .7rem;
  font-weight: 750;
  letter-spacing: .08em;
  text-transform: uppercase;
}
.pgb-test-card strong { color: #161641; }
.pgb-test-card p { margin: .35rem 0 0; color: #526274; font-size: .92rem; }
.pgb-table-wrap {
  margin: 1.4rem 0 1.8rem;
  overflow-x: auto;
  border: 1px solid #dce3ee;
  border-radius: .8rem;
  background: #fff;
  box-shadow: 0 5px 18px rgba(22, 22, 65, .05);
}
.pgb-table-wrap table {
  width: 100%;
  min-width: 620px;
  margin: 0;
  border-collapse: collapse;
  font-size: .92rem;
}
.pgb-table-wrap--compact table { min-width: 420px; }
.pgb-table-wrap th,
.pgb-table-wrap td {
  padding: .8rem 1rem;
  border: 0;
  border-bottom: 1px solid #e5eaf1;
  text-align: left;
  vertical-align: top;
}
.pgb-table-wrap thead th {
  background: #161641;
  color: #fff;
  font-size: .75rem;
  letter-spacing: .04em;
  text-transform: uppercase;
}
.pgb-table-wrap tbody tr:nth-child(even) { background: #f8f9fc; }
.pgb-table-wrap tbody tr:last-child td { border-bottom: 0; }
.pgb-table-wrap tbody td:first-child { color: #161641; font-weight: 650; }
.pgb-table-wrap th[align="right"],
.pgb-table-wrap td[align="right"] {
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.pgb-chart-tabs {
  margin: 1.75rem 0;
}
.pgb-chart-tabs__nav {
  display: inline-flex;
  gap: .35rem;
  margin-bottom: .75rem;
  padding: .3rem;
  border-radius: .65rem;
  background: #eef1f6;
}
.pgb-chart-tab {
  border: 0;
  border-radius: .45rem;
  padding: .55rem .9rem;
  background: transparent;
  color: #344054;
  cursor: pointer;
  font: inherit;
  font-weight: 600;
}
.pgb-chart-tab.is-active {
  background: #fff;
  color: #173f9f;
  box-shadow: 0 1px 3px rgba(16, 24, 40, .14);
}
.pgb-chart-tabs__link,
.pgb-chart-tabs__image {
  display: block;
}
.pgb-chart-tabs__image {
  width: 100%;
  height: auto;
  border: 1px solid #e4e7ec;
  border-radius: .75rem;
}
.pgb-mode-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  margin: 1.5rem 0 2rem;
}
.pgb-mode-card {
  position: relative;
  padding: 1.15rem;
  border: 1px solid #dce3ee;
  border-radius: .85rem;
  background: #fff;
}
.pgb-mode-card--recommended { border-color: #0aa66e; box-shadow: inset 0 4px #0aa66e; }
.pgb-mode-card__badge {
  display: inline-block;
  margin-bottom: .7rem;
  padding: .2rem .5rem;
  border-radius: 999px;
  background: #eef2ff;
  color: #294a9f;
  font-size: .68rem;
  font-weight: 750;
  letter-spacing: .05em;
  text-transform: uppercase;
}
.pgb-mode-card--recommended .pgb-mode-card__badge { background: #e7f8f1; color: #067651; }
.pgb-mode-card h3 { margin: 0 0 .45rem; color: #161641; font-size: 1.15rem; }
.pgb-mode-card p { margin: .45rem 0; color: #526274; font-size: .92rem; }
.pgb-mode-card ul { margin: .75rem 0 0; padding-left: 1.15rem; font-size: .88rem; }
.pgb-mode-card li + li { margin-top: .35rem; }
.pgb-faq {
  margin: .75rem 0;
  border: 1px solid #dce3ee;
  border-radius: .75rem;
  background: #fff;
  overflow: hidden;
}
.pgb-faq summary {
  position: relative;
  padding: .9rem 3rem .9rem 1rem;
  cursor: pointer;
  color: #161641;
  font-weight: 700;
  list-style: none;
}
.pgb-faq summary::-webkit-details-marker { display: none; }
.pgb-faq summary::after {
  content: "+";
  position: absolute;
  right: 1rem;
  top: 50%;
  color: #7790de;
  font-size: 1.25rem;
  transform: translateY(-50%);
}
.pgb-faq[open] summary { background: #f7f9fc; }
.pgb-faq[open] summary::after { content: "−"; }
.pgb-faq__answer { padding: .25rem 1rem 1rem; color: #526274; }
.pgb-cta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.4rem;
  margin: 2rem 0;
  padding: 1.35rem;
  border: 1px solid #dce3ee;
  border-left: 5px solid #0aa66e;
  border-radius: .85rem;
  background: #f8f9fc;
}
.pgb-cta__copy { flex: 1 1 300px; }
.pgb-cta h3 { margin: 0 0 .35rem; color: #161641; }
.pgb-cta p { margin: 0; color: #526274; }
.pgb-cta__actions { display: flex; flex-wrap: wrap; gap: .6rem; }
.pgb-cta__actions a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 42px;
  padding: .55rem .9rem;
  border: 1px solid #bfc9d8;
  border-radius: .5rem;
  background: #fff;
  color: #161641 !important;
  font-size: .86rem;
  font-weight: 700;
  text-decoration: none;
}
.pgb-cta__actions .pgb-cta__primary {
  border-color: #0aa66e;
  background: #0aa66e;
  color: #fff !important;
}
.pgb-data-details {
  margin: 1.5rem 0 2rem;
  padding: .8rem 1rem;
  border: 1px solid #d0d5dd;
  border-radius: .65rem;
}
.pgb-data-details summary {
  cursor: pointer;
  font-weight: 600;
}
@media(max-width:800px) {
  .pgb-mode-grid { grid-template-columns: 1fr; }
  .pgb-cta { align-items: flex-start; flex-direction: column; }
}
@media(max-width:640px) {
  .pgb-test-grid { grid-template-columns: 1fr; }
  .pgb-table-wrap {
    margin-left: -1rem;
    margin-right: -1rem;
    border-left: 0;
    border-right: 0;
    border-radius: 0;
  }
  .pgb-cta__actions { width: 100%; }
  .pgb-cta__actions a { flex: 1 1 160px; }
}
</style>

<script>
document.querySelectorAll("[data-pgb-chart]").forEach(function (chart) {
  const image = chart.querySelector(".pgb-chart-tabs__image");
  const link = chart.querySelector(".pgb-chart-tabs__link");
  chart.querySelectorAll(".pgb-chart-tab").forEach(function (button) {
    button.addEventListener("click", function () {
      chart.querySelectorAll(".pgb-chart-tab").forEach(function (tab) {
        const active = tab === button;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
      });
      image.src = button.dataset.src;
      image.alt = button.dataset.alt;
      link.href = button.dataset.src;
    });
  });
});
</script>
