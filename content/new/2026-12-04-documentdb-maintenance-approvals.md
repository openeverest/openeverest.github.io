---
title: "DocumentDB provider introduces maintenance approvals and safe upgrades"
date: 2026-12-04T11:37:46Z
draft: false
topics:
 - documentdb
 - postgresql
 - releases
link: https://github.com/openeverest/provider-documentdb/releases/tag/v0.1.1
summary: DocumentDB instances now hold pod-restarting changes and version upgrades until you approve them, upgrades run a preflight first, and the provider can share a CloudNativePG installation and run on OpenShift.
---

The DocumentDB provider's v0.1.1 release is built around a simple idea:
nothing that restarts your database pods happens until you say so.

- **Maintenance approvals.** Changes that would roll the pods — CPU/memory
  resources, scheduling policy, monitoring sidecar toggles, the PostgreSQL
  image, and DocumentDB version upgrades — are now held as pending
  maintenance actions. The instance keeps running its current configuration
  until you approve the change (or set `autoApproveUpTo: RollingRestart`).
  DocumentDB version upgrades get special care because the extension schema
  migration they trigger cannot be undone; the pending action says so.
- **Safe upgrades.** A pre-upgrade hook now runs the new provider's preflight
  against your live Instances and applies the operator CRDs before anything
  else — a blocking issue fails the job with `backoffLimit: 0` and aborts the
  upgrade before it touches the cluster. Running instances also stay on their
  PostgreSQL image across operator upgrades, so a CloudNativePG bump no longer
  rolls every database unasked; the image is pinned per instance and changing
  it goes through the same maintenance approval.
- **Coexistence with the CloudNativePG provider.** The DocumentDB operator can
  now run on a CloudNativePG installation you already manage with
  OpenEverest's PostgreSQL provider. If a shared CloudNativePG is detected at
  install time, the install fails fast with the exact flags to use. OpenEverest
  pod labels reach the pods through CNPG's `inheritedMetadata` instead of the
  operator's `INHERITED_LABELS`.
- **OpenShift restricted-v2 and restricted Pod Security Standard.** The chart
  drops its pinned `fsGroup`/`runAsUser` IDs and adds a `RuntimeDefault`
  seccomp profile, with a documented override for the operator's named user.
- **Gateway Service fixes.** Changing `serviceType` now actually patches the
  gateway Service — previously switching to `LoadBalancer` left the Service as
  `ClusterIP` and the instance waited for a load balancer address forever.
  The bundled operator is bumped to 1.2.2.

To learn more, visit the
[release notes](https://github.com/openeverest/provider-documentdb/releases/tag/v0.1.1).

<!-- release-key: openeverest/provider-documentdb@v0.1.1 -->
