---
title: "CloudNativePG provider now runs on OpenShift restricted-v2 and restores snapshot branches with their data"
date: 2026-12-04T18:44:18Z
draft: false
topics:
 - postgresql
 - kubernetes
 - releases
link: https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.5
summary: The provider chart no longer pins pod IDs so it runs under OpenShift restricted-v2, and Snapshot branches now restore the source data instead of bootstrapping an empty database.
---

The CloudNativePG provider v0.4.5 fixes two issues operators were hitting.

**OpenShift restricted-v2 support.** The chart no longer pins `runAsUser`,
`runAsGroup`, or `fsGroup`, so OpenShift can assign IDs from the namespace
range, and pods now set a `RuntimeDefault` seccomp profile as the restricted
Pod Security Standard requires. The provider also gained the `update`
permission on Backup finalizers that OpenShift requires for
controller-owned Backup resources. The provider, CloudNativePG, and Barman
plugin pods all come up Ready in a restricted namespace.

**Snapshot branches restore their data again.** A Snapshot branch was accepted
and authorized, but the snapshot reference was never rendered into the
Cluster — CNPG bootstrapped an empty database and the provider then reported
the snapshot reference as immutable, so the branch started with no source
data. The provider now renders the snapshot as a CloudNativePG recovery volume
source. In verification, a Snapshot branch taken from a 6.5 GB,
40-million-row source became Ready in 25 seconds with every row restored.

To learn more, visit the
[release notes](https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.5).

<!-- release-key: openeverest/provider-cloudnative-pg@v0.4.5 -->
