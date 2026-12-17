---
title: "Migrations plugin now provisions scoped MongoDB users for each migration"
date: 2026-12-16T12:55:10
draft: false
topics:
 - mongodb
 - migrations
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-migrations/releases/tag/v0.1.4
summary: The OpenEverest migrations plugin creates a unique least-privilege MongoDB user per migration instead of running replications under a shared admin credential.
---

The OpenEverest migrations plugin now provisions a unique, scoped MongoDB target user for every Percona ClusterSync-based (PCSM) migration. Each migration user receives only the `restore`, `clusterMonitor`, `clusterManager`, and `readWriteAnyDatabase` roles, and the plugin keeps the operator's `userAdmin` credential in the backend — the PCSM worker's target URI is replaced with the scoped identity, so no long-lived admin credential is exposed to a migration job.

Previously, migrations ran against the provider-published `databaseAdmin` connection, which could not recreate sharding metadata because it lacked `clusterManager` — the alternatives were widening the operator's `clusterAdmin` or exposing `root` through user management, both of which would grow durable privileges. The short-lived, least-role migration identity matches the Percona ClusterSync design without changing either system account.

Cleanup now also pauses active replication before deletion, removes the scoped MongoDB user, retains retryable cleanup state on ambiguous failures, and remains available after the PCSM engine is disabled. The plugin grants the required Secret read permission only when PCSM or SQL Server migration is enabled. To learn more, visit the [release notes](https://github.com/openeverest/plugin-migrations/releases/tag/v0.1.4).

<!-- release-key: openeverest/plugin-migrations@v0.1.4 -->