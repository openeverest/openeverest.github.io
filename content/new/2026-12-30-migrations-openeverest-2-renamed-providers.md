---
title: "Migrations plugin follows the renamed Percona providers onto OpenEverest 2"
date: 2026-12-30T22:54:37Z
draft: false
topics:
 - plugins
 - postgresql
 - mongodb
 - releases
link: https://github.com/openeverest/plugin-migrations/releases/tag/v0.2.0
summary: Migrations plugin v0.2.0 adopts the OpenEverest 2 plugin contract, works with the renamed Percona provider names and the new credentials Secret, and uses the OpenEverest 2 theme.
---

The Migrations plugin now runs on the OpenEverest 2 plugin contract (`extensions.openeverest.io/v1`) and is stamped with the OpenEverest release it is built for, which Plugin Hub checks — so the Hub can tell whether an installed plugin matches the OpenEverest it runs on before anything breaks.

Migrations also follow the renamed Percona providers: PostgreSQL migrations accept the provider both as `percona-postgresql` and `provider-percona-postgresql`, and MongoDB migrations work with provider-percona-server-mongodb 0.8.0, which renamed the credentials Secret. The plugin's UI uses the OpenEverest 2 theme.

Two things to know when upgrading:

- Version 0.2.0 is built for OpenEverest 2.0.0-rc.1. It doesn't run on 2.0.0-alpha.2 or earlier.
- The chart values `openeverest.url` and `openeverest.namespace` replace `everestAPIURL`. The defaults work when the plugin runs in OpenEverest's namespace.

To learn more, visit the [release notes](https://github.com/openeverest/plugin-migrations/releases/tag/v0.2.0).

<!-- release-key: openeverest/plugin-migrations@v0.2.0 -->
