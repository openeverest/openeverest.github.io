---
title: "KServe provider enforces AI Gateway key lifecycle"
date: 2026-12-23T07:19:12
draft: false
topics:
 - kserve
 - ai-gateway
 - releases
link: https://github.com/openeverest/provider-kserve/releases/tag/v0.8.0
summary: v0.8.0 enforces the full AI Gateway key lifecycle for KServe models and migrates legacy key metadata automatically.
---

The KServe provider (v0.8.0) now enforces the AI Gateway key lifecycle, by @spron-in: gateway keys for served models are created, tracked, and retired by the provider instead of being managed ad hoc, matching the documented gateway key contract.

Keys created under earlier versions are migrated automatically — legacy key metadata is carried over, so existing models keep working after the upgrade without re-issuing keys.

To learn more, visit the [release notes](https://github.com/openeverest/provider-kserve/releases/tag/v0.8.0).

<!-- release-key: openeverest/provider-kserve@v0.8.0 -->
