---
title: "Metrics plugin adds Neo4j, ClickHouse, and DuckLake dashboards and flags OTLP-native instances"
date: 2026-12-28T14:44:05Z
draft: false
topics:
 - plugins
 - monitoring
 - releases
link: https://github.com/openeverest/plugin-metrics/releases/tag/v0.4.0
summary: Metrics plugin v0.4.0 adds new dashboards for Neo4j, ClickHouse, PostgreSQL, Valkey shards, and DuckLake, tells you when an instance exports metrics over OTLP, and migrates to the delegated access API.
---

The Metrics plugin v0.4.0 expands dashboard coverage across more engines and
makes it easier to see how each instance exposes its metrics.

What's new:

- **More engines covered.** New dashboards for Neo4j and DuckLake query
  workloads, a ClickHouse dashboard, PostgreSQL visible through Prometheus,
  and per-shard metrics for Valkey clusters.
- **OTLP awareness.** The plugin now indicates when an instance exports its
  metrics natively over OTLP, so you know which path your metrics are taking —
  and which instances still rely on scraping.
- **Delegated access.** Plugin permissions are migrated to the delegated
  access API, aligning with the OpenEverest 2.0.0-alpha.2 permission model.
  This release also welcomed first-time contributor @Harsh-2005d, who landed
  the permissions migration.

To learn more, visit the
[release notes](https://github.com/openeverest/plugin-metrics/releases/tag/v0.4.0).

<!-- release-key: openeverest/plugin-metrics@v0.4.0 -->
