---
title: "Percona XtraDB Cluster provider hardens backups and restores for OpenEverest 2"
date: 2026-12-30T22:25:48Z
draft: false
topics:
 - percona
 - xtradb
 - backups
 - releases
link: https://github.com/openeverest/provider-percona-xtradb-cluster/releases/tag/v0.7.0
summary: Percona XtraDB Cluster provider v0.7.0 fixes PITR restore typing, keeps Galera periods in range on single-node clusters, stops the binlog collector when backups are off, and adopts the OpenEverest 2 core API review.
---

The Percona XtraDB Cluster provider fixes the backup and restore behaviors operators actually hit:

- Point-in-time restores now send the PXC operator its own PITR restore type, instead of one it cannot act on.
- Galera periods stay in range on single-node clusters.
- The binlog collector stops when backups are turned off — no collector left running against a cluster that no longer backs up.

Day-2 behavior is calmer: a buffer pool size that does not fit on paper is admitted on a cluster that already runs it, binlog collector and proxy restarts are treated as the transient operator errors they are, and the operator no longer registers a webhook that outlives an uninstall.

Version 0.7.0 ships a default shape with a required storage size and a default preset, adopts core v2.0.0 defaulting, and follows the OpenEverest core API review for 2.0. The users Secret is renamed to `<instance>-credentials` — breaking — and the provider now publishes its name, description, vendor, and icon for Plugin Hub.

To learn more, visit the [release notes](https://github.com/openeverest/provider-percona-xtradb-cluster/releases/tag/v0.7.0).

<!-- release-key: openeverest/provider-percona-xtradb-cluster@v0.7.0 -->
