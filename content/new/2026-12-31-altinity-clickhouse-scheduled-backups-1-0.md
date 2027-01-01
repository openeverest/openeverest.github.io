---
title: "Altinity ClickHouse provider adds scheduled backups and reaches 1.0"
date: 2026-12-31T15:16:45Z
draft: false
topics:
 - clickhouse
 - backups
 - extensions
 - releases
link: https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v1.0.0
summary: The ClickHouse provider gains scheduled backups with restore into another instance, required storage sizing, safer key handling and a 1.0 build for OpenEverest 2.
---

The Altinity ClickHouse provider shipped twice today: v0.7.0 for the
OpenEverest 2.0.0 release candidates, and v1.0.0, built against the generally
available OpenEverest 2.0.0 core. Together they round out backups and
resource sizing for ClickHouse instances:

- **Scheduled backups, and restore into another Instance.** Instances can
  now run scheduled backups and restore into a separate Instance instead of
  overwriting the one they came from.
- **`dataSource` restores the backup.** Setting `dataSource` on an Instance
  now performs the restore — earlier releases silently ignored it.
- **Storage sizes are required.** New Instances must set `storage.size` for
  the engine and, in `replicated` topologies, for Keeper; components without
  resource requests no longer get default requests and limits, so shape your
  instances deliberately. Default presets are named for reuse.
- **A `standalone` Instance can no longer be switched to `replicated`.**
  Create the topology you need up front.
- **Private keys moved off core-owned prefixes**, so provider-managed secrets
  no longer collide with names the OpenEverest core reserves.
- **The provider now publishes its name, description, vendor and icon**, so
  the Plugin Hub entry is complete without manual curation.
- **Altinity ClickHouse operator 0.28.1** is the operator release the
  provider drives.

If you're upgrading, note the requirements: v0.7.0 and v1.0.0 need OpenEverest
2.0.0-rc.1 or later and its `v1` API versions, and there is no in-place
upgrade from an alpha — reinstall OpenEverest and the provider together.
Instances and presets now use the `v1` API versions. 0.7.x and 1.0.0 are
listed in the provider's production compatibility table.

To learn more, visit the
[1.0.0 release notes](https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v1.0.0).

<!-- release-key: openeverest/provider-altinity-clickhouse@v0.7.0 -->
<!-- release-key: openeverest/provider-altinity-clickhouse@v1.0.0 -->
