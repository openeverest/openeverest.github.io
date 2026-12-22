---
title: "From the Hub to Your First DuckDB Query in 6 Minutes"
date: 2026-12-22T12:00:00+03:00
# Publish only after the PostgreSQL picker and file upload are released in plugin-duckdb.
draft: true
image:
  url: e2e/first-query-success.png
  attribution:
authors:
  - spron-in
tags:
  - duckdb
  - ducklake
  - extension-hub
  - analytics
  - kubernetes
summary: We ran the complete OpenEverest flow from a DuckDB solution plan to a successful SQL query. It took 5 minutes and 59 seconds, without hand-written YAML.
---

Installing analytics on Kubernetes usually looks simple on a diagram and
messy in practice. You need the right provider, a catalog database, object
storage, credentials, compute, and access to all of it. Each piece may already
exist, be owned by another Helm release, or be almost ready.

The hard part is not DuckDB. It is coordinating the pieces without hiding who
owns them.

OpenEverest now has a guided path for that. The **DuckDB Analytics** solution
reviews the extension stack, discovers compatible resources already in the
cluster, creates the DuckLake Instance, and opens a query endpoint when the
lake is ready.

## Start with a plan, not an umbrella chart

The solution does not create one large Helm release. DuckLake, DuckDB,
PostgreSQL, and object storage keep their own release and lifecycle boundaries.

The Hub builds a plan from real state:

![The reviewed DuckDB Analytics solution plan](e2e/solution-plan.png)

- Is a compatible PostgreSQL Instance already running?
- Is an accepted S3 `BackupStorage` available in the same namespace?
- Which providers and plugins are already installed?
- Does another Helm release own the name?
- Which releases need to be installed, upgraded, or retried?

An unanswered prerequisite is a blocker, not a checkbox that turns green.
Installing a provider is also separate from creating the database or storage
resource that the solution needs.

## Choose resources that exist

The plan presents the matching catalog and storage resources instead of
asking for names from memory:

![Ready PostgreSQL and storage prerequisites selected in the solution](e2e/selected-prerequisites.png)

That distinction matters. The Hub can install a provider, but it should not
claim that a provider's presence means a usable database or bucket exists.
The setup stays explicit:

1. The user selects a ready catalog Instance.
2. The user selects an accepted `BackupStorage`.
3. OpenEverest applies the reviewed extension plan.
4. The selected resource identities carry into the DuckDB setup.

## Create the lake without hand-writing YAML

Open the DuckDB Explorer before a lake exists and it shows the setup wizard.
It reuses the same concrete prerequisites and creates one idempotent DuckLake
Instance:

![The DuckLake setup wizard using discovered resources](e2e/ducklake-setup.png)

The provider still owns catalog and object-state correctness. The plugin is
only the glue that collects the two references and calls the OpenEverest API.
It does not provision a PostgreSQL database or invent a storage endpoint.

Once the Instance is Ready, the action menu also gains **Open DuckDB
Explorer**. Core scopes that action to DuckLake provider Instances, so other
databases do not get a misleading DuckDB menu item.

![The DuckDB Explorer action appears on DuckLake, not on PostgreSQL or object-storage Instances](e2e/instance-action-menu.png)

## From Ready lake to ready compute

Opening the workspace creates or reuses one read-only DuckDB endpoint. The UI
waits for the endpoint to become usable before enabling the query.

DuckLake remains the durable boundary: PostgreSQL catalog plus retained
Parquet objects. The DuckDB endpoint remains disposable query compute. The
guided flow connects them; it does not merge them.

## Run a first query

The Explorer provides a sample `SELECT 1` query so the first validation does
not require an import or a custom dataset:

![A successful first query in the DuckDB workspace](e2e/first-query-success.png)

## Query your own data

`SELECT 1` proves the wiring. The next step is the data you already have.

Click **Import data**, pick the PostgreSQL Instance, and pick a table. There is
no connection string to copy and no password to paste:

![Picking a table from an existing PostgreSQL Instance](e2e/import-postgres.png)

We imported two tables from a small shop database: 5,000 customers and 100,000
orders. Each import finished in under 10 seconds. Then we joined them in the
lake:

```sql
SELECT c.country, count(*) AS orders, sum(o.amount) AS revenue
FROM lake.orders o
JOIN lake.customers c ON c.id = o.customer_id
GROUP BY c.country
ORDER BY revenue DESC;
```

| country | orders | revenue |
| --- | --- | --- |
| US | 25000 | 1774864.32 |
| DE | 25000 | 1774853.60 |
| BR | 25000 | 1774842.90 |
| IN | 25000 | 1774832.18 |

![The join running in the DuckDB Explorer](e2e/own-data-query.png)

The query runs on DuckDB against a copy in your object storage, so PostgreSQL
does not do the analytical work. Have a CSV, JSON, or Parquet file instead?
**Upload file** turns it into a table in the same lake.

## The measured run

On a clean OpenEverest environment, the complete path took **5 minutes and 59
seconds** from opening the DuckDB Analytics solution to a successful
`SELECT 1 AS value`, which returned `1`.

That run covered the full path:

* solution plan and prerequisite discovery;
* extension install actions;
* compatible PostgreSQL and S3 resource selection;
* DuckLake creation;
* automatic endpoint creation and readiness;
* endpoint reuse on the next open;
* provider-filtered workspace action;
* successful sample query.

It also checked the negative cases. No matching resource, a not-ready
resource, and a catalog/storage pair in different namespaces all remained
visible blockers rather than producing a misleading install plan.

The PostgreSQL provider's required certificate-management prerequisite was
installed before the measurement. The DuckDB solution then applied its four
extension actions through the Hub and kept those releases independently
owned.

This is a guided path, not hidden infrastructure provisioning. If you do not
already have a PostgreSQL Instance and an accepted S3 storage, the plan tells
you exactly what is missing.

## Try it

Install the OpenEverest Extension Hub, open **DuckDB Analytics**, and review
the plan with the PostgreSQL and object-storage resources you already manage.
The common path now leads from that one plan to a ready DuckDB workspace in
about six minutes.

Keep the primitives if you need them. Use the guided path when you do not want
to assemble the glue by hand.
