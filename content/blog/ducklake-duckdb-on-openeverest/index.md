---
title: "A Lakehouse You Can Operate from OpenEverest"
date: 2026-12-08T21:30:00+03:00
draft: false
image:
  url: support-profile.png
  attribution:
authors:
  - spron-in
tags:
  - ducklake
  - duckdb
  - lakehouse
  - analytics
  - plugins
  - providers
  - kubernetes
summary: The 0.1.0 DuckLake provider and DuckDB plugin split durable lakehouse state from on-demand compute, then put PostgreSQL imports, SQL, profiling, charts, and snapshot history inside OpenEverest.
---

OpenEverest v2 is built around a simple idea: the platform should provide
primitives, and extensions should own the technology-specific work. The first
0.1.0 releases of
[`provider-ducklake`](https://github.com/openeverest/provider-ducklake) and
[`plugin-duckdb`](https://github.com/openeverest/plugin-duckdb) turn that idea
into a complete analytics path.

Together, they let a team:

1. Create a durable DuckLake lakehouse as an OpenEverest Instance.
2. Start read-only DuckDB compute only when it is needed.
3. Import data from PostgreSQL without handing credentials to the browser.
4. Run bounded SQL, profile the result, and visualize it in OpenEverest.
5. Inspect DuckLake snapshots and table metadata without exposing arbitrary
   maintenance operations.

The result is not a new all-in-one database control plane. It is a lakehouse
assembled from focused Kubernetes-native parts.

> This is a 0.1.0 release in the OpenEverest v2 developer preview. Treat it as
> an early, usable platform foundation, not a production certification for
> every PostgreSQL or S3-compatible deployment.

## One lakehouse, two lifecycles

The important design decision is the boundary between the provider and the
plugin.

| Component | Owns |
| --- | --- |
| `provider-ducklake` | Durable lakehouse state: PostgreSQL catalog, metadata schema, scoped role, S3 prefix, connection contract, inventory, backup/recovery contract, and explicitly safe maintenance |
| `plugin-duckdb` | Ephemeral compute: endpoint reconciliation, DuckDB runtime, query gateway, autoscaling, quotas, jobs, imports/exports, and the OpenEverest UI |

The provider does not create query workers. The plugin does not own the
PostgreSQL catalog, bucket, or Parquet data. They meet through a versioned
connection Secret containing a common, reviewed contract:

```text
OpenEverest Instance
  └── provider-ducklake
      ├── PostgreSQL catalog
      ├── DuckLake metadata schema
      ├── S3 data prefix
      └── connection contract
                              │
                              ▼
                         plugin-duckdb
                          ├── read-only endpoints
                          ├── one writer endpoint
                          ├── bounded query gateway
                          ├── data-movement jobs
                          └── Explorer UI
```

That separation gives each part a different lifecycle. The lakehouse remains
valid with no active compute. Query endpoints can be restarted, rotated,
scaled, or replaced without deleting the catalog or the data.

## A real use case: investigate support operations

To make the end-to-end path concrete, I used a small support-operations
dataset. The source was a regular PostgreSQL table with 600 tickets:

- region, plan, category, channel, and priority;
- response and update timestamps;
- response time in minutes;
- satisfaction score;
- resolution state.

The goal was intentionally ordinary: move operational data into a DuckLake
table, let analysts inspect a bounded sample, and answer a few questions
without deploying a separate analytics service.

### 1. Create the DuckLake Instance

The provider turns one OpenEverest `Instance` into the durable lakehouse
dependencies:

```yaml
apiVersion: core.openeverest.io/v1alpha1
kind: Instance
metadata:
  name: support-analytics
  namespace: analytics
spec:
  providerRef:
    name: ducklake
  version: 1.0.0
  topology:
    type: default
  parameters:
    catalog:
      instanceRef: platform-postgres
    storage:
      name: lake-data
    prefix: support-analytics
  components:
    lakehouse:
      version: 1.5.6
```

The provider resolves the referenced catalog and BackupStorage. It creates the
catalog database, role, metadata schema, S3 prefix, and a standard OpenEverest
connection Secret. It also runs an initialization Job that proves DuckDB can
attach to the catalog and reach the object store before publishing the
Instance connection.

The lakehouse appears as a normal OpenEverest resource:

![DuckLake Instance ready in OpenEverest](ducklake-instance-ready.png)

No long-running query Pods are part of the provider. A lakehouse is durable
state, not a requirement to pay for idle compute.

### 2. Grant the analyst DuckDB access

DuckDB access is separate from catalog and storage credentials. The
`plugin-user-management` plugin creates an endpoint grant for the subject
represented in the OpenEverest JWT:

```yaml
apiVersion: plugin-user-management.plugins.openeverest.io/v1alpha1
kind: InstanceUser
metadata:
  name: support-analyst
  namespace: analytics
spec:
  instanceRef:
    name: support-analytics
  username: analyst
  roles:
    - role: readWrite
```

The DuckDB plugin reads the grant, but never gives the browser the DuckLake
catalog password or S3 keys. Browser requests continue through OpenEverest's
identity and plugin proxy.

That grant makes the Instance visible in the DuckDB Explorer:

![Authorized DuckLake Explorer with a ready read-only endpoint](explorer-ready.png)

### 3. Start read-only compute

From the Explorer, a user can create a read-only DuckDB endpoint for the
lakehouse. The plugin reconciles a Kubernetes `DuckDBEndpoint`, workload,
Service, and endpoint-owned auth Secret.

The endpoint:

- runs the pinned DuckDB 1.5.6 runtime;
- attaches through provider-owned startup SQL;
- uses prepared statements and read-only transactions;
- enforces query timeout, result-row, and result-size limits;
- can autoscale read-only replicas on CPU;
- never exposes the target connection credentials.

The query API is asynchronous, cancellable, and bounded. This also keeps the
external-client path separate from the browser: an ordinary client can use the
versioned HTTP/JSON API without receiving provider credentials.

### 4. Import from PostgreSQL

For the support data, I did not write a `DuckDBJob` manifest by hand. I used
the Explorer's **Import data** drawer:

![PostgreSQL import drawer in the DuckDB Explorer](import-drawer.png)

The connection URI stayed in a Kubernetes Secret. The form only selected:

- the Secret and key;
- the source schema and table;
- the `lake.support_tickets` destination;
- full-table or incremental mode.

For the import, the plugin automatically created or reused a
Lease-protected singleton ReadWrite endpoint. A `DuckDBJob` runner submitted
the data-movement operation to that endpoint and kept the source credential
out of the job spec, Pod environment, status, and logs.

The import completed and the Explorer opened `support_tickets` immediately.
The catalog tree, table schema, successful import job, and a 100-row preview
were visible from the same page.

This distinction is useful: analysts work through read-only endpoints, while
write-capable compute exists only where a grant and operation require it.

## Explore the returned data without hidden queries

The result area has three views: **Data**, **Column Explorer**, and
**Visualize**.

The source import contained 600 tickets. The first preview was bounded to 100
rows, clearly labeled as a sample, with an eleven-column profile:

![Imported support_tickets table and Column Explorer](support-profile.png)

The profile calculated:

- sample row and column counts;
- populated-cell percentage;
- per-column completeness and distinct counts;
- ranges;
- numeric histograms or frequent values.

All of that work happened over the rows already returned to the browser.
Selecting a category can filter the local sample and generate a SQL filter for
the editor, but the profile itself does not issue a hidden aggregate query.

The visualization tab follows the same rule. Bar, histogram, line, and
scatter charts use only the bounded result already in the browser. That
behavior is more predictable for quotas, more honest about sampling, and less
surprising from a security perspective.

For example, an analyst can ask the real DuckDB endpoint for a compact
aggregate:

```sql
SELECT
  category,
  count(*) AS tickets,
  round(avg(response_minutes), 1) AS avg_response_minutes,
  round(avg(satisfaction_score), 2) AS avg_satisfaction
FROM lake.main.support_tickets
GROUP BY category
ORDER BY tickets DESC;
```

The result is small enough to search, inspect, chart, and export as CSV or
JSON. CSV cells retain type information through JSON scalar encoding, while
JSON export preserves the decoded values. Large integer and decimal values are
carried losslessly on the wire and converted to JavaScript numbers only when
they fit safely for client-side profiling.

## Inspect DuckLake history explicitly

DuckLake has useful metadata functions for snapshots and table files. The
Explorer exposes two reviewed, read-only entry points:

- **Snapshot history**
- **Table inventory**

Selecting either button submits one fixed backend-reviewed query. It does not
accept arbitrary browser SQL for metadata discovery, and it limits the output.

In the example, the snapshot view showed the schema and table-creation
changes plus the `support_tickets` insertion:

![DuckLake snapshot history in the Explorer](snapshot-history.png)

This is useful for understanding what changed in the lakehouse. It is also
deliberately narrower than destructive snapshot expiry, compaction, table
restore, or object-store rollback. Those operations belong to reviewed
provider operations and storage contracts, not a casual click in the query
UI.

## From a one-time copy to a pipeline

The Explorer is the convenient path, while the Kubernetes API remains the
source of truth. The same job controller supports:

- one-shot and scheduled jobs;
- PostgreSQL full-table and watermark-based incremental imports;
- bounded CSV, JSON, and Parquet imports;
- exact-object Parquet and CSV exports;
- bounded SQL `INSERT` and `COPY` jobs;
- retries with transactional idempotency checkpoints;
- progress, cancellation, quotas, and admission backpressure.

This is not CDC. Deletes and arbitrary replication are outside the contract.
Incremental imports use an explicit watermark and deterministic tie-breaker,
advance the checkpoint transactionally, and can be scheduled with a standard
five-field cron expression.

That combination gives users primitives rather than a fixed pipeline product:

- use the UI for an investigation;
- declare a `DuckDBJob` for repeatable movement;
- call the HTTP API from an application;
- keep every endpoint and job visible to Kubernetes and GitOps.

## Backup and recovery are explicit

A lakehouse has two durable parts:

1. the DuckLake catalog;
2. the Parquet objects referenced by that catalog.

The provider does not pretend that a PostgreSQL catalog backup alone is a
general-purpose object-store backup. Its recovery contract coordinates a
catalog backup or PITR stream with retained DuckLake objects.

Restore is intentionally a new-Instance seed, not an in-place operation.
Compute endpoints are independently managed, so the provider cannot safely
quiesce every possible consumer while replacing the source. The new Instance
reuses the retained object identity and publishes connection details only
after the recovered catalog is attached and checked.

Maintenance follows the same conservative approach. Report mode is metadata
only. Destructive snapshot expiry, compaction, or orphan cleanup requires an
explicit policy, a compatible successful report, a protected recovery floor,
and verified storage capabilities.

## Install the 0.1.0 releases

The two releases use the normal OpenEverest extension package path:

```bash
helm install provider-ducklake \
  oci://ghcr.io/openeverest/charts/provider-ducklake \
  --version 0.1.0 \
  --namespace everest-system

helm install plugin-duckdb \
  oci://ghcr.io/openeverest/charts/plugin-duckdb \
  --version 0.1.0 \
  --namespace everest-system \
  --set openeverest.enabled=true
```

The DuckLake provider expects:

- OpenEverest v2 core;
- a compatible CloudNativePG catalog `Instance` (or an explicitly referenced
  CNPG `Cluster`);
- an S3-compatible OpenEverest `BackupStorage`;
- the access credentials appropriate for the selected storage backend and
  credential class.

The DuckDB plugin can also run without OpenEverest as a standalone Kubernetes
controller. Its OpenEverest mode adds the instance discovery backend, plugin
route, cluster-detail tab, identity forwarding, and Explorer UI.

See the release pages for the install and compatibility details:

- [`provider-ducklake` v0.1.0](https://github.com/openeverest/provider-ducklake/releases/tag/v0.1.0)
- [`plugin-duckdb` v0.1.0](https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.0)

## Where 0.1.0 draws the line

The first release is intentionally bounded:

- Read-only scaling uses explicit CPU-based minimum and maximum replica counts;
  there is no scale-to-zero claim yet.
- ReadWrite compute is a Lease-protected singleton and cannot autoscale.
- Browser result operations are bounded samples, not full-browser data export.
- Only explicitly supported storage capabilities are promised; “unknown” is
  not “supported.”
- Incremental imports are watermark-based, not CDC.
- The release supports a versioned DuckDB/DuckLake contract rather than every
  possible catalog or object-store topology.

Those limits are part of the product shape. OpenEverest does not need to absorb
all lakehouse behavior into one component. It needs to provide the durable
state, compute, identity, and job primitives that can be composed without
blurring ownership.

## What comes next

The first end-to-end path is now there: create a lakehouse, grant access,
provision compute, import operational data, query it, inspect its metadata,
and keep the control plane visible through Kubernetes and OpenEverest.

Next, we want to tighten the release conformance around upgrades, credential
rotation, cancellation, job restart/idempotency, autoscaling, quotas, and
backup/PITR. We also want more storage backends to move from `unknown` to
verified, with repeatable evidence for each capability they claim.

DuckLake and DuckDB are a good match for OpenEverest's modular model. The
provider can remain focused on durable lakehouse semantics. The plugin can
evolve compute, jobs, clients, and the UI independently. Users get a
self-hosted analytics path without first committing to a separate,
always-running platform.

## Try it and tell us what is missing

- Explore the [DuckLake provider](https://github.com/openeverest/provider-ducklake).
- Explore the [DuckDB plugin](https://github.com/openeverest/plugin-duckdb).
- Install [OpenEverest v2](https://openeverest.io/docs/next/quick-install/).
- Join the [CNCF Slack `#openeverest-users` channel](https://cloud-native.slack.com/archives/C09RRGZL2UX).
