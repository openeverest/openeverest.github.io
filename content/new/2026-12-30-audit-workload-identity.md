---
title: "Audit plugin now runs on its own workload identity"
date: 2026-12-30T22:42:55Z
draft: false
topics:
 - plugins
 - security
 - openeverest
 - releases
link: https://github.com/solanicaio/plugin-audit/releases/tag/v0.3.0
summary: Audit plugin v0.3.0 authenticates with its own plugin workload identity instead of an OpenEverest user, adopts the OpenEverest 2 plugin contract, and needs a new RBAC policy line for login events.
---

The Audit plugin now uses its own plugin workload identity for authentication. It no longer needs an OpenEverest user or a credentials Secret — one less credential to create, rotate, and audit. The plugin also adopts the OpenEverest 2 plugin contract.

Three things to know when upgrading:

- Version 0.3.0 needs OpenEverest 2.0.0-rc.1 or later.
- `everestAPIURL` is gone. Use `openeverest.url` if OpenEverest is not at its default address, and install the chart in the namespace OpenEverest runs in — or set `openeverest.namespace`.
- With RBAC on, login events need this policy line: `p, plugin:main/plugin-audit, platform-events, read, *`

This release is by @spron-in and @recharte.

To learn more, visit the [release notes](https://github.com/solanicaio/plugin-audit/releases/tag/v0.3.0).

<!-- release-key: solanicaio/plugin-audit@v0.3.0 -->
