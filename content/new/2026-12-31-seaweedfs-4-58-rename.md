---
title: "SeaweedFS provider brings SeaweedFS 4.58, a new name, and cluster-wide reach"
date: 2026-12-31T21:48:10Z
draft: false
topics:
 - seaweedfs
 - storage
 - releases
link: https://github.com/openeverest/provider-seaweedfs/releases/tag/v0.4.0
summary: The SeaweedFS provider is renamed seaweedfs for OpenEverest 2, moves to the v1 APIs, runs SeaweedFS 4.58 on operator 0.2.3, and lets the operator watch every namespace.
---

The SeaweedFS provider — object storage for OpenEverest instances — ships
v0.4.0 today, updated for the OpenEverest 2 core:

- **The Provider is now called `seaweedfs`.** Update your provider
  references; the rename is part of the OpenEverest 2.0 API review.
- **The `v1` APIs.** The provider moves to the OpenEverest 2 core API, and
  the chart is stamped with the OpenEverest version it is built for.
- **SeaweedFS 4.58 on operator 0.2.3.** The bundled seaweedfs-operator moves
  to 0.2.3, running SeaweedFS 4.58 — the upstream release the provider drives.
- **Cluster-wide reach.** The operator can now watch every namespace, so
  object stores are no longer constrained to the namespace the provider
  installs into.

Community: @recharte made their first contribution to the provider today, and
@AdityaPimpalkar drove the operator upgrade.

To learn more, visit the
[0.4.0 release notes](https://github.com/openeverest/provider-seaweedfs/releases/tag/v0.4.0).

<!-- release-key: openeverest/provider-seaweedfs@v0.4.0 -->
