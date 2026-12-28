---
title: "MariaDB provider adds user-supplied bootstrap secrets, log streams, and data retention"
date: 2026-12-26T16:52:00Z
draft: false
topics:
 - mariadb
 - monitoring
 - security
 - releases
link: https://github.com/openeverest/provider-mariadb/releases/tag/v0.4.0
summary: MariaDB provider v0.4.0 adds storageReclaimPolicy with Retain keeping passwords too, user-supplied bootstrap secrets, published log streams with sensitive audit handling, and safer restores.
---

The MariaDB provider v0.4.0, by @spron-in and @recharte, ships three day-2 features plus safer credential handling on deletes and restores. The provider now targets Kubernetes 1.35+.

**Data retention is now explicit.** Every Instance gets `storageReclaimPolicy`: `Delete` (the default) or `Retain`, covering the data and Galera state volumes of every node, changeable on a running Instance. In the UI, a **Data on deletion** select replaces the old deletion-policy select. With `Retain`, the root and application password Secrets are kept too, so an Instance re-created with the same name and namespace starts on the data with the same passwords. **If you are upgrading from v0.3.2:** that release kept data volumes on deletion; after the upgrade they are deleted, unless the Instance sets `storageReclaimPolicy: Retain` (or keeps the legacy `Orphan` policy with the new parameter unset). Re-create with the same topology, the same or a newer version, and no data source; with replication the first node becomes primary again, so make sure it has caught up before deleting.

**Bring your own bootstrap secrets.** A new `userSecretRef` accepts a Secret you supply — a required application `password` and an optional `root-password` — and copies the values into the provider-owned Secrets without modifying your Secret. Live logical restores inherit the source credentials; imported logical restores require the source application and root passwords; physical and PITR restores reset the restored accounts to the target Instance's Secrets. A user-supplied Secret is never treated as provider-owned cleanup material, and survives Instance deletion.

**MariaDB logs are now publishable.** The provider publishes the native `mariadb/server` text stream from the `mariadb` container with multiline record grouping, under the OpenEverest monitoring contract. Audit records share that stream, so `audit` is declared a sensitive log type whenever `server_audit_logging` writes to the container's stdout — the OpenTelemetry extension then requires explicit `acceptSensitiveLogTypes: [audit]` before consuming it.

**Safer deletes and restores.** The Instance PVC deletion policy is enforced end to end: `Cascade` removes only the MariaDB data and config PVCs, `Orphan` preserves them for same-name recovery, and the policy is exposed in every topology form. Restore accounts are reset from the target Instance's Secrets in a one-shot init step before MariaDB starts, so a restored database comes up with consistent credentials.

To learn more, visit the [v0.4.0 release notes](https://github.com/openeverest/provider-mariadb/releases/tag/v0.4.0).

<!-- release-key: openeverest/provider-mariadb@v0.4.0 -->
