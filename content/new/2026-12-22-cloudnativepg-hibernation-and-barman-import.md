---
title: "CloudNativePG provider adds Instance hibernation and Barman backup import"
date: 2026-12-22T17:18:30Z
draft: false
topics:
 - postgresql
 - cloudnativepg
 - backups
 - releases
link: https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.5.0
summary: CloudNativePG provider v0.5.0 adds stop/start hibernation for Instances, imports Barman catalog backups from object storage, and stamps the chart with its OpenEverest contract version.
---

The CloudNativePG provider v0.5.0 ships two day-2 operations you have been missing: stopping an Instance without losing it, and importing backups taken outside OpenEverest.

Instances can now be stopped and started through `spec.lifecycle.runPolicy`. Stopping hibernates the CloudNativePG Cluster and scales every PgBouncer pooler to zero, while keeping PVCs and data intact; the Instance reports `Stopping` until neither the engine nor the proxy has any compute left. Starting removes the provider-owned hibernation annotation and brings both components back up. Terminal CloudNativePG failures remain visible while stopped.

Backups are no longer stranded in object storage. The `cnpg-barman-plugin` BackupClass now supports `BackupImport`: the provider discovers completed Barman base backups in a referenced S3 BackupStorage, creates deterministic external Backup resources for them, and restores imported backups without requiring the original cluster's CNPG Backup resources — so cross-cluster recovery can reach a catalog backup sitting in shared storage.

The chart is now also stamped with the OpenEverest release it was built for — `2.0.0-alpha.2`, recorded as the `openeverest.io/contract-version` annotation on the chart, the Provider, and its Instance presets — making contract mismatches visible before an install. @recharte made their first contribution in this release.

To learn more, visit the [provider-cloudnative-pg v0.5.0 release](https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.5.0).

<!-- release-key: openeverest/provider-cloudnative-pg@v0.5.0 -->
