---
title: "Altinity ClickHouse restores can now start again after a failed one"
date: 2026-12-27T12:25:27
draft: false
topics:
 - clickhouse
 - backups
 - releases
link: https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.6.3
summary: A failed restore no longer blocks the next one on the same Altinity ClickHouse Instance.
---

A restore that failed no longer blocks the next one: a failed Restore no longer counts as active, so a new restore on the same Altinity ClickHouse Instance starts right away.

Previously, a restore that failed left every later Restore stuck Pending — waiting on the target backup storage path — because the failed one was still treated as running. The data was safe in the backup the whole time, but there was no way to get it back without manual intervention.

In live testing on a two-shard, two-replica cluster, the restore queued behind the failed one started immediately after the update, and every row written before the backup — 2,185 of them — was back on every replica.

To learn more, visit the [release notes](https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.6.3).

<!-- release-key: openeverest/provider-altinity-clickhouse@v0.6.3 -->
