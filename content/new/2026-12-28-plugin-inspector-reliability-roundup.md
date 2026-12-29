---
title: "Inspector plugin: reliable pod state, working delegated permissions, and logs that survive restarts"
date: 2026-12-28T12:05:37Z
draft: false
topics:
 - plugins
 - ui
 - kubernetes
 - releases
link: https://github.com/openeverest/plugin-inspector/releases/tag/v0.1.3
summary: Inspector v0.1.3 fixes delegated read permissions, shows the real state of every pod, keeps following logs across restarts, and no longer crashes before an instance has Services.
---

The Inspector plugin ships a batch of reliability fixes that make it
dependable for everyday instance debugging.

The highlights:

- **Delegated read access works again.** The chart now declares read access to
  instances in the format OpenEverest 2.0.0-alpha.2 understands, so users with
  delegated permissions can open instances in the Inspector instead of hitting
  permission errors.
- **Real pod state, all pods found.** The Inspector previously showed stale or
  incomplete pod information; it now reports the actual state of every pod in
  an instance, so you can trust what you see when diagnosing a rollout.
- **Logs that survive restarts.** Log streaming now keeps following a pod
  across restarts, and you can scroll back through history instead of losing
  the buffer — the two things you most need when a pod is crash-looping.
- **No more early crash.** The Inspector no longer crashes when an instance
  has no Services yet, so it stays usable while an instance is still coming
  up.

To learn more, visit the
[release notes](https://github.com/openeverest/plugin-inspector/releases/tag/v0.1.3).

<!-- release-key: openeverest/plugin-inspector@v0.1.3 -->
