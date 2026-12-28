---
title: "Percona PostgreSQL provider adds restorable-time tracking and safer WAL archiving"
date: 2026-12-27T12:41:19
draft: false
topics:
 - postgresql
 - percona
 - backups
 - releases
link: https://github.com/openeverest/provider-percona-postgresql/releases/tag/v0.9.0
summary: The Percona PostgreSQL provider moves to operator 3.1.2, brings back point-in-time recovery tracking, and stops PgBouncer from hanging on a dead primary.
---

The Percona PostgreSQL provider's latest release moves the bundled operator to 3.1.2 and brings back point-in-time recovery tracking.

**Operator 3.1.2 keeps WAL safe.** Up to 3.1.1, a failed pgBackRest archive push could exit successfully, so PostgreSQL recycled a write-ahead log segment that no repository held — and point-in-time recovery could not cross that gap. The fixed archive command now treats a failed push as a failure: PostgreSQL keeps the segment and retries the push. The new command arrives with a configuration reload; pods do not restart. After upgrading, monitor `pg_stat_archiver.failed_count`, the `.ready` files in `pg_wal/archive_status`, and data volume usage, and size the data volume so WAL can accumulate while the repository is unavailable. If the repository was unavailable on 3.1.1 or earlier, take a new full backup after the upgrade — WAL lost before the fix cannot be recovered.

**The recovery window is tracked again.** With WAL archiving trustworthy, the provider turns restorable-time tracking back on, so the PITR window reports a real restorable time instead of marking every storage Unavailable.

Operator 3.1.2 also ships pgBouncer 1.26.2 — fixing ten security issues that let an unauthenticated client bypass authentication — and makes PostgreSQL 19 Community images generally available for evaluation.

Two more fixes round out the release: PgBouncer drops connections to a dead primary about 15 seconds after it disappears (live testing cut the longest client pause during a forced primary loss from over nine minutes to 16 seconds, with no confirmed writes lost; a custom proxy configuration still overrides), and a Restore that already finished is never run again — one that was refused before it ran used to start as soon as its source became valid, rolling back newer data.

To learn more, visit the [release notes](https://github.com/openeverest/provider-percona-postgresql/releases/tag/v0.9.0).

<!-- release-key: openeverest/provider-percona-postgresql@v0.9.0 -->
