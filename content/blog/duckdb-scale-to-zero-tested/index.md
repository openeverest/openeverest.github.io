---
title: "DuckDB on Kubernetes, Only When You Query It"
date: 2026-12-15T18:30:00+03:00
draft: false
toc: true
image:
  url: blog-duckdb-to-zero.png
  attribution:
authors:
  - spron-in
tags:
  - duckdb
  - ducklake
  - keda
  - autoscaling
  - kubernetes
  - analytics
summary: We tested plugin-duckdb v0.1.2 with a real DuckLake table to measure sleep, first-query latency, warm queries, concurrency, and the cost of the always-on activation gateway.
---

Analytical databases are often busy in bursts and empty between them. An
engine can use several cores for a minute, then sit idle until the next
dashboard refresh, notebook run, or batch job.

The first version of the
[DuckDB plugin for OpenEverest](/blog/ducklake-duckdb-on-openeverest/) could
add read replicas, but not remove the last one. That changed in
`plugin-duckdb` v0.1.2: a read-only endpoint can now put its DuckDB workers to
sleep and wake them on the first HTTP or PostgreSQL query.

The important distinction is that *DuckLake does not scale to zero*. Its
PostgreSQL catalog and Parquet data remain in place. The disposable DuckDB
compute owned by `plugin-duckdb` goes to zero. The activation gateway stays at
the stable endpoint, catches the first query, and asks KEDA to bring compute
back.

I tested the full transition on a ten-million-row DuckLake table: idle, first
query, warm query, an eight-request burst, and idle again.

## How it works

The endpoint keeps two sides separate:

*   The **DuckLake target** holds the durable state: table metadata in
    PostgreSQL and data files in S3-compatible storage.
*   The **DuckDB endpoint** holds disposable query compute. Its workers can be
    replaced, added, or removed without moving the table.

Scale-to-zero adds one small, always-on component in front of the worker
Service:

1. A client uses the endpoint's normal HTTP or PostgreSQL address.
2. The activation gateway authenticates the request.
3. If no worker is ready, it holds the request and reports demand to KEDA.
4. KEDA starts DuckDB workers.
5. The gateway forwards the request when a worker is ready.

The client sees a slower first request, not a new address, a reconnect flow, or
a serverless control plane outside the cluster.

![A stable HTTP or PostgreSQL endpoint reaches an always-on activation gateway, which wakes one or more DuckDB workers while DuckLake keeps the durable catalog and objects.](scale-to-zero-cover.svg)

## Our lab

I used:

*   Kubernetes 1.36 on three 4-vCPU, 8 GiB nodes;
*   `plugin-duckdb` 0.1.2 with DuckDB 1.5.6;
*   KEDA 2.21.1;
*   a CloudNativePG 17.6 catalog;
*   SeaweedFS 4.47 for S3-compatible object storage;
*   one DuckLake table with 10,000,000 rows;
*   one read-only endpoint with 1 CPU and 2 GiB requested per worker, a 2 CPU
    limit, and up to four workers;
*   a 30-second idle timeout for the test, instead of the five-minute
    default, so each sleep and wake cycle was short enough to repeat.

The table contained an ID, account, category, amount, timestamp, and a
32-character payload. The main HTTP query grouped the full table by category
and calculated a count and average. That is a deliberately repeatable query,
not a claim about a production workload.

## Cold query, warm query

With the worker Deployment at zero, I made five HTTP requests for the same
grouped query. Between attempts, I waited for KEDA to return the endpoint to
zero. Then I kept one worker warm and repeated the query twenty times.

![Five cold requests took a median of 13.77 seconds, while twenty warm requests took a median of 250 milliseconds.](cold-warm-latency.svg)

