---
title: "DuckDB plugin adopts the OpenEverest 2 plugin contract"
date: 2026-12-30T23:15:37Z
draft: false
topics:
 - duckdb
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-duckdb/releases/tag/v0.2.0
summary: The DuckDB plugin now runs on OpenEverest 2.0.0-rc.1, follows the reviewed core API, and accepts the renamed cloudnative-pg Provider.
---

The DuckDB plugin now runs on OpenEverest 2. Version 0.2.0 follows the OpenEverest core API review for 2.0, adopts the OpenEverest 2 plugin contract, and accepts the renamed cloudnative-pg Provider, so DuckDB workspaces keep working with the provider names of the 2.0 generation.

Three things to know when upgrading:

- Version 0.2.0 needs OpenEverest 2.0.0-rc.1 or later. It does not run on 2.0.0-alpha.2 — stay on 0.1.8 there.
- The chart value `openeverest.apiURL` is replaced by `openeverest.url` and `openeverest.namespace`.
- In the OpenEverest UI, access grants and quotas now match users only, not groups. The client API still matches groups.

@recharte made their first contribution to the plugin in this release.

To learn more, visit the [release notes](https://github.com/openeverest/plugin-duckdb/releases/tag/v0.2.0).

<!-- release-key: openeverest/plugin-duckdb@v0.2.0 -->
