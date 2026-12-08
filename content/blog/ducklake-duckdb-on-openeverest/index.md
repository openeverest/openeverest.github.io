---
title: "DuckLake and DuckDB on OpenEverest: A Practical Self-Hosted Lakehouse"
date: 2026-12-08T21:30:00+03:00
draft: false
image:
  url: openeverest-duckdb-intro.png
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
summary: What DuckDB and DuckLake do, how the first OpenEverest releases connect them, and how a real PostgreSQL-to-lakehouse workflow looks in the UI.
---

Analytics systems often start with a reasonable question: can we query data
without moving it into another large, always-running platform?

That is the question behind the 0.1.0 releases of
[`provider-ducklake`](https://github.com/openeverest/provider-ducklake) and
[`plugin-duckdb`](https://github.com/openeverest/plugin-duckdb). They bring a
DuckLake lakehouse into OpenEverest and add an on-demand DuckDB layer for SQL,
imports, exploration, and application access.

The important word is **on-demand**. The lakehouse stays durable, while the
DuckDB compute endpoints can start, stop, rotate, and scale independently.

> These are early 0.1.0 releases for OpenEverest v2. They are intended for real
> evaluation and development, not as a universal production guarantee for every
> catalog or object-storage backend.

## DuckDB, in plain English

[DuckDB](https://duckdb.org/) is an analytical SQL engine. It is often compared
with PostgreSQL, but the shape of the product is different.

PostgreSQL is commonly run as a database server for applications. DuckDB can
run inside another process. There is no long-lived server that every client
must connect to, and there is no operating system service hidden behind every
query. A Python program, command-line tool, notebook, service, or OpenEverest
worker can start DuckDB, give it SQL, and stop it when the work is done.

DuckDB is especially good at reading columnar data, scanning local or remote
Parquet files, aggregating many rows, and joining data from several sources.
Its SQL can reach PostgreSQL, S3-compatible storage, CSV, JSON, and other
inputs through extensions.

That makes it useful for questions that do not fit an application's normal
request path: support trends, product activity, operational exports, or a
one-off investigation across a table and a batch of files.

DuckDB is the engine. By itself, it does not define how all of the durable
tables and their history should live in object storage. That is where
DuckLake enters.

## DuckLake, also in plain English

[DuckLake](https://ducklake.select/) is a data-lake table format and a set of
DuckDB extensions. A table can remain in standard Parquet files in object
storage while a small database keeps the metadata needed to find and update
it.

In this OpenEverest setup:

- PostgreSQL stores the DuckLake catalog: schemas, tables, snapshots, and file
  references.
- S3-compatible storage stores the Parquet data.
- DuckDB reads and writes the DuckLake tables.

The catalog tells DuckDB which object files belong to a table at a particular
point in time. That gives a collection of files the behavior people expect
from a table: transactions, schema history, snapshots, and concurrent query
semantics.

DuckDB and DuckLake are not competing choices. DuckDB is the SQL and vectorized
execution engine. DuckLake is one way to organize durable tables so multiple
DuckDB workers can use them.

## What OpenEverest adds

Running DuckDB manually is easy. Operating the surrounding pieces is the hard
part: where is the catalog, which S3 prefix belongs to the table, who can
connect, where do temporary credentials live, how is compute exposed, and what
happens when an import is retried?

The OpenEverest provider and plugin answer those questions with a clear
division of responsibility.

`provider-ducklake` owns the durable lakehouse contract. It creates the
PostgreSQL database, role, and metadata schema; chooses a dedicated object
prefix; verifies the attachment; and publishes a versioned connection Secret.
It also owns inventory, backup and recovery coordination, and guarded
maintenance operations.

`plugin-duckdb` owns compute and access. It reconciles DuckDB endpoints,
exposes a bounded query API, manages read-only and ReadWrite workloads, runs
declarative jobs, and contributes the Explorer to OpenEverest. It consumes the
provider's contract without receiving a separate, browser-visible copy of the
catalog and S3 credentials.

The flow looks like this:

![How DuckLake, DuckDB, and OpenEverest connect](ducklake-flow.svg)

The separation matters. A lakehouse can exist with zero active query
containers. A read endpoint can be replaced without touching the Parquet
files. A writer can be created for one import and protected with a Lease while
analysts continue to read from separate compute.

## A real example: support operations data

To exercise the whole path, I started with a PostgreSQL table containing 600
support tickets. It had the kinds of columns an operations team actually
needs: region, plan, category, channel, priority, timestamps, response time,
satisfaction score, and resolution state.

The goal was not to build a data platform from a slide. It was to answer
questions from an operational table through a normal OpenEverest workflow.

### Create the lakehouse

The DuckLake provider appears as a regular OpenEverest provider. A lakehouse
Instance references the PostgreSQL catalog and object storage that the
organization already manages:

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

The provider provisions the durable parts and runs an initialization Job. The
Instance becomes Ready only after DuckDB has attached to the catalog and
verified the data path.

![DuckLake Instance ready in OpenEverest](ducklake-instance-ready.png)

There are no permanent DuckDB query Pods in this step. The provider is
establishing a lakehouse, not quietly starting an analytics service.

### Give a user access

DuckDB access is expressed through the OpenEverest user-management model.
The user gets a role for endpoint access, while catalog and storage credentials
remain in Kubernetes Secrets.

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

That role is enough for the user to see the lakehouse through the plugin. It
does not mean the browser receives the PostgreSQL or S3 password. Requests
continue through the OpenEverest identity and plugin proxy, where the grant is
checked again.

### Start compute only for the work

In the Explorer, the user selects the lakehouse and creates a read-only
endpoint. The plugin reconciles a `DuckDBEndpoint`, a Deployment, a Service,
and an endpoint-owned query token.

The endpoint uses prepared statements and bounded, read-only query execution.
It also exposes an asynchronous API so a long query can be cancelled. Read
replicas can scale on CPU, while the write path remains a single protected
worker.

![The DuckDB Explorer attached to a ready endpoint](explorer-ready.png)

This is the compute layer DuckDB is naturally suited for. It does not need to
be a permanent cluster in order to be useful, and several endpoints can attach
to the same durable DuckLake state.

### Import without moving credentials into the UI

For the support table, I used the Explorer's **Import data** drawer. The form
references a PostgreSQL connection Secret and names the source and
destination. The value of that Secret is never copied into the `DuckDBJob`,
Pod environment, status, or browser request body.

![PostgreSQL import drawer in the DuckDB Explorer](import-drawer.png)

The plugin created a writer endpoint for the job, waited for it to become
ready, submitted the import, and then refreshed the destination table. The
writer is separate from the read endpoint, and the job controller keeps
idempotency state in the target table.

The result was visible immediately as `lake.support_tickets`, together with
the column schema and the successful one-shot job.

### Understand a bounded sample

The Explorer opened a 100-row preview from the 600-row import and selected the
**Column Explorer** view:

![Imported support_tickets table and Column Explorer](support-profile.png)

The profile shows completeness, distinct values, ranges, and distributions.
It is deliberately transparent about what it knows: these values come from
the rows returned by that query, not from a hidden full-table scan.

That same browser result can be searched, sorted, charted, and exported. A
chart, histogram, or profile never issues an additional query behind the
user's back. This keeps browser work, quotas, and expectations aligned.

For a question that should be answered by DuckDB rather than the browser, the
SQL editor stays available:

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

The returned aggregate is small, visualizable, and exportable. Larger data is
still processed by DuckDB at the endpoint, while the browser works on the
bounded result.

### See how the lakehouse changed

DuckLake tracks snapshots in its catalog. The Explorer exposes two explicit,
reviewed read-only entry points: **Snapshot history** and **Table inventory**.
They submit fixed, limited metadata queries rather than exposing an arbitrary
maintenance surface.

The support-table import appeared as a new table and insertion in the snapshot
history:

![DuckLake snapshot history in the Explorer](snapshot-history.png)

This is useful for investigation. It is not presented as backup, restore, or
object rollback. Those are provider operations with different safety and
retention rules.

## The primitives are useful beyond this one UI

The Explorer is the friendly path, not the only path. The DuckDB plugin also
provides a versioned client API and a `DuckDBJob` resource.

Applications can submit prepared queries through the client API. Pipelines
can declare one-shot or scheduled PostgreSQL, CSV, JSON, and Parquet imports,
plus bounded exports. Incremental PostgreSQL imports use an explicit
watermark and deterministic tie-breaker, while retries use transactional
idempotency checkpoints.

This makes the system composable. A team can start with a manually explored
table, turn the proven query into an application call, or declare a recurring
import later without changing the ownership of the catalog and files.

## Install the 0.1.0 releases

The extensions are installed through the same OCI Helm path used by the rest
of the OpenEverest ecosystem:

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

The provider expects an OpenEverest catalog dependency and an
S3-compatible BackupStorage. It does not install CloudNativePG or silently
create a bucket. The plugin can also be installed outside OpenEverest as a
standalone Kubernetes controller, while OpenEverest mode adds discovery,
identity, grants, the backend, and the UI.

- [`provider-ducklake` v0.1.0](https://github.com/openeverest/provider-ducklake/releases/tag/v0.1.0)
- [`plugin-duckdb` v0.1.0](https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.0)

## A clear line around 0.1.0

The first release is meant to be understandable, not unlimited. Read endpoints
use explicit CPU scaling bounds and are not presented as scale-to-zero.
ReadWrite compute is a Lease-protected singleton. Browser operations work on
bounded samples. Incremental PostgreSQL movement is watermark-based rather
than CDC. Storage capabilities remain `verified` or `unknown`; an unknown
backend is never silently treated as certified.

The provider also keeps backup and recovery language precise. A catalog backup
combined with retained Parquet objects is a recovery contract, not a promise
that arbitrary object-store lifecycle rules or deleted versions can be
reconstructed.

Those boundaries are what make the extensions useful as primitives. OpenEverest
does not need to become a lakehouse product with a single, monolithic lifecycle.
It needs to keep the durable state, identity, compute, and jobs visible and
composable.

## Why this is a good fit for OpenEverest

DuckLake gives the lakehouse a clear durable shape: catalog plus Parquet.
DuckDB gives it a lightweight compute engine. OpenEverest gives users the
control plane, identity, lifecycle, and UI that connect the two.

The result is a path from an everyday operational table to an inspectable
analytical table without first deploying an always-on analytics stack. Teams
can start with one investigation, keep the pieces they need, and turn the
same primitives into a repeatable pipeline later.

We also plan to extend the DuckDB plugin beyond Kubernetes-hosted compute.
The same endpoint, query, and job contracts could target cloud or serverless
workers when a workload needs more scale, while OpenEverest continues to
manage identity, desired state, and the durable DuckLake connection. That is a
direction for the plugin, not a capability claimed by the 0.1.0 release.

That is the broader direction for OpenEverest v2: a small core, focused
providers, and plugins that make real workflows visible without taking
ownership of everything behind them.

If you want to try it, start with the
[DuckLake provider](https://github.com/openeverest/provider-ducklake), the
[DuckDB plugin](https://github.com/openeverest/plugin-duckdb), and the
[OpenEverest v2 quickstart](https://openeverest.io/docs/next/quick-install/).
