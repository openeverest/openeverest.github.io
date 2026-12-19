---
title: "Percona Server for MySQL provider now runs on OpenShift restricted-v2"
date: 2026-12-18T17:41:30Z
draft: false
topics:
 - mysql
 - openshift
 - releases
link: https://github.com/openeverest/provider-percona-server-mysql/releases/tag/v0.4.0
summary: The Percona Server for MySQL provider chart drops its fixed user and group IDs and adds seccomp, so provider pods run under OpenShift's restricted-v2 SCC and the Kubernetes restricted Pod Security Standard.
---

The Percona Server for MySQL provider now runs on OpenShift. The chart previously pinned `fsGroup: 65534` and `runAsUser: 65534`, which OpenShift's default `restricted-v2` SCC rejects — every namespace gets its own ID range, and a fixed ID outside it is not allowed.

The pins are gone: the provider image already declares its own user (`65532`), so the pod runs as that user with a read-only root filesystem, `runAsNonRoot`, and seccomp `RuntimeDefault` — satisfying both OpenShift's restricted SCC and the Kubernetes `restricted` Pod Security Standard on any cluster, without OpenShift detection tricks that break under `helm template` or GitOps rendering.

To learn more, visit the [provider-percona-server-mysql v0.4.0 release notes](https://github.com/openeverest/provider-percona-server-mysql/releases/tag/v0.4.0).

<!-- release-key: openeverest/provider-percona-server-mysql@v0.4.0 -->