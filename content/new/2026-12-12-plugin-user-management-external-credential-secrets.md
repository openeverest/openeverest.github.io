---
title: "User Management plugin can now source credentials from external secrets"
date: 2026-12-12T14:16:06
draft: false
topics:
 - user-management
 - security
 - releases
link: https://github.com/openeverest/plugin-user-management/releases/tag/v0.3.0
summary: The User Management plugin now reads credentials from external secret references, so connection identities no longer need to live inside the plugin configuration.
---

The OpenEverest User Management plugin can now source the credentials it needs
from external secret references instead of embedding them in plugin
configuration. Point the plugin at your existing Kubernetes secrets and the
same identities are picked up automatically — no more copying passwords or
connection strings into plugin settings.

This release also closes out support for DuckLake and DuckDB query endpoint
identities: endpoints served by those engines now have their query identity
handled by the plugin the other supported engines.

The change is available in the plugin image
`ghcr.io/openeverest/plugin-user-management:0.3.0` for `linux/amd64` and
`linux/arm64`. To learn more, visit the
[release notes](https://github.com/openeverest/plugin-user-management/releases/tag/v0.3.0).

<!-- release-key: openeverest/plugin-user-management@v0.3.0 -->