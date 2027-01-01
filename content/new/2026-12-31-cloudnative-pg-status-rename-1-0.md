---
title: "CloudNativePG provider now reports diverged replicas and blocked failover"
date: 2026-12-31T15:15:13Z
draft: false
topics:
 - postgresql
 - extensions
 - releases
link: https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v1.0.0
summary: The PostgreSQL provider is renamed cloudnative-pg, reports replica divergence and blocked failover in instance status, passes S3 regions to Barman backups, and reaches 1.0 for OpenEverest 2.
---

The PostgreSQL provider for OpenEverest released twice today — v0.6.0 for the
OpenEverest 2.0.0 release candidates and v1.0.0, built against the generally
available core — and the pair changes what you need to know about your
clusters' health and how you name things:

- **Sharper instance status.** An Instance now reports diverged replicas and
  blocked failover in its status, so replication trouble surfaces where you
  already look instead of inside the operator's logs.
- **The Provider is now called `cloudnative-pg`.** Update
  `spec.providerRef.name: cloudnative-pg` on your Instances. The rename is
  part of the 2.0 API review; plugins that accept provider names, such as
  Plugin Bench and User Management, have been updated to take both the old
  and new names.
- **Backups reach the right region.** The S3 region is now passed through to
  Barman ObjectStores, and the bundled barman-cloud plugin moves to v0.16.0
  (chart 0.9.0).
- **Deletion is safer.** A Cluster the Instance does not manage is now kept
  when the Instance is deleted, instead of being removed with it.
- **Extensions catalog fixes.** Catalog changes are applied, custom entries
  are allowed for toggles, extension images are refreshed, and pg-similarity
  is available for PostgreSQL 19.
- **Upgrade steps for v0.6.0/1.0.0:** both need OpenEverest 2.0.0-rc.1 or
  later and install fresh — there is no in-place upgrade from 0.5.x. Service
  settings on a component moved to `service.type` and
  `service.loadBalancerSourceRanges`; retention types and recovery targets are
  PascalCase (`type: Time`, `recoveryTarget: Date`); and if you use the
  example TLS-requiring policy, apply it again — the old one only matched
  `v1alpha1` and does nothing on the `v1` APIs.

To learn more, visit the
[1.0.0 release notes](https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v1.0.0).

<!-- release-key: openeverest/provider-cloudnative-pg@v0.6.0 -->
<!-- release-key: openeverest/provider-cloudnative-pg@v1.0.0 -->
