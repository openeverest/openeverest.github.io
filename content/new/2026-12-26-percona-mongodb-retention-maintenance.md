---
title: "Percona Server for MongoDB provider introduces opt-in data retention and downtime-aware maintenance"
date: 2026-12-26T17:50:28Z
draft: false
topics:
 - mongodb
 - percona
 - releases
link: https://github.com/openeverest/provider-percona-server-mongodb/releases/tag/v0.7.2
summary: Percona Server for MongoDB provider v0.7.2 adds storageReclaimPolicy across replica sets and config servers, reports real downtime when a rolling restart has no failover target, and hardens PBM restores.
---

The Percona Server for MongoDB provider v0.7.2, by @spron-in and @oksana-grishchenko, rounds out the data-retention contract and makes maintenance severity tell the truth.

**Data retention is opt-in.** `storageReclaimPolicy` — **Data on deletion** in the UI, after the storage class — defaults to `Delete`; set it to `Retain` and the PVCs plus the user and encryption-key Secrets survive deletion, so an Instance with the same name and namespace starts on the old data. It covers all replica sets and config servers, in both topologies, and can be changed on a running Instance. Existing Instances behave as before: unset means volumes are deleted with the Instance. When re-creating: use the same topology and shard count, and the old passwords apply. Hidden members resync rather than come back from volumes; volumes left by scaling down members or shards are not cleaned up; and the Instance disappears before its cluster is fully gone, so wait before re-creating it.

**A single replica restarting is an outage, and now it says so.** Rolling actions — the cluster version bump and the exporter sidecar image — used to always claim a rolling restart ("connections merely blip and reconnect"). The provider now reads the live replica set, config server, and mongos sizes: whenever any of them has no failover target (a single member or pod), the action is reported as downtime instead. Existing HA clusters keep the rolling-restart label.

**Restores are more reliable.** PBM is resynced before restoring an external backup, and a restore is retried when the operator misses a PBM resync. The cluster version 1.24 upgrade waits until the PBM TLS Secret exists instead of racing it. The PITR window starts at the Instance's first backup rather than later. And adopted clusters get PMM explicitly disabled instead of inheriting whatever the previous operator left configured.

To learn more, visit the [v0.7.2 release notes](https://github.com/openeverest/provider-percona-server-mongodb/releases/tag/v0.7.2).

<!-- release-key: openeverest/provider-percona-server-mongodb@v0.7.2 -->
