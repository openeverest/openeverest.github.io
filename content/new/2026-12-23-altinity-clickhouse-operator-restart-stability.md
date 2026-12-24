---
title: "ClickHouse no longer restarts when the Altinity operator restarts"
date: 2026-12-23T19:58:23
draft: false
topics:
 - clickhouse
 - altinity
 - releases
link: https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.5.2
summary: v0.5.2 stops ClickHouse restarting alongside the operator, keeps Instances Ready during re-checks, and orders backup user creation correctly.
---

provider-altinity-clickhouse v0.5.2 stops ClickHouse from restarting whenever the Altinity operator restarts, by @spron-in. Previously, an operator restart — including routine upgrades — could take your ClickHouse clusters down with it; now database availability is decoupled from operator lifecycle. We recommend this release to everyone on 0.5.1 or earlier.

The release also fixes two operational wrinkles:

- **Instances stay Ready while the operator re-checks them** — a status re-check no longer flips the Instance to not-Ready and back, so dashboards and automation stop seeing flapping.
- **The backup user is created before the cluster** — on new clusters, backups can no longer fail to start because the backup user did not exist yet; if you have a cluster in this state, delete its ClickHouse pods one at a time after upgrading.

Upgrade notes: from 0.5.1 nothing restarts and nothing needs approval; from 0.4.2 or 0.5.0 with backups enabled, approve the pending maintenance action after upgrading (until then applications cannot log in to ClickHouse); on OpenShift from 0.5.0 or earlier, pass the four `--set ...=null` flags from the README with Helm 3.17 or later. To learn more, visit the [release notes](https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.5.2).

<!-- release-key: openeverest/provider-altinity-clickhouse@v0.5.2 -->
