---
title: "Percona XtraDB Cluster provider brings backup import and ProxySQL resource controls"
date: 2026-12-18T17:42:49Z
draft: false
topics:
 - xtradb
 - mysql
 - backups
 - releases
link: https://github.com/openeverest/provider-percona-xtradb-cluster/releases/tag/v0.6.0
summary: Percona XtraDB Cluster provider v0.6.0 adds backup import, validates backup fields against BackupClass schemas before work starts, guards upgrades behind maintenance mode, sizes the ProxySQL proxy, and runs on OpenShift restricted-v2.
---

The Percona XtraDB Cluster provider v0.6.0 tightens day-2 operations across backups, upgrades, and the proxy tier.

**Backups can be imported.** Existing backups taken outside OpenEverest can now seed a fresh XtraDB Cluster Instance through the new backup import support. Backup-related custom-resource fields are also validated up front: `Backup` and `Restore` parameters are checked against the referenced `BackupClass` schemas before any work starts, schedule parameters are validated at admission time, and duplicate schedule names are rejected instead of colliding silently.

**Upgrades are guarded.** `crVersion` changes are gated behind maintenance mode, so a cluster version bump only lands when the Instance is in a maintenance window — not mid-flight under an operator that would reject it.

**The proxy tier is configurable.** The ProxySQL-based proxy component now supports resource requests and limits and its own ProxySQL storage sizing, so the proxy no longer inherits whatever the node has spare.

The chart also runs under OpenShift's `restricted-v2` SCC and the Kubernetes restricted Pod Security Standard, matching the other Percona providers: no fixed user or group IDs, seccomp `RuntimeDefault`, and the image's own user.

To learn more, visit the [provider-percona-xtradb-cluster v0.6.0 release notes](https://github.com/openeverest/provider-percona-xtradb-cluster/releases/tag/v0.6.0).

<!-- release-key: openeverest/provider-percona-xtradb-cluster@v0.6.0 -->