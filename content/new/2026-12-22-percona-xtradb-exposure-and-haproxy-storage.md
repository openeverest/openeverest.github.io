---
title: "Percona XtraDB Cluster provider gains network exposure controls and HAProxy storage"
date: 2026-12-22T14:20:18Z
draft: false
topics:
 - mysql
 - percona
 - releases
link: https://github.com/openeverest/provider-percona-xtradb-cluster/releases/tag/v0.6.1
summary: Percona XtraDB Cluster provider v0.6.1 adds Service annotations and load balancer source ranges to exposure settings, and restores storage configuration for the HAProxy load balancer.
---

Percona XtraDB Cluster Instances can now be exposed with the same controls the MongoDB provider has — and the proxy accepts persistent storage again.

Exposure settings in the UI gain Service annotations and load balancer source ranges for the engine and proxy components. Source ranges are passed to the upstream resource only for the LoadBalancer service type; for ClusterIP and NodePort they are stored on the Instance and left unenforced, and the UI says so.

The HAProxy load balancer also accepts a storage configuration again, so its state no longer has to live in an ephemeral container.

To learn more, visit the [provider-percona-xtradb-cluster v0.6.1 release](https://github.com/openeverest/provider-percona-xtradb-cluster/releases/tag/v0.6.1).

<!-- release-key: openeverest/provider-percona-xtradb-cluster@v0.6.1 -->
