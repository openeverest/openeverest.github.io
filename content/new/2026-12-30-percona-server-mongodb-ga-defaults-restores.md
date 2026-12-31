---
title: "Percona Server for MongoDB provider delivers GA-aligned defaults and safer restores"
date: 2026-12-30T22:32:59Z
draft: false
topics:
 - percona
 - mongodb
 - backups
 - releases
link: https://github.com/openeverest/provider-percona-server-mongodb/releases/tag/v0.8.0
summary: Percona Server for MongoDB provider v0.8.0 aligns GA default values across Go, schema, and UI, fixes PITR restore typing, keeps the PMM token from taking over the users Secret, and renames the users Secret to <instance>-credentials.
---

The Percona Server for MongoDB provider aligns its GA default values across Go, the schema, and the UI, and adopts core v2.0.0 defaulting — so what the creation form pre-fills matches what the engine actually applies.

Restores and monitoring are safer:

- Point-in-time restores now send the PSMDB operator its own PITR restore type, instead of one it cannot act on.
- Monitoring writes the PMM token into the users Secret without taking the Secret over, so other credentials in it stay intact.

Version 0.8.0 follows the OpenEverest core API review for 2.0 and names the users Secret `<instance>-credentials` — both breaking changes. The provider also publishes its name, description, vendor, and icon for Plugin Hub. The Migrations plugin release shipping alongside already works with the renamed credentials Secret.

To learn more, visit the [release notes](https://github.com/openeverest/provider-percona-server-mongodb/releases/tag/v0.8.0).

<!-- release-key: openeverest/provider-percona-server-mongodb@v0.8.0 -->
