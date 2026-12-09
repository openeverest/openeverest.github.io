---
title: "DuckDB plugin for OpenEverest is now available"
date: 2026-12-08T19:00:19Z
draft: false
topics:
  - duckdb
  - ducklake
  - openeverest
  - releases
link: https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.0
summary: A portable DuckDB plugin for OpenEverest — secure endpoints, bounded queries, declarative jobs, quotas, read-endpoint autoscaling and a DuckLake Explorer UI.
---

The first release of the DuckDB plugin for OpenEverest (v0.1.0) is now available from the Extension Hub. It brings a secure, multi-tenant DuckDB layer to any OpenEverest deployment: endpoints are reconciled standalone or through DuckLake connection contracts, queries run with lifecycle and resource bounds, and a secure endpoint control plane enforces per-endpoint authorization grants.

Data movement is declarative. DuckDB job runs execute on a schedule with PostgreSQL and Parquet connectors, and usage is governed by DuckDB quotas enforced per endpoint — so one tenant can't drain the pool. Read endpoints autoscale safely under load, and a single-writer coordinator keeps write endpoints from racing.

The UI gets a **DuckLake Explorer** with a data import and exploration flow, plus bounded conveniences for browsing query results. Observability is built in: DuckDB jobs and query health are exposed as metrics. The plugin runs on OpenShift restricted workloads and is installable with Helm from `oci://ghcr.io/openeverest/charts/plugin-duckdb` (image `ghcr.io/openeverest/plugin-duckdb:0.1.0`, linux/amd64 and linux/arm64). To learn more, read the [release notes](https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.0).

<!-- release-key: openeverest/plugin-duckdb@v0.1.0 -->