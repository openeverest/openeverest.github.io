---
title: "Branching plugin fixes PostgreSQL branching and standby recovery on OpenEverest 2"
date: 2026-12-31T09:48:45Z
draft: false
topics:
 - postgresql
 - branching
 - releases
link: https://github.com/solanicaio/plugin-branching/releases/tag/v0.3.1
summary: Solanica's branching plugin moves to the OpenEverest 2 contract, fixes PostgreSQL branching on CloudNativePG 1.31, and repairs standbys after snapshot promotes.
---

Solanica's branching plugin — instant database branches from snapshots —
released twice today, v0.3.0 and v0.3.1, and both target OpenEverest
2.0.0-rc.1 or later. Together they bring the plugin onto the version 2
contract and fix two data-layer problems:

- **PostgreSQL branching on CloudNativePG 1.31.** The plugin now keeps an
  empty `oe_branching` database in each cluster it branches and connects
  through it, because CloudNativePG 1.31 no longer lets other roles connect
  to `postgres`. Branching works again on current CloudNativePG.
- **Standbys after a snapshot promote.** Promoting a Snapshot branch on
  node-local storage could leave standbys crash-looping in 0.2.1 through
  0.2.3. New promotes no longer do; to recover a standby that is already
  broken, delete its PVC and pod and CloudNativePG rebuilds it from the
  primary.
- **v0.3.1 fixes SQL Server and MariaDB branching**, which used names the
  rc.1 providers no longer use: SQL Server needs provider-mssql 0.6.0,
  MariaDB needs provider-mariadb 0.5.0, and PostgreSQL needs
  provider-cloudnative-pg 0.6.0.
- **The OpenEverest 2 contract.** The plugin adopts the `v1` APIs and the
  new names, accepts the renamed `cloudnative-pg` provider, and installs
  into the namespace OpenEverest runs in — or set `openeverest.namespace`,
  since `everestAPIURL` is gone.

When upgrading, remember Helm never upgrades CRDs: apply them first, then run
the `helm upgrade`.

Community: @recharte made their first contribution to the plugin today.

To learn more, visit the
[0.3.1 release notes](https://github.com/solanicaio/plugin-branching/releases/tag/v0.3.1).

<!-- release-key: solanicaio/plugin-branching@v0.3.0 -->
<!-- release-key: solanicaio/plugin-branching@v0.3.1 -->
