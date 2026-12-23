---
title: "Plugin Hub can now install complete solutions"
date: 2026-12-22T17:19:53Z
draft: false
topics:
 - plugin-hub
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-hub/releases/tag/v0.3.0
summary: Plugin Hub v0.3.0 plans solutions on the backend, verifies their prerequisites, and orchestrates their installs end to end.
---

The Plugin Hub can now install a whole solution in one go, instead of one plugin at a time. A solution is a set of extensions that work together, and the Hub plans it, checks it, and runs it for you.

Planning happens on the backend: the Hub turns a solution into a concrete plan of what to install, rather than leaving the sequencing to you. Before anything runs, the Hub verifies the solution's prerequisites against your environment — including the expected shape and contract versions of required BackupStorages — so an install that cannot succeed fails before it starts, with the reason attached. It then orchestrates the install, bringing the solution's components up in order.

To learn more, visit the [Plugin Hub v0.3.0 release](https://github.com/openeverest/plugin-hub/releases/tag/v0.3.0).

<!-- release-key: openeverest/plugin-hub@v0.3.0 -->
