---
title: "Neo4j provider can now run on OpenShift restricted-v2"
date: 2026-12-08T19:58:08Z
draft: false
topics:
  - neo4j
  - openshift
  - openeverest
  - releases
link: https://github.com/openeverest/provider-neo4j/releases/tag/v0.1.3
summary: The Neo4j provider v0.1.3 fixes deployment on OpenShift restricted-v2 and the restricted Pod Security Standard, and bumps the wrapped Neo4j operator to 1.2.0.
---

The Neo4j provider for OpenEverest v0.1.3 now deploys on OpenShift restricted-v2 clusters and under the restricted Pod Security Standard — previously the provider's workloads did not satisfy those tightened security contexts.

Alongside the fix, the provider now wraps Neo4j operator 1.2.0, and the cluster creation UI defaults license acceptance to on so provisioning a Neo4j cluster needs one less step. Install with Helm from `oci://ghcr.io/openeverest/charts/provider-neo4j` version 0.1.3 (image `ghcr.io/openeverest/provider-neo4j:0.1.3`, linux/amd64 and linux/arm64). To learn more, read the [release notes](https://github.com/openeverest/provider-neo4j/releases/tag/v0.1.3).

<!-- release-key: openeverest/provider-neo4j@v0.1.3 -->