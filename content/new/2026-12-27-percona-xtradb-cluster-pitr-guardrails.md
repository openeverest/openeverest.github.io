---
title: "Percona XtraDB Cluster provider guards point-in-time recovery after in-place restores"
date: 2026-12-27T12:25:40
draft: false
topics:
 - mysql
 - percona
 - backups
 - releases
link: https://github.com/openeverest/provider-percona-xtradb-cluster/releases/tag/v0.6.3
summary: After an in-place restore, the Percona XtraDB Cluster provider marks point-in-time recovery unavailable until a fresh backup — and never reruns a finished restore.
---

The Percona XtraDB Cluster provider's latest release closes two recovery traps around in-place restores:

**Point-in-time recovery is unavailable until a new backup completes.** Every restore starts the cluster with a new Galera UUID, and the recovery job only replays binary logs carrying the backup's UUID — so a recovery to a moment after the restore used to skip the replay and still report Succeeded, silently missing writes; one test run lost 12.5 minutes of them. The backup status now reports `BackupRequired` after a restore, and a recovery from a backup older than the last restore is refused up front. Restoring such a backup without point-in-time recovery still works.

**A finished Restore is never run again.** A restore that was refused before it ran — no usable backup yet — used to start as soon as its source became valid after a provider restart. In a live test, an old refused Restore rolled a working database back, taking about seven minutes of outage and the newer writes with it. Refused, succeeded, and pending restores all keep their result now.

To learn more, visit the [release notes](https://github.com/openeverest/provider-percona-xtradb-cluster/releases/tag/v0.6.3).

<!-- release-key: openeverest/provider-percona-xtradb-cluster@v0.6.3 -->
