---
title: "OpenEverest v2 is stable"
date: 2026-12-31T20:00:00+03:00
draft: false
image:
    url: v2-stable-cover.jpg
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

Here is the part we think you will like most, depending on your job.

{{< personas >}}

{{< personas/card role="Platform engineers" title="Self-service, on your terms" art="persona-platform.svg" link="https://openeverest.io/docs/current/administer/instance_presets/" linkText="Set up presets" >}}
Publish presets with the sizes and settings you support, and teams create from those. Sign-in goes through your identity provider, and access goes down to a single instance. Your GitOps and monitoring stay as they are.
{{< /personas/card >}}

{{< personas/card role="DBAs" title="No restart until you say so" art="persona-dba.svg" link="https://openeverest.io/docs/current/use/manage_instances/#maintenance-and-disruptive-changes" linkText="See how approvals work" >}}
When a provider upgrade needs to restart a database, it waits for you, unless you allowed it in advance. Backup schedules, retention and restores work the same way on every engine, with established Kubernetes operators doing the work underneath.
{{< /personas/card >}}

{{< personas/card role="Developers" title="Name it, click Create" art="persona-developer.svg" link="https://openeverest.io/docs/current/quick-install/" linkText="Create your first database" >}}
You don't need to learn Kubernetes to get a database. The cache and the AI model your application calls come from the same place. When clicking gets old, there is a REST API, the new `openeverest` CLI and plain YAML.
{{< /personas/card >}}

{{< personas/card role="Extension builders" title="Plug in your own technology" art="persona-builder.svg" link="https://openeverest.io/docs/current/extend/providers/" linkText="Write a provider" >}}
Describe a technology in a provider, and OpenEverest gives it a UI, an API, access control and a backup workflow. Publish it to the Plugin Hub on your own schedule, open source or commercial.
{{< /personas/card >}}

{{< /personas >}}

## Try it

```bash
helm install openeverest oci://ghcr.io/openeverest/charts/openeverest \
  --version 2.0.0 \
  --namespace openeverest-system --create-namespace
```

Then open the Plugin Hub in the UI and add your first provider. Each extension has its own [maturity level](https://openeverest.io/docs/current/extend/maturity/). Every engine from v1 has a production-ready provider, while some of the newer technologies are at an earlier stage.

If you tried a v2 pre-release, install 2.0.0 on a fresh cluster. There is no upgrade path between them.

{{< button href="https://openeverest.io/docs/current/quick-install/" >}}Get started{{< /button >}}
{{< button href="https://openeverest.io/extensions/" style="secondary" >}}Browse extensions{{< /button >}}

## Upgrade from v1

You can upgrade 1.17 or later in place, and your databases keep their data. Each one restarts once when it moves to v2, and you can't roll back after the first one moves. [Some setups](https://openeverest.io/docs/current/upgrade/from_v1/assess/#blockers-and-their-workarounds) need a workaround before they can move. Rehearse on a copy first.

There is no rush. v1 is supported as before until 31 March 2027, then gets security patches and critical fixes until 31 December 2027.

{{< button href="https://openeverest.io/docs/current/upgrade/from_v1/upgrade_from_v1/" style="secondary" >}}Read the upgrade guide{{< /button >}}

## Built by 187 people

That is how many people contributed to OpenEverest in 2026, about eight times as many as in 2025. For 177 of them, it was their first contribution to the project. They came from 22 countries and 44 organizations, and together we merged 1,197 pull requests.

Thank you. This release is yours too.

{{< button href="https://insights.linuxfoundation.org/wrapped/openeverest" >}}See our 2026 in numbers{{< /button >}}
{{< button href="https://openeverest.io/community/" style="secondary" >}}Join the community{{< /button >}}

For everything else in 2.0.0, including known limitations, read the [release notes](https://openeverest.io/docs/current/release-notes/OpenEverest-2.0.0-2026-12-31/). If something breaks or is missing, [open an issue](https://github.com/openeverest/openeverest/issues).
