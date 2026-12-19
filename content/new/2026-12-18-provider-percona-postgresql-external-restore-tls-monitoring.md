---
title: "Percona PostgreSQL provider adds external restores and least-privilege monitoring"
date: 2026-12-18T17:42:40Z
draft: false
topics:
 - percona-postgresql
 - tls
 - backups
 - releases
link: https://github.com/openeverest/provider-percona-postgresql/releases/tag/v0.8.0
summary: Percona Server for PostgreSQL provider v0.8.0 restores from external backups, defaults TLS issuance to ClusterIssuer, guards spec changes behind maintenance mode, and replaces the monitoring exporter superuser with a least-privilege role.
---

The Percona Server for PostgreSQL provider v0.8.0 rounds out restore, TLS, and monitoring operations for PostgreSQL Instances.

**Restores can use an external backup.** A `Restore` no longer needs a backup taken through OpenEverest — an external backup can now be the source. The `BackupImport` flow is documented in the provider examples so existing backup fleets can seed fresh Instances.

**TLS configuration works out of the box.** The provider validates `tls.mode` against an enum and generates the reference docs for it. Issuer references now default to `ClusterIssuer` when the kind is left unset: previously the simplest possible configuration — an issuer name with no `kind` — always failed validation, because the Percona operator adopts namespaced `Issuer` objects and deletes them along with the instance. External issuer groups are unaffected and still set the kind explicitly.

**Spec changes are guarded behind maintenance mode.** Instance custom-resource changes that the operator would otherwise reject mid-flight are now gated on maintenance mode, including `crVersion` upgrades, so changes land when the cluster is ready for them. Status handling also reads the user's Secret name from `spec.users`, fixing incorrect status reporting.

**Monitoring credentials are least-privilege.** Native PostgreSQL monitoring connections are declared supported, and the exporter no longer runs as a superuser: the provider reconciles an Instance-owned `everest-monitor` credential with a dedicated role (login, connection limit 30, membership in `pg_monitor` and `pg_read_all_data`, no write capability) via an idempotent Job. The credential is published only after role reconciliation succeeds, its password rotates when the Secret changes, and the role is disabled and revoked once the last metrics or connection requirement is removed. Existing deployments are migrated off the old superuser monitoring account.

The release also generates a full parameter reference for the provider. First-time contributor @Ram04102007 landed the reference generator — welcome aboard.

To learn more, visit the [provider-percona-postgresql v0.8.0 release notes](https://github.com/openeverest/provider-percona-postgresql/releases/tag/v0.8.0).

<!-- release-key: openeverest/provider-percona-postgresql@v0.8.0 -->