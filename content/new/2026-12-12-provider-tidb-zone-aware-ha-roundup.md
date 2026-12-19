---
title: "TiDB provider now supports zone-aware high availability with disruption budgets"
date: 2026-12-12T11:16:53
topics:
 - tidb
 - high-availability
 - releases
link: https://github.com/openeverest/provider-tidb/releases/tag/v0.3.2
summary: "The TiDB provider gains zone-aware replica placement, disruption budgets, external SQL endpoints, and secret-based root passwords, plus fixes for backup deletion, OpenShift compatibility, and TLS"
---

The OpenEverest TiDB provider ships a broad production-readiness batch in
v0.3.2, spanning high availability, network exposure, credentials, and
several user-visible fixes.

**High availability.** Replicas are now placed zone-aware, so a TiDB cluster
spreads across availability zones instead of stacking on one node. That
placement is protected by disruption budgets: voluntary disruptions are
held cannot take out more of the cluster
tolerate at once.

**Access and credentials.** The SQL endpoint can now be exposed outside the
cluster, so external clients connect to TiDB without an in-cluster hop. The
root password can be taken from `spec.userSecretRef`, letting you manage the
TiDB root credential the same way as every other secret — referenced, not
inline.

**Fixes.** Backup deletion now follows the current `deletionPolicy`, so
backup data is removed exactly as configured; the provider runs on OpenShift
with the `restricted-v2` and restricted Pod Security Standards profiles; the
UI requires enough TiKV cluster is created, catching the
misconfiguration at request time; and TiDB is restarted when TLS certificate
names change so new certificates are picked up without manual intervention.

The update is available as
`ghcr.io/openeverest/provider-tidb:0.3.2` for `linux/amd64` and
`linux/arm64`. To learn more, visit the
[release notes](https://github.com/openeverest/provider-tidb/releases/tag/v0.3.2).

:/provider-tidb@v0.3.2 -->
