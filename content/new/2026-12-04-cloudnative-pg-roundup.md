---
title: "CloudNativePG provider introduces a 113-entry managed extension catalog, SQL-only DocumentDB, and OpenShift restricted-v2 support"
date: 2026-12-04T18:44:18Z
draft: false
topics:
 - postgresql
 - extensions
 - kubernetes
 - releases
link: https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.5
summary: The v0.4.5 release rebuilds the extension catalog around signed cnpg-extensions images with 12 new managed extensions, custom image extensions, and SQL-only DocumentDB, adds OpenShift restricted-v2 support, and restores Snapshot branches with their source data.
---

The CloudNativePG provider's v0.4.5 release turns the extension catalog into
a complete managed stack and fixes two issues operators were hitting on
OpenShift and Snapshot branches:

- **A signed, complete managed catalog.** The extension catalog is rebuilt
  around the signed cnpg-extensions image catalog: 113 entries, each verified
  for PostgreSQL version, OS, and SQL package metadata on both amd64 and
  arm64.
- **12 additional managed extensions for PostgreSQL 18.7.** Apache AGE,
  pg_cron, pg_partman, and pg_duckdb moved to signed cnpg-extensions images
  (pg_partman now at SQL version 5.5.1), and the catalog adds HLL, HypoPG,
  pg_uuidv7, ip4r, Roaring bitmap, pgTAP, pg_dirtyread, Q3C, extra window
  functions, and first/last aggregates as managed extensions — all exercised
  in the PostgreSQL 18.7 integration instance before shipping.
- **Refreshed official images.** PostgreSQL 18.7 PostGIS, pgRouting (SQL
  4.0.3), pg_ivm, and wal2json now come from the signed CloudNativePG catalog.
- **Custom image extensions.** A new `parameters.extensions.custom` block lets
  API and GitOps users run extensions the managed catalog doesn't carry —
  either catalog entries from the provider ClusterImageCatalog or direct OCI
  image references with extension paths, environment, and preload libraries.
  The provider reconciles `CREATE EXTENSION` with a chosen SQL name, version,
  and schema. Duplicate names, PostgreSQL versions below 18, post-creation
  preload changes, and removal after SQL installation are rejected.
- **SQL-only DocumentDB.** DocumentDB is now a first-class PostgreSQL 18.7
  toggle in the UI and API: the provider mounts the DocumentDB, pg_cron,
  PostGIS, and RUM images and creates the full dependency chain
  (`documentdb_core`, `documentdb_extended_rum`, and friends) in the right
  order. The MongoDB wire gateway is intentionally out of scope — use the
  dedicated DocumentDB operator for a MongoDB-compatible service.
- **A tidier extensions form.** The UI groups extension toggles into category
  accordions (including a new Development and diagnostics group), so the
  growing catalog stays scannable. Every existing path, default, and
  validation rule is unchanged.
- **OpenShift restricted-v2 support.** The chart no longer pins `runAsUser`,
  `runAsGroup`, or `fsGroup`, so OpenShift can assign IDs from the namespace
  range, and pods now set a `RuntimeDefault` seccomp profile as the restricted
  Pod Security Standard requires. The provider also gained the `update`
  permission on Backup finalizers that OpenShift requires for
  controller-owned Backup resources. The provider, CloudNativePG, and Barman
  plugin pods all come up Ready in a restricted namespace.
- **Snapshot branches restore their data again.** A Snapshot branch was
  accepted and authorized, but the snapshot reference was never rendered into
  the Cluster — CNPG bootstrapped an empty database and the provider then
  reported the snapshot reference as immutable, so the branch started with no
  source data. The provider now renders the snapshot as a CloudNativePG
  recovery volume source. In verification, a Snapshot branch taken from a
  6.5 GB, 40-million-row source became Ready in 25 seconds with every row
  restored.

To learn more, visit the
[release notes](https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.5).

<!-- release-key: openeverest/provider-cloudnative-pg@v0.4.5 -->
