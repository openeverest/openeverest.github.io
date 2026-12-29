---
title: "VictoriaMetrics monitoring now runs under OpenShift restricted-v2 security contexts"
date: 2026-12-28T14:39:13Z
draft: false
topics:
 - monitoring
 - kubernetes
 - releases
link: https://github.com/openeverest/monitoring-victoriametrics/releases/tag/v0.2.0
summary: The VictoriaMetrics monitoring chart no longer pins runAsUser and runAsGroup, so it deploys cleanly on OpenShift clusters with restricted-v2 pod security.
---

The OpenEverest VictoriaMetrics monitoring component now deploys cleanly on
OpenShift clusters that enforce the restricted-v2 pod security standard.

Previously, the Helm chart fixed the `runAsUser` and `runAsGroup` values for its
workloads. OpenShift's restricted-v2 admission policy rejects pods with
hard-coded IDs outside the namespace's assigned range, which blocked
installation. The chart now leaves those fields to the platform, so the
monitoring stack installs without patching values on OpenShift — and behaves
exactly as before on standard Kubernetes clusters.

The component is also built against OpenEverest 2.0.0-alpha.2 and stamps its
chart with the OpenEverest contract version, keeping it aligned with the
current operator contract. To learn more, visit the
[release notes](https://github.com/openeverest/monitoring-victoriametrics/releases/tag/v0.2.0).

<!-- release-key: openeverest/monitoring-victoriametrics@v0.2.0 -->
