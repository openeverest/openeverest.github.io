---
title: "CloudNativePG provider adds 12 managed extensions, custom image extensions, and SQL-only DocumentDB"
date: 2026-12-04T18:44:18Z
draft: false
topics:
 - postgresql
 - extensions
 - ui
 - releases
link: https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.5
summary: The PostgreSQL extension catalog moves to signed images, gains 12 new managed extensions plus custom image extensions for API users, and can now run DocumentDB as a SQL-only PostgreSQL extension.
---

The CloudNativePG provider's extension catalog has been rebuilt around the
signed cnpg-extensions image catalog, and it is now a complete managed stack:
113 catalog entries, each verified for PostgreSQL version, OS, and SQL package
metadata on both amd64 and arm64.

What's new in the catalog:

- **12 additional managed extensions for PostgreSQL 18.7.** Apache AGE,
  pg_cron, pg_partman, and pg_duckdb moved to signed cnpg-extensions images
  (pg_partman now at SQL version 5.5.1), and the catalog adds HLL, HypoPG,
  pg_uuidv7, ip4r, Roaring bitmap, pgTAP, pg_dirtyread, Q3C, extra window
  functions, and first/last aggregates as managed extensions — all exercised
  in the PostgreSQL 18.7 integration instance before shipping.
- **Refreshed official images.** PostgreSQL 18.7 PostGIS, pgRouting (SQL 4.0.3),
  pg_ivm, and wal2json now come from the signed CloudNativePG catalog.
- **Custom image extensions.** A new `parameters.extensions.custom` block lets
  API and GitOps users run extensions the managed catalog doesn't carry —
  either catalog entries from the provider ClusterImageCatalog or direct OCI
  image references with extension paths, environment, and preload libraries.
  The provider can reconcile `CREATE EXTENSION` with a chosen SQL name, version,
  and schema. Duplicate names, PostgreSQL versions below 18, post-creation
  preload changes, and removal after SQL installation are rejected.
- **SQL-only DocumentDB.** DocumentDB is now a first-class PostgreSQL 18.7
  toggle in the UI and API: the provider mounts the DocumentDB, pg_cron,
  PostGIS, and RUM images and creates the full dependency chain
  (`documentdb_core`, `documentdb_extended_rum`, and friends) in the right
  order. The MongoDB wire gateway is intentionally out of scope — use the
  dedicated DocumentDB operator for a MongoDB-compatible service.
- **A tidier extensions form.** The UI groups extension toggles into
  category accordions (including a new Development and diagnostics group),
  so the growing catalog stays scannable. Every existing path, default, and
  validation rule is unchanged.

To learn more, visit the
[release notes](https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.5).

<!-- release-key: openeverest/provider-cloudnative-pg@v0.4.5 -->
