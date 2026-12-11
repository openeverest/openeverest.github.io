---
title: "MariaDB provider adds upgrade preflight and backup import for disaster recovery"
date: 2026-12-10T07:04:54
draft: false
topics:
 - mariadb
 - backups
 - openeverest
 - releases
link: https://github.com/openeverest/provider-mariadb/releases/tag/v0.3.2
summary: "The MariaDB provider rounds out day-2 operations: data-plane updates now wait for maintenance approval with an upgrade preflight check, backups can be imported from storage for disaster recovery, and the provider runs under OpenShift restricted-v2."
---

The OpenEverest MariaDB provider adds a maintenance gate for data-plane updates: version upgrades no longer roll out on their own — they hold for explicit maintenance approval and run an upgrade preflight first, so you can review and abort before anything touches your running cluster. Release-to-release upgrades are covered end to end.

Disaster recovery gets a second path in: backups can now be imported from external storage into a fresh Instance, so rebuilding after an infrastructure loss starts from your backup archive rather than from nothing. Alongside that, the backup pipeline honors your data deletion policy, and stale scheduled-backup records are pruned automatically so the history you see is the history that actually exists.

The provider also now runs under OpenShift restricted-v2 and the restricted Pod Security Standard, and its CRDs are kept around on Helm uninstall (no more orphaned state when you remove the chart).

To learn more, see the [provider-mariadb v0.3.2 release notes](https://github.com/openeverest/provider-mariadb/releases/tag/v0.3.2).

<!-- release-key: openeverest/provider-mariadb@v0.3.2 -->
