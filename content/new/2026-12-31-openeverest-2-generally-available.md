---
title: "OpenEverest 2.0 is now generally available"
date: 2026-12-31T15:59:31Z
draft: false
topics:
 - openeverest
 - extensions
 - releases
link: https://openeverest.io/docs/2.0/quick-install/
summary: OpenEverest 2 is a single control plane for data on Kubernetes — databases, caches, vector stores, object storage and AI models — behind one UI, one API and one access model.
---

OpenEverest 2.0.0, the first OpenEverest 2 release for production use, is now
generally available. OpenEverest 2 is a single control plane for data on
Kubernetes — databases, caches, vector stores, object storage and AI models —
behind one UI, one API and one access model. OpenEverest 1 ran three database
engines; OpenEverest 2 can run any technology that someone writes a provider
for, and OpenEverest 1.x installations can
[upgrade in place](https://openeverest.io/docs/2.0/upgrade/from_v1/upgrade_from_v1/).

The release keeps a small core and leaves the rest to extensions you choose.
The core owns the UI, the API, sign-in, access control, backups and the
lifecycle of every instance — it doesn't know how to run any particular
technology. A provider teaches the core one technology, usually by driving a
Kubernetes operator that already exists. A plugin adds features on top, such
as metrics, logs or a data browser. A monitoring integration connects your
instances to the monitoring system you already run. You find and install all
of them from the [Plugin Hub](https://openeverest.io/docs/2.0/extend/hub/),
part of the OpenEverest UI.

For platform engineers, everything is a Kubernetes resource, so Helm, Argo CD,
Flux and `kubectl` all work — for OpenEverest itself and for the instances it
runs. You can publish presets with the sizes and settings you support and let
teams create instances only from those, connect your identity provider, and
grant access down to a single instance with the same model for every
technology you add. OpenEverest installs no monitoring stack: it connects
instances to yours and exposes metrics about the whole fleet, and lifecycle
events record changes from the UI, the API, `kubectl` and GitOps tools alike.

Day-2 operations work the same way on every engine. When a provider upgrade
needs to restart a database or take it down, it waits for your approval
unless you allow it in advance. Backups — schedules, retention, restores and
point-in-time recovery where the provider supports it — work the same way
across engines, and you can restore in place or into a new instance. When an
instance isn't healthy, it says why, for example that a pod can't be
scheduled or keeps crashing.

Developers pick a preset, name the instance and click Create — and can
automate the same through the REST API, the new `openeverest` CLI or plain
YAML. Extension builders write a provider with the Provider SDK and get the
UI, the API, access control and the backup workflow for it, or write generic
plugins that add pages, tabs and a backend of their own. Extensions release
on their own schedule, and each carries its
[maturity level](https://openeverest.io/docs/2.0/extend/maturity/) in the
Plugin Hub, whether open source or commercial.

Production-ready providers already cover relational, document, key-value and
analytical databases — including every engine OpenEverest 1 supported — and
the catalog reaches into search, graph and vector databases, object storage
and AI model serving. Many of those are at an earlier stage and ready for you
to try.

More than 50 people have contributed code to the OpenEverest core since the
first developer preview in May, alongside everyone who tested the previews,
reported issues and built providers and plugins. Thank you.

To get started, follow the
[Quickstart](https://openeverest.io/docs/2.0/quick-install/), or read how the
parts fit together in the
[architecture overview](https://openeverest.io/docs/2.0/concepts/architecture/).

<!-- release-key: openeverest/openeverest@v2.0.0 -->
