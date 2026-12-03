---
title: "User Management plugin now supports the renamed Valkey operator ACL secret"
date: 2026-12-02T14:55:37Z
draft: false
topics:
 - valkey
 - user-management
 - plugins
 - releases
link: https://github.com/openeverest/plugin-user-management/releases/tag/v0.2.9
summary: Managed Valkey users keep reconciling after an upgrade to Valkey operator 0.10, whose renamed ACL secret previously left users stuck in Pending.
---

The User Management plugin now reads the Valkey operator 0.10 ACL secret name
first, falling back to the legacy name only when it is absent — so managed
Valkey users keep working across operator upgrades.

Valkey operator 0.10 renames the ACL secret it manages and removes the old one
once migration completes. With earlier plugin versions, every managed Valkey
user was left in a Pending state after the operator upgrade, with
reconciliation silently broken. The plugin now follows the renamed secret and
returns those users to Ready without manual intervention.

Deploy this release **before** upgrading to Valkey operator 0.10 (shipped with
provider-valkey v0.2.2) — it is a prerequisite for that upgrade. To learn more,
visit the [release notes](https://github.com/openeverest/plugin-user-management/releases/tag/v0.2.9).

<!-- release-key: openeverest/plugin-user-management@v0.2.9 -->
