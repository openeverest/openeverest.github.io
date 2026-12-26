---
title: "Altinity ClickHouse provider now exposes Keeper metrics"
date: 2026-12-25T14:06:41
draft: false
topics:
 - clickhouse
 - monitoring
 - releases
link: https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.6.1
summary: v0.6.1 publishes the metrics of ClickHouse Keeper, so you can watch coordination health alongside the server, with a rolling restart that waits for your maintenance approval.
---

The Altinity ClickHouse provider now publishes the metrics of ClickHouse Keeper, the coordination service that backs replicated tables. Until now you could see the ClickHouse server metrics but had no visibility into Keeper, which is where replication quorum and Raft health actually live. With v0.6.1 the provider exposes Keeper alongside the rest of its metrics, so a single Prometheus scrape watches both.

To collect the new metrics with Prometheus, use [monitoring-prometheus 0.2.0](https://github.com/openeverest/monitoring-prometheus/releases/tag/v0.2.0), also released today.

The metrics appear after a rolling restart of Keeper on replicated instances. The provider waits for your maintenance approval before restarting anything, and until you approve it everything keeps working exactly as before; ClickHouse itself does not restart.

Note that 0.6.0 was never released — this version replaces it. If you are upgrading from an older version, the notes of 0.5.3 apply as well.

To learn more, visit the [provider-altinity-clickhouse 0.6.1 release notes](https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.6.1).

<!-- release-key: openeverest/provider-altinity-clickhouse@v0.6.1 -->
