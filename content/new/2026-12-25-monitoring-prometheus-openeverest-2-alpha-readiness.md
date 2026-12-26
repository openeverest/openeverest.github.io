---
title: "OpenEverest Prometheus monitoring add-on now supports OpenEverest 2.0 alpha and flexible pod security contexts"
date: 2026-12-25T13:36:55
draft: false
topics:
 - monitoring
 - openeverest
 - kubernetes
 - releases
link: https://github.com/openeverest/monitoring-prometheus/releases/tag/v0.2.0
summary: v0.2.0 builds against OpenEverest 2.0.0-alpha.2, stamps the chart with the OpenEverest contract version, installs into everest-system, and no longer pins a fixed runAsUser/runAsGroup.
---

The OpenEverest Prometheus monitoring add-on is ready for OpenEverest 2.0. Version 0.2.0 is built against OpenEverest 2.0.0-alpha.2, and the chart now declares the OpenEverest contract version it targets, so OpenEverest can tell whether an installed add-on is compatible before anything breaks at runtime.

The chart also no longer forces a fixed `runAsUser`/`runAsGroup` in the pod security context. Previously the add-on always ran its pods under one hard-coded UID/GID, which conflicts with namespaces that enforce their own pod security policies or expect arbitrary, namespace-assigned UIDs. With 0.2.0 the pods follow the security context of the namespace they run in, so the add-on deploys cleanly on clusters using restricted pod security standards.

Two things to know when upgrading:

- The add-on needs OpenEverest 2.0.0-alpha.2 or later. If you run an older OpenEverest, stay on 0.1.0 for now.
- The default install namespace is now `everest-system`. If your current install lives in `openeverest-system`, run the upgrade against that namespace instead of following the new defaults.

To learn more, visit the [monitoring-prometheus 0.2.0 release notes](https://github.com/openeverest/monitoring-prometheus/releases/tag/v0.2.0).

<!-- release-key: openeverest/monitoring-prometheus@v0.2.0 -->
