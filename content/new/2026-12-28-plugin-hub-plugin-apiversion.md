---
title: "Plugin Hub adds a plugin.apiVersion chart value for rendering any Plugin API version"
date: 2026-12-28T13:24:14Z
draft: false
topics:
 - plugins
 - configuration
 - releases
link: https://github.com/openeverest/plugin-hub/releases/tag/v0.3.2
summary: A new plugin.apiVersion Helm value lets you control which Plugin API version the Plugin Hub chart renders, while existing installs keep their current defaults.
---

The Plugin Hub chart now exposes a `plugin.apiVersion` value that sets the API
version of the Plugin object it renders, giving operators explicit control
over which Plugin API contract their hub uses.

The value defaults to `extensions.openeverest.io/v1alpha1` — the same version
the chart rendered before — so existing installs are unchanged until you opt
in. As the Plugin API evolves, you can pin or advance the rendered version per
installation instead of waiting for a chart upgrade. To learn more, visit the
[release notes](https://github.com/openeverest/plugin-hub/releases/tag/v0.3.2).

<!-- release-key: openeverest/plugin-hub@v0.3.2 -->
