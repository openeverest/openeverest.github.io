---
title: "User Management plugin fixes delegated permissions and the Access tab"
date: 2026-12-22T19:43:21Z
draft: false
topics:
 - user-management
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-user-management/releases/tag/v0.3.1
summary: User Management plugin v0.3.1 fixes the permissions field that caused blanket 403s and restores the Access tab for DuckLake and SeaweedFS Instances.
---

The User Management plugin restores working permission delegation on OpenEverest 2.0.0-alpha.2, and brings the Access tab back for two more providers.

Previously, every call the plugin made returned 403 — for every provider — because the old permissions field no longer exists in the custom resource definition and the plugin still declared its access there. Delegated permissions are now declared through the current `spec.access.delegated` field, so calls succeed again.

The Access tab also never appeared on DuckLake or SeaweedFS Instances, because the plugin's frontend bundle did not list those providers. Both now show up — which means DuckDB access grants can be managed from the UI again.

To learn more, visit the [User Management plugin v0.3.1 release](https://github.com/openeverest/plugin-user-management/releases/tag/v0.3.1).

<!-- release-key: openeverest/plugin-user-management@v0.3.1 -->
