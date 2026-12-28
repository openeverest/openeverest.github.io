---
title: "DuckLake provider introduces certified catalog upgrades and Linode Object Storage"
date: 2026-12-22T17:19:30Z
draft: false
topics:
 - ducklake
 - duckdb
 - releases
link: https://github.com/openeverest/provider-ducklake/releases/tag/v0.2.0
summary: "DuckLake provider v0.2.0 now backs its claims: catalogs are certified to migrate from DuckDB 1.4.4 to 1.5.6 with snapshot rollback, and Linode Object Storage is a tested backend."
---

The DuckLake provider can now make defensible claims about how your lakehouse catalog upgrades and where it can run — with the evidence to match.

The provider's storage compatibility suite now covers cross-minor DuckDB catalog migration: upgrading a catalog from DuckDB 1.4.4 to 1.5.6, with backup-based rollback from a pre-migration catalog snapshot. It also carries a repeatable Linode Object Storage certification, making a Linode bucket (backend region `us-ord`) a certified backend for DuckLake storage. Capabilities that were not tested — other regions, scoped credentials, versioning, delete markers, lifecycle rules — are reported as `unknown` instead of being assumed to work, and forward migration is distinguished from direct downgrade.

The chart is also stamped with the OpenEverest release it was built for (`2.0.0-alpha.2`, as the `openeverest.io/contract-version` annotation), and @recharte made their first contribution in this release.

To learn more, visit the [provider-ducklake v0.2.0 release](https://github.com/openeverest/provider-ducklake/releases/tag/v0.2.0).

<!-- release-key: openeverest/provider-ducklake@v0.2.0 -->
