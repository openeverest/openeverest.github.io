---
title: "Metrics plugin brings a ClickHouse dashboard to OpenEverest 2"
date: 2026-12-30T22:53:14Z
draft: false
topics:
 - monitoring
 - clickhouse
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-metrics/releases/tag/v0.5.0
summary: Metrics plugin v0.5.0 adds a dashboard for ClickHouse (altinity-clickhouse), runs on OpenEverest 2.0.0-rc.1, and accepts both old and renamed Provider names.
---

The Metrics plugin now ships a dashboard for ClickHouse Instances managed through the altinity-clickhouse Provider, so query and cluster metrics sit in the Metrics tab next to the existing dashboards.

Version 0.5.0 is built for OpenEverest 2.0.0-rc.1 and adopts the OpenEverest 2 plugin contract. The dashboards and the Metrics tab accept both the old and the new names of the `cassandra`, `cloudnative-pg`, `kserve`, `percona-postgresql`, and `seaweedfs` Providers, so providers keep their metrics through the rename transition — whether or not they have been renamed yet.

Three things to know when upgrading:

- Version 0.5.0 needs OpenEverest 2.0.0-rc.1 or later. It does not run on 2.0.0-alpha.2.
- Install it into the namespace OpenEverest runs in, or set `openeverest.namespace`. The chart values `openeverest.url` and `openeverest.namespace` replace `everestAPIURL`, which is gone.
- PMM now works through MonitoringDestinations only — `MonitoringConfig` is no longer read.

@recharte made their first contribution to the plugin in this release.

To learn more, visit the [release notes](https://github.com/openeverest/plugin-metrics/releases/tag/v0.5.0).

<!-- release-key: openeverest/plugin-metrics@v0.5.0 -->
