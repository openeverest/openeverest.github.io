---
title: "OpenEverest brings a DuckLake lakehouse provider"
date: 2026-12-08T18:46:51Z
draft: false
topics:
  - ducklake
  - duckdb
  - openeverest
  - releases
link: https://github.com/openeverest/provider-ducklake/releases/tag/v0.1.0
summary: The new DuckLake provider for OpenEverest manages lakehouse instances with scoped credentials, a certified MinIO backend, inventory and safe maintenance, and a published recovery contract.
---

The first release of the DuckLake provider for OpenEverest (v0.1.0) is now available. It manages the full DuckLake lakehouse lifecycle — including revisioned initialization and rotation, external lakehouse references, and the DuckDB plugin connection envelope with DuckLake startup SQL.

Storage credentials are explicit and scoped: providers consume storage credential classes with enforced scoped capabilities, backed by an object-storage conformance suite that proves prefix isolation on SeaweedFS and certifies MinIO as a backend. Recovery is a published contract — DuckLake catalog restores are coordinated, versioned by the connection API, so a lakehouse can be brought back deterministically.

Day-2 operations ship in the box: DuckLake inventory and safe maintenance are exposed as operations, health signals are published with a provider metrics port on the chart, and instance parameters (including startup SQL) are editable from the UI. The provider runs on OpenShift restricted workloads and installs with Helm from `oci://ghcr.io/openeverest/charts/provider-ducklake` (image `ghcr.io/openeverest/provider-ducklake:0.1.0`, linux/amd64 and linux/arm64). To learn more, read the [release notes](https://github.com/openeverest/provider-ducklake/releases/tag/v0.1.0).

<!-- release-key: openeverest/provider-ducklake@v0.1.0 -->