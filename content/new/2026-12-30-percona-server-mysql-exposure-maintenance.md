---
title: "Percona Server for MySQL provider adds exposure controls and replica-aware maintenance"
date: 2026-12-30T22:30:11Z
draft: false
topics:
 - percona
 - mysql
 - security
 - releases
link: https://github.com/openeverest/provider-percona-server-mysql/releases/tag/v0.5.0
summary: Percona Server for MySQL provider v0.5.0 adds Service annotations and source ranges to exposure settings, classifies restart severity by live replica count, aligns GA defaults, and renames the users Secret to <instance>-credentials.
---

Exposure settings for Percona Server for MySQL now accept Service annotations and load balancer source ranges, so a MySQL Instance can be locked to known networks and annotated for whatever fronts it.

Maintenance is gentler on availability: restart severity is now classified by the live replica count, so a maintenance action's weight reflects how many replicas are actually serving.

Default values are aligned across Go, the UI schema, and the shipped defaults, and core v2.0.0 defaulting changes are adopted. Version 0.5.0 also follows the OpenEverest core API review for 2.0 and names the users Secret `<instance>-credentials` — both breaking changes — and publishes its name, description, vendor, and icon for Plugin Hub. Features in this release are by @oksana-grishchenko and @recharte.

To learn more, visit the [release notes](https://github.com/openeverest/provider-percona-server-mysql/releases/tag/v0.5.0).

<!-- release-key: openeverest/provider-percona-server-mysql@v0.5.0 -->
