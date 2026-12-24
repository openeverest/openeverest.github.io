---
title: "KServe AI Gateway no longer cuts off or throttles model responses by default"
date: 2026-12-23T11:24:52
draft: false
topics:
 - kserve
 - ai-gateway
 - releases
link: https://github.com/openeverest/provider-kserve/releases/tag/v0.8.1
summary: v0.8.0/0.8.1 remove the default 1000-tokens-per-hour quota and 60-second response cutoff, surface stuck autoscaling, and warn instead of block on untested versions.
---

A breaking change in the KServe provider (v0.8.0, fixed for install issues in v0.8.1): the AI Gateway no longer cuts off or throttles models behind it by default, by @spron-in. Previously every gateway-fronted model was silently capped at 1000 tokens per hour and its responses were stopped after 60 seconds. Now:

- **Token quotas are off by default.** To keep a limit, set `tokenLimitPerHour` on the Instance.
- **Responses may take up to an hour.** The 60-second cutoff is gone; set `requestTimeoutSeconds` to change it.
- **Autoscaling that cannot scale is now visible.** A model that cannot scale reports `Ready=False` with the reason, instead of looking healthy while serving nothing.

The batch also runs under OpenShift's default SCCs without extra permissions, and v0.8.1 changes the install preflight check to warn about untested Kubernetes or cert-manager versions instead of refusing to install (0.7.0–0.8.0 blocked installs on Kubernetes 1.37 or cert-manager other than v1.16.2 with only a failed-job error). Use v0.8.1 when upgrading from 0.7.x.

To learn more, visit the [release notes](https://github.com/openeverest/provider-kserve/releases/tag/v0.8.1).

<!-- release-key: openeverest/provider-kserve@v0.8.1 -->
