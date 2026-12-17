---
title: "KiviDB provider brings KiviDB 1.3.0 to OpenEverest"
date: 2026-12-16T06:35:13
draft: false
topics:
 - kividb
 - openeverest
 - releases
link: https://github.com/kividbio/openeverest-provider-kividb/releases/tag/v0.1.0
summary: The new OpenEverest provider for KiviDB is available, with KiviDB 1.3.0 as the default engine and kividb-operator 0.7.2 bundled in the first release.
---

The OpenEverest provider for KiviDB is now available. The initial release ships KiviDB 1.3.0 as the default engine, bundled with kividb-operator 0.7.2, and deploys the provider container for `linux/amd64` and `linux/arm64` from the GitHub Container Registry.

Install it with Helm:

```bash
helm install provider-kividb \
  oci://ghcr.io/kividbio/openeverest-provider-kividb-chart \
  --version 0.1.0 -n everest-system
```

A same-day follow-up release polishes the operator experience: resource fields in the UI now render with Gi units, and the backup dialogs open without leftover clutter.

KiviDB 1.3.0 is the first engine version supported by the provider, contributed by @murtazayusuf in their first contribution to the project. To learn more, visit the [release notes](https://github.com/kividbio/openeverest-provider-kividb/releases/tag/v0.1.0).

<!-- release-key: kividbio/openeverest-provider-kividb@v0.1.0 -->
<!-- release-key: kividbio/openeverest-provider-kividb@v0.1.1 -->