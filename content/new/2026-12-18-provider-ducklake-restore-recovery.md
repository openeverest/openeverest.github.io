---
title: "DuckLake Instances no longer stall in Pending after a restore"
date: 2026-12-18T08:32:12Z
draft: false
topics:
 - ducklake
 - restore
 - releases
link: https://github.com/openeverest/provider-ducklake/releases/tag/v0.1.2
summary: The DuckLake provider now watches restore progress and reconciles the target Instance as soon as a restore succeeds, instead of leaving it Pending until the next event or a provider restart.
---

Restores into a DuckLake Instance now complete on their own. The DuckLake provider watches `Restore` events and enqueues the target Instance whenever the restore status changes, so the recovered Instance is reconciled immediately after the restore succeeds.

Previously, a restore could finish — recovered catalog `Ready`, restore `Succeeded` — while the target Instance sat in `Pending` until an unrelated event or a provider restart happened to reconcile it. Operators had to notice the stall and poke the Instance themselves.

With this fix, restore-driven recovery reaches `Ready` without manual intervention. To learn more, visit the [provider-ducklake v0.1.2 release notes](https://github.com/openeverest/provider-ducklake/releases/tag/v0.1.2).

<!-- release-key: openeverest/provider-ducklake@v0.1.2 -->