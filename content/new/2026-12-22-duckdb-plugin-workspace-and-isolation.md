---
title: "DuckDB plugin now supports one-click workspaces and isolated endpoints"
date: 2026-12-22T20:03:11Z
draft: false
topics:
 - duckdb
 - ducklake
 - security
 - releases
link: https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.6
summary: The DuckDB plugin gains a guided workspace setup, data loading from the Explorer, two reliability fixes, and network-isolated endpoints.
---

The OpenEverest DuckDB plugin can now take you from an empty environment to a running query — without writing a line of YAML — and it keeps every endpoint locked down to the traffic it actually needs.

Activating a DuckDB workspace opens a setup wizard that finds ready PostgreSQL Instances and S3 BackupStorages, creates a named DuckLake Instance (reusing a matching one when it exists), and opens the Explorer with a sample query. A new *Open DuckDB Explorer* cluster action jumps straight there. Access still requires a grant, including read-only; a user without one is pointed to the Instance's *Access* tab in the User Management plugin.

Getting data in no longer means typing connection strings. Users with write access can run DDL and DML straight from the Explorer, resize endpoints, and pause or delete jobs — lines starting with a dot are rejected before they ever reach the DuckDB CLI. You can pick an existing PostgreSQL Instance and select its tables to import, if you hold connection access to it, or upload a CSV, JSON, or Parquet file of up to 100 MiB into a new lakehouse table. A new *Connect* button shows the external client API URL with a ready-to-run query, or states plainly that external access is off.

Two reliability fixes ship alongside. Endpoints no longer restart when the DuckLake provider refreshes connection observations — workers now roll on the published revision instead of the Secret's resource version, so running queries and uploads survive inventory refreshes (existing endpoints restart once on upgrade). And a transaction is committed only after every statement in it succeeded, so a failed import can no longer persist partial results and a failed job can no longer report a false success.

Finally, endpoints are now isolated at the network level. Each endpoint gets a provider-owned egress NetworkPolicy scoped to DNS, same-namespace traffic, and the exact resolved external CIDRs; `INSTALL` and `LOAD` SQL from clients and jobs is rejected; credentials and connection URLs are redacted from DuckDB error messages; and the plugin's published threat model documents the boundary.

To learn more, visit the [plugin-duckdb v0.1.6 release](https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.6).

<!-- release-key: openeverest/plugin-duckdb@v0.1.5 -->
<!-- release-key: openeverest/plugin-duckdb@v0.1.6 -->
