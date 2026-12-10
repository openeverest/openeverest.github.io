---
title: "Altinity ClickHouse provider adds operator-native backups and OpenShift restricted-pod support"
date: 2026-12-09T11:30:27Z
draft: false
topics:
 - clickhouse
 - backups
 - releases
link: https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.4.2
summary: The Altinity ClickHouse provider now runs backups through Altinity operator backup resources and installs cleanly under OpenShift's restricted-v2 pod security standard.
---

The Altinity ClickHouse provider (v0.4.2) now performs backups through the Altinity operator's native backup resources, aligning backup creation, scheduling, and retention with the same declarative objects the operator already manages — so a cluster's backup configuration lives alongside its other Kubernetes resources instead of in a separate path.

The provider also runs on OpenShift's `restricted-v2` pod security profile and the restricted pod security standard (PSS). Clusters on hardened OpenShift namespaces no longer need policy exceptions to install and operate Altinity ClickHouse instances; the provider's workloads comply out of the box.

The v0.4.2 image is published for `linux/amd64` and `linux/arm64`, and is installable with Helm from `oci://ghcr.io/openeverest/charts/provider-altinity-clickhouse`. To learn more, visit the [v0.4.2 release notes](https://github.com/openeverest/provider-altinity-clickhouse/releases/tag/v0.4.2).

<!-- release-key: openeverest/provider-altinity-clickhouse@v0.4.2 -->
