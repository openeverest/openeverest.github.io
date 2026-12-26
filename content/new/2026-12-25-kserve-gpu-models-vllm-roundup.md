---
title: "KServe provider brings a refreshed GPU model catalog on vLLM 0.34"
date: 2026-12-25T09:53:19
draft: false
topics:
 - kserve
 - llm
 - releases
link: https://github.com/openeverest/provider-kserve/releases/tag/v0.9.0
summary: v0.9.0 moves GPU models to vLLM 0.34.0, adds Granite 4.2, Qwen3.5, Ministral 3, Gemma 4 and GLM 4.6V Flash to the catalog, starts large and OCI-image models with default settings, and fills in the empty vLLM dashboard panels.
---

The OpenEverest KServe provider (GPU LLM serving) ships a refreshed default model catalog on vLLM 0.34.0, with smarter startup defaults and two reliability fixes. Here is what v0.9.0 changes, and one thing to plan for before upgrading from 0.8.x.

**A bigger, newer model catalog.** The default catalog now includes Granite 4.2, Qwen3.5, Ministral 3, Gemma 4 and GLM 4.6V Flash. GPU models now also state how much GPU memory they need, so you can tell before deploying whether a model fits your hardware. Existing Instances keep the model they already run — nothing changes for deployed workloads.

**vLLM 0.34.0.** GPU models now run on vLLM 0.34.0, up from 0.26.0. Plan for a short downtime when upgrading: the upgrade restarts running GPU LLM Instances once and pulls a new image of about 10 GB.

**Large and OCI-image models start with default settings.** Previously these models could refuse to start unless you hand-tuned their configuration. v0.9.0 lets them boot on defaults, automatically lowering the context length to what fits in GPU memory instead of failing.

**A fixed vLLM dashboard.** The KV cache and inter-token latency panels were empty; they now show data again.

To learn more, visit the [provider-kserve 0.9.0 release notes](https://github.com/openeverest/provider-kserve/releases/tag/v0.9.0).

<!-- release-key: openeverest/provider-kserve@v0.9.0 -->
