---
title: "OpenEverest plugins adopt the version 2 contract"
date: 2026-12-31T21:38:26Z
draft: false
topics:
 - plugins
 - extensions
 - releases
link: https://github.com/openeverest/plugin-hub/releases/tag/v0.5.1
summary: Plugin Bench, User Management, the DuckDB browser and the Plugin Hub update for OpenEverest 2 — with delegated authentication, namespace-aware installs, and an installed-list permissions fix in the Hub.
---

OpenEverest 2 changes what a plugin is: it authenticates to the core with a
delegated token, writes an `extensions.openeverest.io/v1` Plugin resource,
and installs into the namespace the core runs in. Today's plugin releases
move onto that contract:

- **Plugin Bench v0.5.0** writes the `v1` Plugin with `spec.state` and
  delegated access permissions and authenticates with the
  `OpenEverest-Delegated-Token` header. Install it into the namespace
  OpenEverest runs in — `openeverest-system` on fresh installs,
  `everest-system` on installs migrated from v1 — and use the chart values
  `openeverest.url` and `openeverest.namespace`, which replace the removed
  `everestAPIURL`. The pgbench and HammerDB drivers and the Benchmark tab
  accept the renamed `cloudnative-pg` and `percona-postgresql` providers.
  The plugin needs OpenEverest 2.0.0-rc.1 or later; it does not run on
  alpha.2.
- **User Management plugin v0.4.0 and v0.5.0** adopt the same contract —
  `v1` APIs, the new names and core discovery — and accept the renamed
  Provider names and the KServe gateway keys. The same
  `openeverest.url`/`openeverest.namespace` values apply, and
  `everestAPIURL` is gone here too.
- **DuckDB plugin v0.3.0** is rebuilt for the 2.0.0 core, with the same
  namespace-aware install guidance.
- **Plugin Hub v0.5.1** fixes three rough edges from the contract move: the
  installed list now works with read-only permissions on providers and
  plugins, installs list only the Helm releases in the namespaces they go
  to, and releases without a contract stamp are refused on a core that has
  a compatibility window — so an unvetted extension can't be installed
  against a pinned core.

Community: @recharte made their first contributions today, to Plugin Bench,
User Management and the DuckDB plugin.

To learn more, visit the
[Plugin Hub 0.5.1 release notes](https://github.com/openeverest/plugin-hub/releases/tag/v0.5.1).

<!-- release-key: openeverest/plugin-bench@v0.5.0 -->
<!-- release-key: openeverest/plugin-duckdb@v0.3.0 -->
<!-- release-key: openeverest/plugin-hub@v0.5.1 -->
<!-- release-key: openeverest/plugin-user-management@v0.4.0 -->
<!-- release-key: openeverest/plugin-user-management@v0.5.0 -->
