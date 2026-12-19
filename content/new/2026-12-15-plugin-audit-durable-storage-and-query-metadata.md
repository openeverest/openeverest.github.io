---
title: "Audit plugin adds durable PostgreSQL storage and richer query visibility"
date: 2026-12-15T15:18:11Z
draft: false
topics:
 - audit
 - postgresql
 - duckdb
 - releases
link: https://github.com/solanicaio/plugin-audit/releases/tag/v0.2.1
summary: The OpenEverest audit plugin can now store its audit trail in PostgreSQL with a retention lifecycle, and surfaces DuckDB query metadata alongside a hardened durable-storage path.
---

The OpenEverest audit plugin gains a durable storage backend: audit events can
now be written to a configurable PostgreSQL instance instead of only the
built-in store, so audit trails live where your retention, access, and backup
policies already apply.

Alongside the new backend, the plugin now manages a full audit schema and
retention lifecycle — records are kept for a configurable window and then
aged out automatically, so the audit trail never grows unbounded. The durable
storage path has also been hardened for production use, with safer handling
of write failures and recovery after transient outages.

On the analysis side, audit views now show DuckDB query metadata — resource
usage, duration, and other per-query context — directly in the audit trail,
so you can see not just who ran what, but what each query cost.

These improvements are available now in the audit plugin. To learn more, visit
the [v0.2.1 release notes](https://github.com/solanicaio/plugin-audit/releases/tag/v0.2.1).

<!-- release-key: solanicaio/plugin-audit@v0.2.1 -->