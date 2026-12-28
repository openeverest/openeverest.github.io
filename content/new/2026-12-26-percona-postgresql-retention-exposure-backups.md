---
title: "Percona PostgreSQL provider delivers data retention, exposure controls, and safer backups"
date: 2026-12-26T17:51:08Z
draft: false
topics:
 - postgresql
 - percona
 - backups
 - releases
link: https://github.com/openeverest/provider-percona-postgresql/releases/tag/v0.8.1
summary: Percona PostgreSQL provider v0.8.1 adds storageReclaimPolicy and Service annotations/source ranges, disables restorable-time tracking that could silently lose WAL, and hardens pgBackRest restore handling.
---

The Percona PostgreSQL provider v0.8.1, by @spron-in and @oksana-grishchenko, ships two features and a batch of backup-reliability fixes.

**Keep your data on deletion.** The new `storageReclaimPolicy` engine parameter — **Data on deletion** in the UI, next to the new storage-class field — defaults to `Delete` (today's behavior). Set it to `Retain` and an Instance's data volumes and database user Secrets survive deletion, so an Instance with the same name and namespace starts on them with the same passwords. It can be changed on a running Instance. Re-creation needs the same major version and storage class, no smaller storage, and at least as many replicas; volumes left by an earlier scale-down are reused and should be removed first. Operator TLS certificates and the CA are regenerated — they are not needed to read the data. Existing Instances see no change.

**Expose Instances with Service annotations and source ranges.** Exposure settings for the engine and proxy components now accept Service annotations and load balancer source ranges in the UI. Source ranges take effect for LoadBalancer services; for ClusterIP and NodePort they stay in the Instance without reaching the upstream cluster resource, and the helper text says so.

**Backups you can trust.**

- `trackLatestRestorableTime` is disabled to avoid silently losing WAL on a pgBackRest image upgrade — the marker could claim restorability the backup set did not have.
- pgBackRest `stanza-create` failures are surfaced on the PITR status instead of leaving restores silently stuck.
- Credential Secrets of a running restore are no longer deleted while the restore is in flight.
- The immutable-change message for backups compares the repository slot instead of the storage name.
- An image-bump approval is not requested while backups are disabled, and catalog image bumps carry an honest maintenance severity.
- Adopting a limits-only cluster keeps its existing resource requests instead of inventing them, and the `postgres` user is rendered with `autoCreateUserSchema: false`.

To learn more, visit the [v0.8.1 release notes](https://github.com/openeverest/provider-percona-postgresql/releases/tag/v0.8.1).

<!-- release-key: openeverest/provider-percona-postgresql@v0.8.1 -->
