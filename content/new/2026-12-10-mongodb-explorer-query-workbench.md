---
title: "MongoDB Explorer introduces a query workbench"
date: 2026-12-10T06:41:43
draft: false
topics:
 - mongodb
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-mongodb-explorer/releases/tag/v0.1.20
summary: The MongoDB Explorer plugin gains a built-in query workbench — write MQL, run it against your cluster, and navigate and export the results without leaving the UI.
---

The OpenEverest MongoDB Explorer plugin introduces a query workbench: a built-in MQL editor where you can author queries, run them against your MongoDB cluster, and work with the results without leaving the plugin.

Query runs get priority treatment in the editor, with a dedicated shortcut, and stale results from a previous run are cleared after validation errors — so a failed edit never leaves you looking at output that belongs to a different query.

Result navigation and export are first-class: page through larger result sets inside the workbench and export what you need for further analysis. The editor itself is sized to its content and matches the host theme, so long queries don't fight the layout.

To learn more, see the [plugin-mongodb-explorer v0.1.20 release notes](https://github.com/openeverest/plugin-mongodb-explorer/releases/tag/v0.1.20).

<!-- release-key: openeverest/plugin-mongodb-explorer@v0.1.20 -->