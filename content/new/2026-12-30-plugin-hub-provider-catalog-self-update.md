---
title: "Plugin Hub adds a provider catalog and updates itself from the core OCI repository"
date: 2026-12-30T12:41:18Z
draft: false
topics:
 - plugin-hub
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-hub/releases/tag/v0.5.0
summary: Plugin Hub v0.5.0 declares a providerCatalog extension point, matches providers on providerName, pulls the core chart from the core OCI repository to update itself, and follows the OpenEverest 2 core API review.
---

Plugin Hub now declares a providerCatalog extension point and matches installed providers on providerName, so a provider is discovered by the name it carries rather than by repository convention — including providers that still carry their pre-rename `provider-<x>` names, which the Hub continues to recognize during the transition.

The Hub also updates itself differently: it now pulls the OpenEverest core chart from the core OCI repository, so the self-update path draws from the same artifact source as a fresh install.

Version 0.5.0 follows the OpenEverest core API review for 2.0, and now reads the delegated token and the OpenEverest contract names — both breaking changes for setups that relied on the previous contract.

To learn more, visit the [release notes](https://github.com/openeverest/plugin-hub/releases/tag/v0.5.0).

<!-- release-key: openeverest/plugin-hub@v0.5.0 -->
