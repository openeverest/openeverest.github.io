---
title: "PostgreSQL 19 is now available through CloudNativePG, with safer upgrades"
date: 2026-12-11T17:06:21
draft: false
topics:
 - postgresql
 - cloudnativepg
 - openeverest
 - releases
link: https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.6
summary: The CloudNativePG provider now rolls out CloudNativePG 1.31 and PostgreSQL 19, with preflight compatibility checks and maintenance gating that keep disruptive operations out of upgrade windows.
---

The CloudNativePG provider for OpenEverest now ships CloudNativePG 1.31, bringing PostgreSQL 19 to every managed PostgreSQL cluster. Upgrading is no longer a leap of faith — the provider now runs a preflight CloudNativePG compatibility check before an upgrade proceeds, so version conflicts are caught before they touch your running clusters.

During maintenance windows, the provider now gates disruptive PostgreSQL changes: operations that would interrupt service can't fire as side effects of routine maintenance, and the CloudNativePG operator itself is rolled out safely rather than in-place, one step at a time.

Together, these three safeguards mean a major-engine upgrade (PostgreSQL 19, CloudNativePG 1.31) can be driven entirely from the OpenEverest UI while the provider handles the ordering, compatibility, and rollback boundaries for you.

To learn more, visit the [provider-cloudnative-pg v0.4.6 release](https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.6).

<!-- release-key: openeverest/provider-cloudnative-pg@v0.4.6 -->