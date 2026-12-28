---
title: "Percona Server for MongoDB provider brings clearer PITR status and safer restores"
date: 2026-12-27T12:25:20
draft: false
topics:
 - mongodb
 - percona
 - backups
 - releases
link: https://github.com/openeverest/provider-percona-server-mongodb/releases/tag/v0.7.3
summary: The Percona Server for MongoDB provider reports when point-in-time recovery needs a fresh backup, keeps finished restores from rerunning, and unsticks restored Instances.
---

The Percona Server for MongoDB provider's latest release makes point-in-time recovery status honest after restores and keeps restore results stable:

- **After an in-place restore, PITR reports that it needs a new backup.** PBM stops storing oplog slices after a restore until a new backup completes, but the Instance used to keep showing an available window — nothing said recovery had stopped. The backup status now carries the reason `BackupRequired` with a message asking for a new backup, and once that backup completes, the window resumes from it instead of stretching over a gap where a restore would fail.
- **A finished Restore is never run again.** Every Restore is synced again when the provider restarts; one that was refused before it ran used to start as soon as its source became valid — rolling a live database back over newer writes. It keeps its result now.
- **A restored Instance no longer sticks on a stale auth error.** During a restore the operator briefly cannot log in with the new credentials, and that momentary error used to leave a healthy, fully restored database reporting a credential mismatch forever. The error now only counts while the data hasn't been restored yet — genuinely wrong credentials are still reported.

To learn more, visit the [release notes](https://github.com/openeverest/provider-percona-server-mongodb/releases/tag/v0.7.3).

<!-- release-key: openeverest/provider-percona-server-mongodb@v0.7.3 -->