<style>
.duckdb-results{margin:1.75rem 0 2rem;overflow-x:auto;border:1px solid #dce3ee;border-radius:14px;background:#fff;box-shadow:0 8px 24px rgba(22,22,65,.06)}
.duckdb-results table{width:100%;min-width:560px;margin:0;border-collapse:collapse;font-size:.95rem}
.duckdb-results caption{padding:.9rem 1.1rem;text-align:left;color:#65758b;font-size:.8rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;background:#f7f9fc;border-bottom:1px solid #dce3ee}
.duckdb-results th,.duckdb-results td{padding:.9rem 1rem;border-bottom:1px solid #e7ecf2}
.duckdb-results th{background:#f1f5f9;color:#42536a;font-size:.78rem;letter-spacing:.05em;text-align:left;text-transform:uppercase}
.duckdb-results th:not(:first-child),.duckdb-results td:not(:first-child){text-align:right}
.duckdb-results tbody tr:last-child td{border-bottom:0}
.duckdb-results td:first-child{font-weight:650;color:#16324f}
.duckdb-results .duckdb-median{font-weight:750;color:#161641;font-variant-numeric:tabular-nums}
.duckdb-range{color:#65758b;white-space:nowrap;font-variant-numeric:tabular-nums}
.duckdb-cta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:20px;margin:2.25rem 0 0;padding:24px;border:1px solid #dce3ee;border-left:4px solid #7790de;border-radius:14px;background:#f8f9fc}
.duckdb-cta-copy{flex:1 1 280px}
.duckdb-cta h3{margin:0 0 6px;color:#161641;font-size:20px}
.duckdb-cta p{margin:0;color:#526274}
.duckdb-cta-actions{display:flex;flex-wrap:wrap;gap:10px}
.duckdb-cta-actions a{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:9px 16px;border-radius:8px;font-size:14px;font-weight:700;text-decoration:none}
.duckdb-cta-primary{background:#161641;color:#fff!important}
.duckdb-cta-secondary{border:1px solid #bfc9d8;background:#fff;color:#161641!important}
@media(max-width:640px){.duckdb-results{margin-left:-1rem;margin-right:-1rem;border-left:0;border-right:0;border-radius:0}}
</style>

<div class="duckdb-results" role="region" aria-label="HTTP grouped aggregate latency results" tabindex="0">
  <table>
    <caption>Same endpoint, same grouped query</caption>
    <thead>
      <tr>
        <th scope="col">Worker state</th>
        <th scope="col">Runs</th>
        <th scope="col">Median</th>
        <th scope="col">Observed range</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>First query from zero</td>
        <td>5</td>
        <td class="duckdb-median">13.77 s</td>
        <td class="duckdb-range">5.16–15.38 s</td>
      </tr>
      <tr>
        <td>Worker already warm</td>
        <td>20</td>
        <td class="duckdb-median">250 ms</td>
        <td class="duckdb-range">212–392 ms</td>
      </tr>
    </tbody>
  </table>
</div>

The range matters. One cold worker was ready in about three seconds. Other
starts took around twelve to thirteen seconds before the worker became ready.
That is mainly the worker Pod, DuckDB startup, extension loading, target
attachment, and the readiness check. It is not a guaranteed 13-second cold
start on every image cache or node.

Once warm, the result was stable: all twenty aggregate queries completed in
less than 0.4 seconds.

I also ran the same endpoint through stock `psql`, against its PostgreSQL v3
wire listener. Three cold starts of a ten-million-row `count(*)` took 3.9 to
13.2 seconds. Eleven warm runs took 29 to 42 milliseconds. The address and
credentials did not change while the worker slept.

## What a burst does

Cold start is the simple case. I also sent eight CPU-heavy queries together
with:

*   `targetConcurrency: 2`;
*   a maximum of four workers;
*   `maxConcurrent: 4` per worker.

![KEDA scaled desired workers from zero to four while ready capacity followed, and the deployment returned to zero after the test cooldown.](scale-out-timeline.svg)

The first replica was desired in about one second. KEDA raised desired capacity
to four by about nine seconds. One worker was ready near thirteen seconds and
all four were ready near twenty-six seconds. After the last query completed,
the test's 30-second cooldown reduced the Deployment to zero again at about
sixty-six seconds.

That burst exposed an important admission detail. Four queries completed in
18 to 35 seconds. Four received `429 Too Many Requests` around the time the
first worker became ready:

```json
{
  "error": {
    "code": "too_many_requests",
    "message": "query concurrency limit reached"
  }
}
```

The activation gateway buffers a request while *no* worker is ready. Once the
first worker is reachable, it forwards admitted demand to the Service. The
worker still enforces its own concurrency bound, so an instant eight-query
burst can outrun the first ready replica before the other replicas join.

For a client, `429` is a capacity signal, not a failed SQL query. Use a bounded
retry with backoff, or keep one worker warm if the workload must accept that
pattern without a retry. This is also why scale-to-zero is best suited to
bursty and interactive reads, not always-on traffic with a strict first-query
latency SLO.

## What stays on

The endpoint does not become cost-free. Its activation gateway stays ready so
that clients do not have to discover a new address or contact KEDA directly.
During the lab run, the gateway used about *1–4 millicores* and *11–12 MiB*
of memory. Its chart-configured request is 25 millicores and 32 MiB.

The worker reached about 1 CPU during the test query and then disappeared
after cooldown:

![The activation gateway remained present at roughly 1–4 millicores and 11–12 MiB while DuckDB worker CPU dropped after the query and cooldown.](measured-resources.svg)

The catalog, object store, and their backups also remain. Scale-to-zero removes
the unused DuckDB query process; it does not erase the lakehouse or claim that
every dependency has no running cost.

## Turn it on

`scaleToZero` is an optional part of read-only endpoint autoscaling:

```yaml
apiVersion: duckdb.openeverest.io/v1alpha1
kind: DuckDBEndpoint
metadata:
  name: analytics-warehouse
  namespace: analytics
spec:
  target:
    adapter: ducklake
    connectionSecretRef:
      name: analytics-connection
  accessMode: ReadOnly
  autoscaling:
    maxReplicas: 10
    scaleToZero:
      startupTimeout: 2m
      idleTimeout: 5m
      pollingInterval: 1s
      targetConcurrency: 4
  exposure:
    port: 8080
    postgres:
      enabled: true
      port: 5432
  podTemplate:
    resources:
      requests:
        cpu: 1000m
        memory: 2Gi
```

In the DuckDB Explorer—the query workspace added to the OpenEverest UI by
the plugin—the same choice is exposed as **Sleep when idle**. The endpoint
still shows `Sleeping`, `Starting`, `Ready`, or `Unavailable`, and the Run
action remains available while it is sleeping.

KEDA is intentionally optional. If the KEDA ScaledObject API is unavailable,
the controller reports an unavailable activation state and retains worker
capacity instead of silently sending clients to a broken zero-replica
endpoint.

`plugin-duckdb` v0.1.2 can be installed with:

```bash
helm install plugin-duckdb \
  oci://ghcr.io/openeverest/charts/plugin-duckdb \
  --version 0.1.2 \
  --namespace everest-system \
  --set openeverest.enabled=true
```

KEDA must be installed separately. The DuckLake provider and the DuckDB plugin
remain independent releases and lifecycle boundaries.

## What to know

*   **Read-only today.** Scale-to-zero is available for `ReadOnly` endpoints.
    `ReadWrite` endpoints keep one replica behind the plugin's single-writer
    coordination.
*   **First-query latency is real.** The gateway can preserve the request, but
    it cannot make image pulls, Pod scheduling, DuckDB startup, and attachment
    instantaneous.
*   **PostgreSQL wire is a transport.** `psql` and compatible clients can send
    DuckDB SQL to the endpoint. This does not turn DuckDB into a PostgreSQL
    SQL engine.
*   **The worker bound still applies.** A larger KEDA maximum does not remove
    the endpoint's per-replica concurrency limit. Clients should retry
    bounded `429` responses.
*   **Scale the storage policy separately.** The query worker's memory, spill
    storage, catalog connection, and object-store limits still need production
    sizing and monitoring.

The useful promise is modest and concrete: the endpoint stays reachable while
idle DuckDB compute is not running. For occasional analytics, that is often
exactly the primitive needed.

Try it on a test DuckLake instance, then choose an idle timeout from the shape
of your traffic. A dashboard that runs every ten minutes can tolerate a very
different wake-up cost from an interactive notebook. The implementation keeps
that trade-off in the endpoint spec rather than hiding it in a separate
analytics service.

<section class="duckdb-cta" aria-labelledby="duckdb-cta-title">
  <div class="duckdb-cta-copy">
    <h3 id="duckdb-cta-title">Explore the stack</h3>
    <p>OpenEverest, the DuckLake provider, and the DuckDB plugin are developed as independent open source projects.</p>
  </div>
  <div class="duckdb-cta-actions">
    <a class="duckdb-cta-primary" href="https://github.com/openeverest/openeverest">OpenEverest on GitHub</a>
    <a class="duckdb-cta-secondary" href="https://github.com/openeverest/provider-ducklake">DuckLake provider</a>
    <a class="duckdb-cta-secondary" href="https://github.com/openeverest/plugin-duckdb">DuckDB plugin</a>
  </div>
</section>
