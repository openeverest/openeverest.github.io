---
title: "MariaDB provider delivers backup, recovery, and Galera reliability fixes"
date: 2026-12-27T12:21:58
draft: false
topics:
 - mariadb
 - backups
 - galera
 - releases
link: https://github.com/openeverest/provider-mariadb/releases/tag/v0.4.1
summary: The MariaDB provider's latest release hardens scheduled backups, point-in-time recovery, and Galera cluster recovery.
---

The MariaDB provider's latest release is a batch of reliability fixes for backups, point-in-time recovery, and Galera clusters:

- **Scheduled physical backups are recorded even when their Job starts late.** The backup file is named for the scheduled time, and a run that waited its turn used to go unmatched — its Backup stayed unfinished even though the data was already in object storage. Files are now matched by the time in the Job name, and by compression when two share it.
- **The recovery window keeps moving on quiet databases.** With point-in-time recovery on, the primary now rotates its binary log regularly, so a database with few writes still gets a window. Previously the binlog never filled, and recent writes could not be recovered.
- **A recovery the binary logs don't cover now fails loudly.** A restore to a date in a failover gap used to skip the replay and still report Ready with only the base backup in it, silently missing data. It now fails with a clear message instead.
- **Galera clusters recover on their own after all nodes stop at once.** Nodes that crashed together used to re-form from their saved view without a valid state UUID, and the first node needing a state transfer could never rejoin. The trade-off: recovery takes about 5–6 minutes instead of about 80 seconds, but the cluster comes back complete. Existing clusters ask to approve the change first.
- **Galera config volumes use the Instance's storage class.** They always got the cluster default — without a default Galera could not start, and with a retaining default every deleted cluster left a volume per node behind. Existing clusters keep the class they have.
- **Scheduled backups keep their result after their Job is gone.** The CronJob keeps only the last few Jobs, so older backups used to flip from Succeeded back to Pending after a provider restart and could not be restored. They return to Succeeded on their own.
- **Logical restores keep grants on every Galera node.** A dump of the `mysql` schema replicated the grant tables' DDL but not their rows, so after a restore only one node still had grants — everything looked fine until a failover, then applications got command denied. Backups taken before this change still carry the problem; the README covers putting the grants back.

To learn more, visit the [release notes](https://github.com/openeverest/provider-mariadb/releases/tag/v0.4.1).

<!-- release-key: openeverest/provider-mariadb@v0.4.1 -->
