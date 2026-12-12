---
title: "You can now bootstrap CloudNativePG clusters from an existing logical database"
date: 2026-12-11T17:06:21
draft: false
topics:
 - postgresql
 - cloudnativepg
 - openeverest
 - releases
link: https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.6
summary: The CloudNativePG provider can now import a single logical database as the bootstrap source for a new cluster, instead of restoring a whole instance.
---

The CloudNativePG provider now supports logical database import as a bootstrap source. When creating a new PostgreSQL cluster, you can point it at an existing logical database rather than a full physical backup — the provider imports that database's schema and data into the freshly created cluster.

This is useful when you want a managed, production-grade copy of just one database (a migration rehearsal, a staging environment, or an analytics extract) without cloning the entire source instance, its roles, and every other database it happens to contain.

To learn more, visit the [provider-cloudnative-pg v0.4.6 release](https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.6).

<!-- release-key: openeverest/provider-cloudnative-pg@v0.4.6 -->