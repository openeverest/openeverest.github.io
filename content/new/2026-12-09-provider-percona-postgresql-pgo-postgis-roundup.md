---
title: "Percona PostgreSQL provider gains PostGIS images, PGO 3.1.1, and OpenShift restricted-pod support"
date: 2026-12-09T08:47:41Z
draft: false
topics:
 - postgresql
 - openeverest
 - releases
link: https://github.com/openeverest/provider-percona-postgresql/releases/tag/v0.7.3
summary: The Percona PostgreSQL provider v0.7.3 adds PostGIS image support, PGO 3.1.1, OpenShift restricted-v2 compatibility, typed mirrored backups, and stricter cluster wizard validation.
---

The Percona PostgreSQL provider shipped a broad v0.7.3 batch, headlined by PostGIS image support — you can now deploy Percona PostgreSQL clusters with the PostGIS spatial extension available out of the box, and select the image flavor that matches your workload.

Also in this release:

- **PGO 3.1.1 support.** The provider now supports Percona's PostgreSQL Operator 3.1.1, bringing the operator's latest fixes, PostgreSQL versions 18.7 and 19 + improvements to clusters managed through OpenEverest. 
- **OpenShift restricted-v2 and restricted PSS.** The provider now runs on OpenShift's `restricted-v2` pod security profile and the restricted pod security standard — no more policy exceptions for hardened namespaces.
- **Typed mirrored backups.** Mirrored backups now carry an explicit type, making it clearer which backup kind you are restoring from when the same object is mirrored across targets.
- **Stricter cluster wizard validation.** The cluster wizard now requires the engine node count and disk size up front, preventing incomplete cluster definitions that would otherwise surface later as deployment errors.

This release also welcomed a first-time community contributor, @Anurag1428, who implemented the wizard validation improvement.

The v0.7.3 image is published for `linux/amd64` and `linux/arm64` and is installable with Helm from `oci://ghcr.io/openeverest/charts/provider-percona-postgresql`. To learn more, visit the [v0.7.3 release notes](https://github.com/openeverest/provider-percona-postgresql/releases/tag/v0.7.3).

<!-- release-key: openeverest/provider-percona-postgresql@v0.7.3 -->
