---
title: "Valkey adds OpenShift restricted-v2 support, custom cluster domains, and operator 0.10"
date: 2026-12-02T15:02:57Z
draft: false
topics:
 - valkey
 - kubernetes
 - security
 - releases
link: https://github.com/openeverest/provider-valkey/releases/tag/v0.2.2
summary: Valkey instances now run under OpenShift restricted-v2 and the restricted Pod Security Standard, work on clusters with custom domains, and upgrade to Valkey operator 0.10 with managed users preserved.
---

The Valkey provider's v0.2.2 release widens where Valkey instances can run
and how they are reached, and rolls in Valkey operator 0.10:

- **Non-default cluster domains.** A new `clusterDomain` setting (chart value,
  `CLUSTER_DOMAIN` environment variable, or `--cluster-domain` flag; default
  `cluster.local`) is now used for every service FQDN the provider builds —
  connection host and URI, and the CN/SANs of provider-issued and
  cert-manager certificates — so TLS and connection details no longer break on
  clusters with a custom domain. The provider also sets
  `spec.networking.clusterDomain` on the ValkeyCluster so the operator's TLS
  `serverName` matches. Existing self-signed certificates are not reissued:
  delete the instance TLS secret and restart the pods to regenerate them.
- **OpenShift restricted-v2 and the restricted PSS.** Hardcoded UIDs and GIDs
  are gone, seccomp is set to `RuntimeDefault`, and pods run as non-root —
  so Valkey now installs and runs under OpenShift's restricted-v2 SCC and the
  Kubernetes restricted Pod Security Standard. The Valkey server and exporter
  containers drop all privileges.
- **Valkey operator 0.10.** The bundled operator moves to 0.10.0 (chart 0.10.1),
  which changes config validation and managed Secret names and rolls Valkey
  pods during the upgrade. Before upgrading: apply the new CRDs first, fix
  any invalid configuration — it remains admissible with a warning for
  unrelated edits, but must be corrected before the upgrade — and deploy
  plugin-user-management v0.2.9 or later so managed users survive the ACL
  secret rename.
- **Managed users survive the operator's ACL secret rename.** Valkey
  operator 0.10 renames the ACL secret it manages and removes the old one
  once migration completes. The User Management plugin v0.2.9 now reads the
  new secret name first, falling back to the legacy name only when it is
  absent — so managed Valkey users keep reconciling, instead of being left
  stuck in a Pending state with reconciliation silently broken as with
  earlier plugin versions. Deploy the plugin **before** upgrading to
  Valkey operator 0.10; it is a prerequisite for that upgrade.

To learn more, visit the
[provider-valkey release notes](https://github.com/openeverest/provider-valkey/releases/tag/v0.2.2)
and the
[plugin-user-management release notes](https://github.com/openeverest/plugin-user-management/releases/tag/v0.2.9).

<!-- release-key: openeverest/provider-valkey@v0.2.2 -->
<!-- release-key: openeverest/plugin-user-management@v0.2.9 -->
