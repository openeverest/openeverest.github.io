---
title: "Percona XtraDB Cluster provider brings opt-in data retention and replica-aware restart severity"
date: 2026-12-26T17:29:17Z
draft: false
topics:
 - mysql
 - percona
 - releases
link: https://github.com/openeverest/provider-percona-xtradb-cluster/releases/tag/v0.6.2
summary: Percona XtraDB Cluster provider v0.6.2 adds storageReclaimPolicy for PXC and ProxySQL volumes, reports downtime when a restart has no failover target, and fixes a batch of restore and adoption edge cases.
---

The Percona XtraDB Cluster provider v0.6.2, by @spron-in and @oksana-grishchenko, aligns with the data-retention contract and fixes a long list of day-2 edge cases.

**Data retention is opt-in.** `storageReclaimPolicy` — **Data on deletion** in the UI — applies to the PXC and ProxySQL volumes: `Delete` by default, `Retain` to keep them, changeable on a running Instance and applied even while a restore is running. **One behavior change:** ProxySQL volumes used to be left behind on deletion; unless `Retain` is set they are now deleted with the Instance (PXC volumes were already deleted). With `Retain`, the Instance's Secrets are kept too, so a same-name Instance starts on the data with the same passwords — and a data source whose passwords differ from the retained ones is rejected instead of starting with a mismatch.

**Restart severity is honest.** Version bumps and exporter-sidecar rolls used to claim a rolling restart; the provider now reads the live PXC and proxy sizes and reports downtime whenever either has no failover target — a single node restarting is the outage. The version bump also says when it causes downtime on a single-node cluster.

**Restore and adoption fixes.** A restore never stays Pending forever when no base backup exists; a crash-looping PITR collector is reported instead of a stale window; ProxySQL pods are recycled after a restore so user sync is not stale, without blocking the restore on it; the proxy rollout is staggered behind the PXC nodes to avoid a third outage; a buffer pool bigger than the memory limit is rejected; `evs.suspect_timeout` is shortened for single-node clusters, explicit configurations included; and PXC/HAProxy probe settings are refreshed on every Sync so stale probe settings cannot survive adoption.

To learn more, visit the [v0.6.2 release notes](https://github.com/openeverest/provider-percona-xtradb-cluster/releases/tag/v0.6.2).

<!-- release-key: openeverest/provider-percona-xtradb-cluster@v0.6.2 -->
