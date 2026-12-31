---
title: "Inspector plugin moves to the OpenEverest 2 plugin contract"
date: 2026-12-30T22:40:04Z
draft: false
topics:
 - plugins
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-inspector/releases/tag/v0.2.0
summary: Inspector plugin v0.2.0 adopts the OpenEverest 2 plugin contract — v1 APIs, the new names, and core discovery — and requires OpenEverest 2.0.0-rc.1.
---

The Inspector plugin now runs on the OpenEverest 2 plugin contract: the v1 APIs, the new provider names, and core discovery. This closes out the plugin's pre-GA contract adoption ahead of the OpenEverest 2 release.

Two things to know when upgrading:

- Version 0.2.0 needs OpenEverest 2.0.0-rc.1. It doesn't run on 2.0.0-alpha.2 — stay on v0.1.3 there.
- The `everestAPIURL` chart value is gone. Use `openeverest.url` and `openeverest.namespace` if the plugin isn't installed in the namespace OpenEverest runs in.

To learn more, visit the [release notes](https://github.com/openeverest/plugin-inspector/releases/tag/v0.2.0).

<!-- release-key: openeverest/plugin-inspector@v0.2.0 -->
