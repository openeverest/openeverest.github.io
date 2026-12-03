---
title: "New engine options and provisioning guardrails for the CloudNativePG provider"
date: 2026-12-02T18:24:41Z
draft: false
topics:
 - postgresql
 - extensions
 - timescaledb
 - releases
link: https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.4
summary: TimescaleDB OSS 2.32.1 builds, a pg_duckdb toggle, full admission-time validation, and PostgreSQL configuration from the UI.
---

The CloudNativePG provider's v0.4.4 release also broadens what you can run on
PostgreSQL and catches bad configurations before they reach the cluster:

- **Solanica TimescaleDB OSS 2.32.1 builds.** The TimescaleDB OSS catalog
  entry moves from the upstream 2.30.1 image to TimescaleDB 2.32.1 builds,
  with separate entries for PostgreSQL 18.7 and later and for earlier
  PostgreSQL versions.
- **pg_duckdb toggle.** A new `extensions.pgduckdb` setting enables pg_duckdb
  1.2.2, bringing DuckDB-powered analytics — Parquet and CSV queries, columnar
  scans — inside PostgreSQL. It requires PostgreSQL 18.7 or later, and
  `duckdb.postgres_role` defaults to the application owner so non-superusers
  can run DuckDB queries too.
- **Admission-time validation.** The validating webhook now rejects cluster
  names longer than 50 characters, data and WAL volumes that shrink, change
  storage class, or drop WAL storage, resource requests below 100m CPU or
  256Mi memory, and storage below 1Gi — and blocks PostgreSQL major-version
  downgrades and upgrades below version 16. Every problem is reported at once
  at its own field path, so a single dry-run lists them all.
- **PostgreSQL parameters from the UI.** The engine configuration field is
  now a multiline, `postgresql.conf`-style editor (`max_connections = 200`)
  whose values reach the cluster. Parameters CloudNativePG manages itself —
  `port`, `listen_addresses`, `wal_level`, and friends — are rejected at
  admission instead of failing later, as are typos and duplicate keys.

To learn more, visit the
[release notes](https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.4).

<!-- release-key: openeverest/provider-cloudnative-pg@v0.4.4 -->
