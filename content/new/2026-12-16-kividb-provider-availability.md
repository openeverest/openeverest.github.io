---
title: "KiviDB is now available on OpenEverest"
date: 2026-12-16T06:35:13
draft: false
topics:
 - kividb
 - openeverest
 - releases
link: https://github.com/kividbio/openeverest-provider-kividb/releases/tag/v0.1.0
summary: The KiviDB team has released a community provider for OpenEverest, with KiviDB 1.3.0 as the default engine and kividb-operator 0.7.2 bundled.
---

KiviDB is now available on OpenEverest. The provider is developed and maintained by the [KiviDB team](https://github.com/kividbio) in the kividbio GitHub organization.

This is a vendor-driven community project. OpenEverest ships it as-is through the Extension Hub — the OpenEverest maintainers have no control over its code, roadmap, or release cadence. Questions, issues, and contributions for the provider belong with the KiviDB team.

The initial release ships KiviDB 1.3.0 as the default engine, bundles kividb-operator 0.7.2, and deploys the provider container for `linux/amd64` and `linux/arm64` from the GitHub Container Registry. Install it with Helm:

```bash
helm install provider-kividb \
  oci://ghcr.io/kividbio/openeverest-provider-kividb-chart \
  --version 0.1.0 -n everest-system
```

A same-day follow-up release polishes the operator experience: resource fields in the UI now render with Gi units, and the backup dialogs open without leftover clutter. To learn more, visit the [release notes](https://github.com/kividbio/openeverest-provider-kividb/releases/tag/v0.1.0).

<!-- release-key: kividbio/openeverest-provider-kividb@v0.1.0 -->
<!-- release-key: kividbio/openeverest-provider-kividb@v0.1.1 -->