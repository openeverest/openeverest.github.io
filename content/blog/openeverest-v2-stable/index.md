---
title: "OpenEverest v2 is stable"
date: 2026-12-31T20:00:00+03:00
draft: false
image:
    url: v2-stable-cover.png
authors:
  - spron-in
tags:
  - blog
  - v2
  - release
summary: "OpenEverest 2.0.0 is ready for production: one control plane for databases, caches, vector stores, object storage and AI models on Kubernetes. Here is what it brings to platform engineers, DBAs, developers and extension builders."
---

OpenEverest v2 is stable. After four Developer Previews, two Alphas and a release candidate, 2.0.0 is ready for production.

OpenEverest v1 ran three database engines, all built into the core. In v2 the core is small. It handles what every data service needs: the UI, the API, access control and backups. **Providers** teach it how to run each technology, so the place that runs your PostgreSQL can also run your cache, your vector store and your AI models.

What you get out of it depends on your job.

{{< personas >}}

{{< personas/card role="Platform engineers" title="It fits the platform you have" link="https://openeverest.io/docs/current/administer/instance_presets/" linkText="Set up presets" >}}
- **Self-service with limits.** Publish presets with the sizes and settings you support, and let teams create instances only from those.
- **One access model.** Connect your identity provider and grant access down to a single instance, for every technology.
- **Your tools stay.** Manage everything with Helm, Argo CD or Flux, and connect the monitoring you already run.
{{< /personas/card >}}

{{< personas/card role="DBAs" title="The same operations on every engine" link="https://openeverest.io/docs/current/backups_and_restore/AboutBackups/" linkText="See how backups work" >}}
- **No surprise restarts.** If a provider upgrade needs to restart a database, it waits for your approval.
- **One way to back up and restore.** Schedules, retention and restores work the same way across engines.
- **Operators you trust.** Providers drive established Kubernetes operators, and you can still tune the engine's own configuration.
{{< /personas/card >}}

{{< personas/card role="Developers" title="Name it, click Create" link="https://openeverest.io/docs/current/quick-install/" linkText="Follow the Quickstart" >}}
- **No Kubernetes homework.** Pick a preset, name your database and create it.
- **The whole stack in one place.** The database, the cache and the model your application calls are all created the same way.
- **Easy to automate.** Use the REST API, the new `openeverest` CLI or plain YAML.
{{< /personas/card >}}

{{< personas/card role="Extension builders" title="Add a technology without touching the core" link="https://openeverest.io/docs/current/extend/" linkText="Build an extension" >}}
- **Write a provider.** Describe a technology and its options. OpenEverest gives you the UI, the API, access control and the backup workflow.
- **Write a plugin.** Add pages, tabs and a backend of your own.
- **Release when you want.** Publish to the Plugin Hub on your own schedule, open source or commercial.
{{< /personas/card >}}

{{< /personas >}}

## Try it

```bash
helm install openeverest oci://ghcr.io/openeverest/charts/openeverest \
  --version 2.0.0 \
  --namespace openeverest-system --create-namespace
```

Then open the Plugin Hub in the UI and add your first provider. The [Quickstart](https://openeverest.io/docs/current/quick-install/) walks you through it.

Extensions are released separately from the core, and each has its own [maturity level](https://openeverest.io/docs/current/extend/maturity/). Every engine from v1 has a production-ready provider. Some of the newer technologies are at an earlier stage, so check the Plugin Hub before you rely on one.

## Already running OpenEverest?

**On v1:** you can upgrade 1.17 or later in place, and your databases keep their data. Each one restarts once when it moves to v2, and you can't roll back after the first one moves. [Some setups](https://openeverest.io/docs/current/upgrade/from_v1/assess/#blockers-and-their-workarounds) need a workaround before they can move. Read the [upgrade guide](https://openeverest.io/docs/current/upgrade/from_v1/upgrade_from_v1/) and rehearse on a copy first.

There is no rush. v1 is supported as before until 31 March 2027, then gets security patches and critical fixes until 31 December 2027.

**On a v2 pre-release:** there is no upgrade path to 2.0.0, so install it on a fresh cluster.

## Thank you

More than 50 people have contributed code to the core since the first Developer Preview in May. Many others tested the previews, reported issues, and built providers and plugins. This release is yours too.

The [release notes](https://openeverest.io/docs/current/release-notes/OpenEverest-2.0.0-2026-12-31/) have the full picture, including known limitations. If something breaks or is missing, open an [issue](https://github.com/openeverest/openeverest/issues) or find us in the [community](https://openeverest.io/community/).
