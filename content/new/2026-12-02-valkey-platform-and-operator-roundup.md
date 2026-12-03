---
title: "Valkey provider can now run on OpenShift restricted-v2 and non-default cluster domains"
date: 2026-12-02T15:02:57Z
draft: false
topics:
 - valkey
 - kubernetes
 - security
 - releases
link: https://github.com/openeverest/provider-valkey/releases/tag/v0.2.2
summary: Valkey v0.2.2 runs on OpenShift restricted-v2 and restricted Pod Security namespaces, supports custom cluster domains, and upgrades the Valkey operator to 0.10.
---

The Valkey provider's v0.2.2 release widens where Valkey instances can run and
how they are reached, and rolls in Valkey operator 0.10:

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
  pods during the upgrade. Before upgrading: deploy plugin-user-management
  v0.2.9 or later so managed users survive the ACL secret rename, apply the
  new CRDs first, and fix any invalid configuration — it remains admissible
  with a warning for unrelated edits, but must be corrected before the
  upgrade.

To learn more, visit the
[release notes](https://github.com/openeverest/provider-valkey/releases/tag/v0.2.2).

<!-- release-key: openeverest/provider-valkey@v0.2.2 -->
