---
title: "DuckDB warehouse plugin can now serve PostgreSQL connections"
date: 2026-12-10T06:53:20
draft: false
topics:
 - duckdb
 - postgresql
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.1
summary: The OpenEverest DuckDB warehouse plugin exposes a managed endpoint that speaks the PostgreSQL wire protocol, so existing Postgres clients can query DuckDB warehouses without new drivers.
---

The OpenEverest DuckDB warehouse plugin now speaks the PostgreSQL wire protocol. Any tool that knows how to talk to PostgreSQL — psql, JDBC and ODBC clients, BI dashboards, language drivers — can connect to a DuckDB warehouse endpoint and run queries directly against the warehouse.

The endpoint is a fully managed part of the plugin: connections are served through the same activation lifecycle as the plugin's HTTP interface, and the managed PostgreSQL warehouse endpoint is exposed alongside it so clients get a stable connection target rather than ad-hoc wiring.

This makes DuckDB warehouses a drop-in read target for the Postgres-shaped corner of your stack: no new client libraries, no dual-copy of the data, just point your existing connection string at the warehouse endpoint.

To learn more, see the [plugin-duckdb v0.1.1 release notes](https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.1).

<!-- release-key: openeverest/plugin-duckdb@v0.1.1 -->