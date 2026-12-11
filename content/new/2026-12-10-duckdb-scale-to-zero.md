---
title: "DuckDB plugin adds scale-to-zero with buffered query replay"
date: 2026-12-10T09:04:40
draft: false
topics:
 - duckdb
 - kubernetes
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.2
summary: The DuckDB warehouse plugin can now scale its warehouse to zero and wake it on demand, with HTTP and PostgreSQL requests buffered during activation and new endpoint controls in the UI.
---

The OpenEverest DuckDB warehouse plugin adds KEDA-driven scale-to-zero: an idle warehouse is scaled down to nothing and woken on demand, so parked warehouses cost no compute while remaining reachable.

Waking a warehouse takes a moment, so activation is no longer a dead zone for clients. The plugin buffers incoming HTTP and PostgreSQL wire-protocol requests during warehouse activation and replays them once the warehouse is back — a dashboard refresh or a queued `psql` session just waits instead of failing.

The new endpoint controls are exposed directly in the UI, so you can inspect and manage scale-to-zero behavior for each warehouse endpoint without reaching for Helm values.

To learn more, see the [plugin-duckdb v0.1.2 release notes](https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.2).

<!-- release-key: openeverest/plugin-duckdb@v0.1.2 -->