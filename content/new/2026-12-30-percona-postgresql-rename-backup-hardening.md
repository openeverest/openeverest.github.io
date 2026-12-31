---
title: "Percona PostgreSQL provider renames to percona-postgresql and hardens backups and adoption"
date: 2026-12-30T22:33:09Z
draft: false
topics:
 - percona
 - postgresql
 - backups
 - releases
link: https://github.com/openeverest/provider-percona-postgresql/releases/tag/v0.10.0
summary: Percona PostgreSQL provider v0.10.0 renames the Provider to percona-postgresql, follows the OpenEverest 2 core API review, moves an adopted cluster's postgres user to the default Secret, and protects live pgBackRest repositories.
---

The Percona PostgreSQL provider is now named `percona-postgresql`. The rename lands as part of the pre-GA naming alignment for OpenEverest 2, together with the OpenEverest core API review for 2.0 — both breaking changes. Version 0.10.0 also adopts core v2.0.0 defaulting: a default shape, a required storage size, and a default preset.

Backups and adoption are safer:

- A live, archiving pgBackRest repository's path is no longer rewritten in place.
- Storages with PITR enabled are kept.
- An adopted cluster's `postgres` user moves to the default Secret.
- The retired repository slot v1 left behind after adoption is removed, and an Instance stays in the Not Ready state while a repository slot migrates — then completes the migration — so the status tells the truth during the move.

The provider now publishes its name, description, vendor, and icon, so Plugin Hub and the UI can present it properly. This release ships fixes and features by @oksana-grishchenko, @UllasSHR, and @recharte.

To learn more, visit the [release notes](https://github.com/openeverest/provider-percona-postgresql/releases/tag/v0.10.0).

<!-- release-key: openeverest/provider-percona-postgresql@v0.10.0 -->
