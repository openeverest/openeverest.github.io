---
title: "Percona Server MongoDB provider now exposes logs, audit classification, and network controls"
date: 2026-12-22T15:12:54Z
draft: false
topics:
 - mongodb
 - monitoring
 - security
 - releases
link: https://github.com/openeverest/provider-percona-server-mongodb/releases/tag/v0.7.1
summary: Percona Provider for MongoDB v0.7.1 publishes per-component JSON log streams, classifies shared audit output as sensitive, and adds Service annotations and source ranges to exposure settings.
---

Percona Provider for MongoDB Instances now publish their logs where monitoring can reach them, and their exposure can be tightened from the UI.

Every serving component — the serving engine, the config server, the proxy, and hidden components — now publishes one JSON log stream on stdout and stderr, with MongoDB server and audit log types declared in the provider's monitoring contract. Monitoring extensions can consume provider-owned container logs without knowing any pod or container names; metrics and connections keep publishing independently.

Audit output gets explicit handling: the provider detects where `systemLog` and `auditLog` destinations point, and while MongoDB audit records share stdout with normal server logs — for example, mixed into console output — the whole stream is classified as `audit` and sensitive, so monitoring destinations have to give explicit consent before collecting it. Enterprise audit events can carry identities, session details, and operation parameters, and they are no longer silently mixed into a plain server log.

Exposure settings in the UI also gain Service annotations and load balancer source ranges for the engine and proxy components. Source ranges take effect for the LoadBalancer service type; for ClusterIP and NodePort they are kept on the Instance but not passed upstream.

To learn more, visit the [provider-percona-server-mongodb v0.7.1 release](https://github.com/openeverest/provider-percona-server-mongodb/releases/tag/v0.7.1).

<!-- release-key: openeverest/provider-percona-server-mongodb@v0.7.1 -->
