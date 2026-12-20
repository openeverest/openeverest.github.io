---
title: "KServe provider adds install preflight checks, ownership safeguards, and supplemental pod groups"
date: 2026-12-19T14:27:06Z
draft: false
topics:
 - kserve
 - openeverest
 - releases
link: https://github.com/openeverest/provider-kserve/releases/tag/v0.7.0
summary: The KServe provider for OpenEverest now preflights install compatibility before Helm applies anything, enforces KServe resource ownership instead of force-adopting it, stamps charts with the OpenEverest contract version, and exposes supplemental pod groups in the UI.
---

The KServe provider for OpenEverest now runs a read-only preflight before Helm touches your cluster. Before any cluster-wide CRD or controller is applied, the provider validates Kubernetes, OpenEverest, KServe, cert-manager, Gateway, and LeaderWorkerSet (LWS) version and ownership compatibility against a single generated compatibility matrix — in both provider-managed and external-controller modes. Unsupported or conflicting installs now fail before shared state is mutated, instead of halfway through a Helm release.

The provider also no longer force-adopts KServe resources. Field-manager conflicts on KServe CRDs and shared serving objects are now rejected rather than adopted with `--force-conflicts`, so another controller's ownership is respected by default. On existing releases, the optional Gateway, LWS, and cert-manager controllers are enabled only after the CRDs they need are present, giving upgrades an explicit, checked path.

Every Helm chart, Provider, and cluster instance preset is now stamped with the OpenEverest contract version it was built for — this release, `2.0.0-alpha.2` — as the `openeverest.io/contract-version` annotation. With Helm or Flux, the generated compatibility check reads the stamp and fails the render before anything is applied. With Argo CD or pre-rendered manifests, the provider's startup gate holds a build that the installed OpenEverest does not serve — with a Warning event on the Provider — while the previous build keeps serving under the default `RollingUpdate` strategy. Setting `compatibility.acknowledge.coreVersion` installs anyway, recorded on the stamped objects.

In the UI, the Scheduling section now exposes `securityContext.supplementalGroups` as an ordered list of non-negative integers; values flow through to the generated KServe InferenceService's pod security context, so workloads that require specific group IDs (for volume or file access) no longer need hand-written overrides. The list was contributed by community member @solovevayaroslavna — their first contribution to the provider.

To learn more, visit the [v0.7.0 release notes](https://github.com/openeverest/provider-kserve/releases/tag/v0.7.0).

<!-- release-key: openeverest/provider-kserve@v0.7.0 -->
