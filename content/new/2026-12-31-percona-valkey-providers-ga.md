---
title: "Percona and Valkey providers are now generally available for OpenEverest 2"
date: 2026-12-31T15:08:45Z
draft: false
topics:
 - postgresql
 - mongodb
 - valkey
 - releases
link: https://github.com/openeverest/provider-percona-postgresql/releases/tag/v1.0.0
summary: Percona PostgreSQL, Percona Server for MongoDB, Percona XtraDB Cluster and Valkey providers ship 1.0 builds for OpenEverest 2, and the DuckLake provider moves to the version 2 APIs.
---

Alongside the OpenEverest 2.0.0 core release, the Percona and Valkey providers
line up with generally available 1.0 builds, and the DuckLake provider moves
to the version 2 APIs:

- **Percona PostgreSQL provider 1.0.0**, built against OpenEverest
  2.0.0 — production-ready with the core's GA.
- **Percona Server for MongoDB provider 1.0.0**, built against OpenEverest
  2.0.0.
- **Percona XtraDB Cluster provider 1.0.0**, built against OpenEverest
  2.0.0. Its 0.7.1 companion fix keeps `$` and `?` out of generated
  monitoring passwords, so nothing in an auto-generated password can break a
  monitoring configuration that consumes it.
- **Valkey provider 1.0.1**, built against OpenEverest 2.0.0.
- **DuckLake provider 0.3.0** moves to the OpenEverest 2 `v1` APIs, keeping
  the lakehouse catalog provider current with the 2.0 core.

Each provider carries its own maturity level in the Plugin Hub, along with
what it supports — check it before you use one in production.

To learn more, visit the
[Percona PostgreSQL 1.0.0 release notes](https://github.com/openeverest/provider-percona-postgresql/releases/tag/v1.0.0).

<!-- release-key: openeverest/provider-percona-postgresql@v1.0.0 -->
<!-- release-key: openeverest/provider-percona-server-mongodb@v1.0.0 -->
<!-- release-key: openeverest/provider-percona-xtradb-cluster@v0.7.1 -->
<!-- release-key: openeverest/provider-percona-xtradb-cluster@v1.0.0 -->
<!-- release-key: openeverest/provider-valkey@v1.0.1 -->
<!-- release-key: openeverest/provider-ducklake@v0.3.0 -->
