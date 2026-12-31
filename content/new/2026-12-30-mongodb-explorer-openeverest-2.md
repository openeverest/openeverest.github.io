---
title: "MongoDB Explorer is now built for OpenEverest 2.0.0-rc.1"
date: 2026-12-30T22:26:03Z
draft: false
topics:
 - mongodb
 - plugins
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-mongodb-explorer/releases/tag/v0.2.0
summary: MongoDB Explorer v0.2.0 requires OpenEverest 2.0.0-rc.1, replaces everestAPIURL with openeverest.url and openeverest.namespace, and stamps its chart with the OpenEverest release it targets.
---

The MongoDB Explorer plugin is now built for OpenEverest 2.0.0-rc.1. The chart is stamped with the OpenEverest release it targets, so Plugin Hub can tell which OpenEverest the installed plugin works with.

Two things to know when upgrading:

- Version 0.2.0 needs OpenEverest 2.0.0-rc.1 or later. It doesn't run on 2.0.0-alpha.2 — stay on v0.1.21 there.
- The chart values `openeverest.url` and `openeverest.namespace` replace `everestAPIURL`, which is gone. Install into the namespace OpenEverest runs in — `openeverest-system` on fresh installs, `everest-system` on installs migrated from v1 — or set `openeverest.namespace`.

To learn more, visit the [release notes](https://github.com/openeverest/plugin-mongodb-explorer/releases/tag/v0.2.0).

<!-- release-key: openeverest/plugin-mongodb-explorer@v0.2.0 -->
