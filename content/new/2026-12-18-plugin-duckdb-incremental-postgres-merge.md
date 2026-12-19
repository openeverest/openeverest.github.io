---
title: "DuckDB plugin adds incremental PostgreSQL merge jobs"
date: 2026-12-18T06:04:10Z
draft: false
topics:
 - duckdb
 - postgresql
 - releases
link: https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.3
summary: Incremental PostgreSQL jobs gain a Merge destination mode that applies inserts and in-place updates to DuckLake without reloading, and queued queries now cancel in milliseconds instead of waiting out a busy engine.
---

The OpenEverest DuckDB plugin now supports a Merge destination mode for incremental PostgreSQL jobs, so production tables that receive both inserts and in-place updates can flow into DuckLake without a full reload or duplicate rows.

A merge job requires an explicit primary key of one to sixteen columns, atomically replaces the matching DuckLake rows, and advances the source watermark only after the replace lands — turning the existing PostgreSQL connector into a resumable analytics offload path rather than an append-only event feed. The merge mode is exposed in the OpenEverest import UI together with its operational limits. Deletes and rows whose watermark moves backward remain unsupported: this is incremental SQL, not change data capture.

The same release also fixes cancellation in the plugin's query runtime. Previously, a cancel or timeout on a request queued behind an active statement stayed stuck in `canceling` until the running query finished; a canceled queued request now reaches its terminal state in about 300 milliseconds and the engine accepts the next query immediately.

To learn more, visit the [plugin-duckdb v0.1.3 release notes](https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.3).

<!-- release-key: openeverest/plugin-duckdb@v0.1.3 -->