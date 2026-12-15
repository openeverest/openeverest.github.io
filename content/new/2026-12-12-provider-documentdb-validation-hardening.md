---
title: "DocumentDB provider adds guardrails against unsafe downgrades and silent failures"
date: 2026-12-12T11:17:38
draft: false
topics:
 - documentdb
 - releases
link: https://github.com/openeverest/provider-documentdb/releases/tag/v0.1.2
summary: The DocumentDB provider now rejects unsafe version downgrades and unsupported volume expansion, and reports terminal cluster failures instead of masking them.
---

The OpenEverest DocumentDB provider adds a and status
guardrails that stop destructive operations before they happen and make real
failures visible when they do.

When you request a DocumentDB version lower than the one currently running,
the provider now rejects the change instead of silently attempting a
downgrade — an operation DocumentDB does not support and that previously left
clusters in a broken state. The same applies to volume expansion: the
provider validates the requested change against what DocumentDB supports and
refuses unsupported expansion requests rather than passing them through.

On the status side, the provider now reports terminal DocumentDB failures
explicitly. Previously a cluster that had failed for good could sit in an
ambiguous state; now the failure is surfaced as a terminal condition so you
can see — and act on — what actually happened.

The update is available as
`ghcr.io/openeverest/provider-documentdb:0.1.2` for `linux/amd64` and
`linux/arm64`. To learn more, visit the
[release notes](https://github.com/openeverest/provider-documentdb/releases/tag/v0.1.2).

<!-- release-key: openeverest/provider-documentdb@v0.1.2 -->