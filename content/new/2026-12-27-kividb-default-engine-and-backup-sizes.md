---
title: "KiviDB extension now defaults to engine 1.3.1 and reports backup sizes in plain units"
date: 2026-12-27T11:21:06
draft: false
topics:
 - kividb
 - backups
 - releases
link: https://github.com/kividbio/openeverest-provider-kividb/releases/tag/v0.1.2
summary: The community KiviDB extension now ships KiviDB 1.3.1 as its default engine version and lists backup sizes in human-readable units.
---

The KiviDB extension for OpenEverest now ships KiviDB 1.3.1 as the default engine version, and the Backups list reports each snapshot's size in plain, human-readable units.

New Instances start on KiviDB 1.3.1, and earlier versions — 1.3.0 and 1.2.2 — remain selectable in the version catalog. An existing Instance moves to 1.3.1 by changing its version field; its pods roll replicas first, so the primary switches last.

Backup sizes now print with their unit — `219 B`, `1.5 KiB`, `2.3 GiB` — instead of a raw byte count, so a snapshot's footprint is readable at a glance.

The KiviDB extension is developed and maintained by the KiviDB team. It is a vendor-driven community project shipped as-is through the Extension Hub; OpenEverest maintainers have no control over its code, roadmap, or release cadence.

To learn more, visit the [release notes](https://github.com/kividbio/openeverest-provider-kividb/releases/tag/v0.1.2).

<!-- release-key: kividbio/openeverest-provider-kividb@v0.1.2 -->
