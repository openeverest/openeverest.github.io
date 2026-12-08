---
title: "DuckDB and DuckLake Come to OpenEverest"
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
summary: OpenEverest can now run DuckDB and DuckLake. Keep analytical tables in your own cluster and storage, then query them from the UI, with SQL, or from your applications.
---

OpenEverest now supports DuckDB and DuckLake. Two new extensions, a
[DuckLake provider](https://github.com/openeverest/provider-ducklake) and a
[DuckDB plugin](https://github.com/openeverest/plugin-duckdb), let you keep
analytical tables in your own cluster and object storage, and then explore
them from the OpenEverest UI, with SQL, or from your applications.

If you have ever wanted to answer questions about operational data without
standing up a separate analytics platform, this is for you. Version 0.1.0 of
both extensions is available today.

> These are early releases for OpenEverest v2. They are ready to try and build
> on, but we keep the promises small. More on that near the end.

## DuckDB and DuckLake in a minute

[DuckDB](https://duckdb.org/) is a fast SQL engine built for analytics. Think
of it as SQLite for analytical questions: it runs wherever you start it, it
does not need its own database server, and it can read Parquet files, CSV,
JSON, S3 storage, and PostgreSQL tables directly.

[DuckLake](https://ducklake.select/) gives DuckDB durable tables. The data
lives as Parquet files in object storage, and a regular PostgreSQL database
keeps the catalog: which tables exist, which files belong to them, and how
they changed over time. The result is tables with transactions and history,
built from open formats. This combination is often called a lakehouse.

The two are meant to work together. DuckDB does the work, and DuckLake keeps
the tables.

## How it works in OpenEverest

![How OpenEverest, DuckDB, and DuckLake connect](ducklake-flow.svg)

The DuckLake provider looks after the data. When you create a lakehouse in
OpenEverest, it prepares a PostgreSQL catalog, a dedicated location in your S3
storage, and the connection details.

The DuckDB plugin looks after the compute. It starts DuckDB endpoints when you
need them, controls who can use them, and adds an Explorer to the OpenEverest
UI.

Because the two are separate, you can create, replace, or remove compute
without touching your data. The tables stay where they are.

## From a PostgreSQL table to analysis

To see the whole path, I took a PostgreSQL table with 600 support tickets
(region, plan, category, response time, satisfaction score, and so on) and
moved it into a lakehouse.

### 1. Create the lakehouse

A lakehouse is a regular OpenEverest Instance. You point it at an existing
PostgreSQL instance for the catalog and a storage location for the files:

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

A moment later it shows Ready, which means DuckDB has checked that it can
reach both the catalog and the storage. Nothing is querying yet, and no DuckDB
is running.

![DuckLake Instance ready in OpenEverest](ducklake-instance-ready.png)

### 2. Give someone access

Access is handled by the OpenEverest user management plugin. This grants the
user `analyst` read and write access to the lakehouse:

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

The grant is only about using DuckDB through OpenEverest. The user never sees
the PostgreSQL or storage passwords.

### 3. Start DuckDB

In the DuckDB Explorer, you pick the lakehouse and create a read-only
endpoint. That starts a DuckDB worker attached to the lakehouse. From there you
can browse tables, run SQL, and cancel a long query. Read endpoints can be
configured to add replicas automatically when demand grows.

![The DuckDB Explorer attached to a ready endpoint](explorer-ready.png)

### 4. Import data

The **Import data** drawer copies a table from PostgreSQL into the lakehouse.
You point it at a Kubernetes Secret that holds the connection string, so the
password never passes through the browser. OpenEverest creates a separate
write endpoint for the copy and shows its progress.

![PostgreSQL import drawer in the DuckDB Explorer](import-drawer.png)

When the import finishes, the new `support_tickets` table appears in the
Explorer.

### 5. Explore

The Explorer shows a quick profile of the first 100 rows: how complete each
column is, how many distinct values it has, and what ranges it covers. Charts
and filters work on the same sample.

![Imported support_tickets table and Column Explorer](support-profile.png)

The profile only uses the rows already in your browser, so nothing runs behind
your back. For real answers, write SQL and let DuckDB do the heavy lifting:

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

The small result is easy to chart or download as CSV or JSON.

### 6. See what changed

DuckLake keeps a snapshot every time a table changes. A button in the Explorer
shows that history. Our import appears as the table creation and its first
insert.

![DuckLake snapshot history in the Explorer](snapshot-history.png)

## More than a UI

The Explorer is just one way in. Applications can run queries through a client
API. Recurring imports from PostgreSQL, CSV, JSON, or Parquet can be declared as
`DuckDBJob` resources, including scheduled and incremental ones. So you can
start by exploring by hand and automate whatever turns out to be useful.

## Try it

You need OpenEverest v2, a PostgreSQL instance for the catalog (we use
CloudNativePG), S3-compatible storage registered as an OpenEverest
BackupStorage, and the User Management plugin for access grants.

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

The provider does not install PostgreSQL or create a bucket for you. The DuckDB
plugin can also run on its own as a standalone Kubernetes controller, without
OpenEverest.

Release notes: [provider-ducklake v0.1.0](https://github.com/openeverest/provider-ducklake/releases/tag/v0.1.0)
and [plugin-duckdb v0.1.0](https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.0).

## What to expect from 0.1.0

This is an early release, so we kept the promises small:

- Read endpoints can scale with CPU, but they do not scale to zero yet. Writes
  go through a single endpoint at a time.
- Incremental imports pick up rows added after the last run, using a column you
  choose, such as an increasing ID or timestamp. They are not continuous
  replication, so deletes and in-place changes are not copied.
- We have tested SeaweedFS and a pinned MinIO release. Other S3-compatible
  storage may work, but it is not promised yet.
- Backups pair a catalog backup with the retained data files. Restoring creates
  a new lakehouse rather than overwriting an existing one.

## What is next

We want to let the DuckDB plugin run compute in the cloud as well, so heavier
workloads can scale beyond your cluster while OpenEverest keeps managing access
and the durable DuckLake connection. That is a direction, not part of 0.1.0.
We also plan to verify more storage backends and keep tightening upgrade and
recovery testing.

If you try it, we would love to hear what works and what is missing. Find us in
the `#openeverest-users` channel on the
[CNCF Slack](https://cloud-native.slack.com/archives/C09RRGZL2UX), or open an
issue in the [provider](https://github.com/openeverest/provider-ducklake) or
[plugin](https://github.com/openeverest/plugin-duckdb) repository.
