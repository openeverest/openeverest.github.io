---
title: "OpenEverest adds support for Percona Operator for PostgreSQL 3.1.1"
date: 2026-12-03T07:11:30Z
draft: false
topics:
 - postgresql
 - openeverest
 - releases
link: https://github.com/openeverest/openeverest/releases/tag/v1.18.0
summary: OpenEverest 1.18.0 adds support for Percona Operator for PostgreSQL (PGO) 3.1.1, letting you upgrade to newer PostgreSQL versions with numerous CVE fixes.
---

OpenEverest 1.18.0 introduces support for Percona Operator for PostgreSQL (PGO) v3.1.1, giving you a path to newer PostgreSQL versions that include numerous CVE fixes.

Through this operator update, PostgreSQL clusters managed in OpenEverest can be moved onto patch releases containing the latest security fixes, keeping managed data platforms protected without waiting for a full engine upgrade cycle.

Upgrading from OpenEverest 1.17.0 with SSO enabled? 1.18.0 carries the SSO security fixes from 1.17.1, which change identity provider requirements — review the Before upgrading section of the 1.17.1 release notes before you run `everestctl upgrade`.

To learn more, visit the [OpenEverest 1.18.0 release notes](https://github.com/openeverest/openeverest/releases/tag/v1.18.0).

<!-- release-key: openeverest/openeverest@v1.18.0 -->
