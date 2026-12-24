---
title: "Altinity ClickHouse provider introduces a production readiness preset"
date: 2026-12-23T12:29:06
draft: false
topics:
 - clickhouse
 - altinity
 - releases
link: https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.5.1
summary: v0.5.1 adds a production readiness preset with warnings, safer backups, shard replica anti-affinity, and standard Helm 3 installs.
---

The Altinity ClickHouse provider (v0.5.1) adds a production readiness preset with built-in warnings, by @spron-in. Applying the preset configures a ClickHouse Instance for production use and warns when a setting falls short of the documented production contract, instead of leaving gaps for you to discover in an incident.

The same release hardens day-2 behavior around replication and backups:

- **Shard replicas are kept apart** — replicas of a shard are no longer scheduled onto the same node, so a single node failure cannot take down a whole shard.
- **Backups that could miss rows are refused** — instead of silently producing an inconsistent backup, the provider refuses backup configurations that cannot capture a consistent snapshot.
- **The administrative user stays usable with backups enabled** — enabling backups no longer locks out the admin account.
- **Standard Kubernetes installs work with Helm 3** — a Helm install issue on standard Kubernetes clusters is fixed.

To learn more, visit the [release notes](https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.5.1).

<!-- release-key: openeverest/provider-altinity-clickhouse@v0.5.1 -->
