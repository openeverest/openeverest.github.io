---
title: "Breaking SeaweedFS on Purpose: Filer HA under S3 Load"
date: 2026-12-11T00:00:00
image:
    url: blog-seaweedfs-filer-ha.jpeg
authors:
  - adityapimpalkar
tags:
  - blog
  - seaweedfs
  - high-availability
  - kubernetes
  - provider
  - s3
summary: "I deployed SeaweedFS through OpenEverest, pointed a continuous S3 probe at it, and killed filers, volumes, masters, and S3 pods. Two filers change the outage story. One admission bug still lets 4.47 slip through with two filers."
toc: true
---

The SeaweedFS filer holds the metadata for every object. The S3 gateway cannot answer PUT, GET, or LIST without it. That makes the filer the interesting place to break things.

The [provider README](https://github.com/openeverest/provider-seaweedfs#filer-high-availability) already has a small table from an earlier k3d run: about 20 seconds of full S3 outage with one filer, reads surviving and writes stalling with two, a ~10 second takeover after node death, and 500/500 cross-gateway consistency. I wanted to kill components on purpose, time what the client sees, and write down the bugs.

So I installed `provider-seaweedfs` 0.3.1 into `everest-system` on a local 4-node k3d cluster, created an HA `Instance`, and ran a probe that does PUT, GET, and LIST every quarter of a second.

## TL;DR

With **two filers** on SeaweedFS 4.54, a graceful filer restart cost the S3 client **nothing**. A force-delete cost about **4 seconds** of failed writes; listings kept returning 200. With **one filer**, a graceful restart meant about **21 seconds** of failed S3 traffic.

Killing one of two S3 pods was a non-event. Deleting a volume or a master produced short PUT timeouts. Draining a node that held both a filer and a volume compounded the blip, because each component has its own PDB.

Cross-gateway consistency held: **500 of 500** objects written through one S3 pod were readable through the other.

The raw logs add three caveats. Error counts track how fast requests fail, not how long the outage lasts. After a master restart, about **29 seconds** passed before a write succeeded, even though errors only spanned 17. And one write that timed out on the client had actually been stored.

Along the way, admission accepted `version: "4.47"` with two filers when no component image was set — then Sync deployed exactly that unsafe combination. With an explicit `4.47` image, the same spec is rejected. That gap is real on 0.3.1.

This lab is **k3d only**. Treat the numbers as one careful run, not a cloud SLO.

## SeaweedFS in one minute

<div class="swfs-flow not-prose" role="img" aria-label="An S3 client talks SigV4 over HTTPS to two stateless S3 gateways behind one Service. The gateways send each key to its owner filer. Two filers each keep a full copy of the object metadata and replicate changes to each other. Object bytes live on two volume servers with replication 001. Three masters handle volume assignments, topology, and leader election, and the S3 gateways discover filers from them. OpenEverest creates all of it from one Instance through provider-seaweedfs and seaweedfs-operator.">
  <svg viewBox="0 0 920 324" xmlns="http://www.w3.org/2000/svg" width="100%" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif">
    <defs>
      <marker id="swfs-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#6b7280"/></marker>
      <marker id="swfs-arrow-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#0aa66e"/></marker>
    </defs>
    <!-- OpenEverest lane -->
    <rect x="16" y="16" width="888" height="56" rx="10" fill="#e8f7f0" stroke="#0aa66e"/>
    <text x="34" y="40" font-size="14" font-weight="700" fill="#0f172a">OpenEverest</text>
    <text x="34" y="58" font-size="11.5" fill="#374151">one <tspan font-family="ui-monospace, Menlo, monospace">Instance</tspan> → provider-seaweedfs → <tspan font-family="ui-monospace, Menlo, monospace">Seaweed</tspan> CR → seaweedfs-operator → the pods below, plus PDBs, Services, connection Secret</text>
    <!-- client -->
    <rect x="16" y="171" width="110" height="70" rx="10" fill="#f3f4f6" stroke="#d1d5db"/>
    <text x="71" y="201" text-anchor="middle" font-size="14" font-weight="600" fill="#111827">S3 client</text>
    <text x="71" y="220" text-anchor="middle" font-size="11" fill="#6b7280">SigV4, HTTPS</text>
    <!-- S3 gateways -->
    <rect x="160" y="104" width="140" height="204" rx="12" fill="#fff7ed" stroke="#f59e0b"/>
    <text x="230" y="168" text-anchor="middle" font-size="15" font-weight="700" fill="#111827">S3 ×2</text>
    <text x="230" y="190" text-anchor="middle" font-size="11.5" fill="#4b5563">stateless gateways</text>
    <text x="230" y="207" text-anchor="middle" font-size="11.5" fill="#4b5563">behind one Service</text>
    <text x="230" y="230" text-anchor="middle" font-size="11.5" fill="#4b5563">send each key to</text>
    <text x="230" y="247" text-anchor="middle" font-size="11.5" fill="#4b5563">its owner filer</text>
    <!-- Filers -->
    <rect x="334" y="104" width="180" height="204" rx="12" fill="#ecfdf5" stroke="#0aa66e" stroke-width="1.5"/>
    <text x="424" y="127" text-anchor="middle" font-size="15" font-weight="700" fill="#111827">Filer ×2</text>
    <rect x="350" y="138" width="148" height="54" rx="8" fill="#fff" stroke="#0aa66e"/>
    <text x="424" y="160" text-anchor="middle" font-size="13" font-weight="600" fill="#111827" font-family="ui-monospace, Menlo, monospace">filer-0</text>
    <text x="424" y="178" text-anchor="middle" font-size="11" fill="#4b5563">full metadata copy</text>
    <rect x="350" y="240" width="148" height="54" rx="8" fill="#fff" stroke="#0aa66e"/>
    <text x="424" y="262" text-anchor="middle" font-size="13" font-weight="600" fill="#111827" font-family="ui-monospace, Menlo, monospace">filer-1</text>
    <text x="424" y="280" text-anchor="middle" font-size="11" fill="#4b5563">full metadata copy</text>
    <line x1="400" y1="196" x2="400" y2="236" stroke="#0aa66e" stroke-width="2" stroke-dasharray="5 4" marker-start="url(#swfs-arrow-g)" marker-end="url(#swfs-arrow-g)"/>
    <text x="410" y="214" font-size="10.5" fill="#047857">replicate</text>
    <text x="410" y="227" font-size="10.5" fill="#047857">changes</text>
    <!-- Volumes -->
    <rect x="548" y="104" width="150" height="204" rx="12" fill="#eff6ff" stroke="#2563eb"/>
    <text x="623" y="127" text-anchor="middle" font-size="15" font-weight="700" fill="#111827">Volume ×2</text>
    <rect x="562" y="138" width="122" height="54" rx="8" fill="#fff" stroke="#2563eb"/>
    <text x="623" y="160" text-anchor="middle" font-size="13" font-weight="600" fill="#111827" font-family="ui-monospace, Menlo, monospace">volume-0</text>
    <text x="623" y="178" text-anchor="middle" font-size="11" fill="#4b5563">object bytes</text>
    <rect x="562" y="240" width="122" height="54" rx="8" fill="#fff" stroke="#2563eb"/>
    <text x="623" y="262" text-anchor="middle" font-size="13" font-weight="600" fill="#111827" font-family="ui-monospace, Menlo, monospace">volume-1</text>
    <text x="623" y="280" text-anchor="middle" font-size="11" fill="#4b5563">object bytes</text>
    <text x="623" y="220" text-anchor="middle" font-size="10.5" fill="#1d4ed8">replication <tspan font-family="ui-monospace, Menlo, monospace">001</tspan></text>
    <!-- Masters -->
    <rect x="732" y="158" width="172" height="96" rx="10" fill="#f5f3ff" stroke="#7c3aed"/>
    <text x="818" y="186" text-anchor="middle" font-size="15" font-weight="700" fill="#111827">Master ×3</text>
    <text x="818" y="206" text-anchor="middle" font-size="11.5" fill="#4b5563">volume assignments,</text>
    <text x="818" y="223" text-anchor="middle" font-size="11.5" fill="#4b5563">topology,</text>
    <text x="818" y="240" text-anchor="middle" font-size="11.5" fill="#4b5563">leader election</text>
    <!-- arrows -->
    <line x1="126" y1="206" x2="156" y2="206" stroke="#6b7280" stroke-width="2" marker-end="url(#swfs-arrow)"/>
    <line x1="300" y1="206" x2="330" y2="206" stroke="#6b7280" stroke-width="2" marker-end="url(#swfs-arrow)"/>
    <line x1="514" y1="206" x2="544" y2="206" stroke="#6b7280" stroke-width="2" marker-end="url(#swfs-arrow)"/>
    <line x1="698" y1="206" x2="732" y2="206" stroke="#7c3aed" stroke-width="1.5" stroke-dasharray="3 3"/>
    <path d="M230 104 C 230 92, 238 86, 252 86 L 800 86 C 812 86, 818 96, 818 158" fill="none" stroke="#7c3aed" stroke-width="1.5" stroke-dasharray="3 3"/>
    <text x="524" y="99" text-anchor="middle" font-size="10.5" fill="#6d28d9">S3 gateways discover filers from the master</text>
  </svg>
</div>

This Instance runs four components: `master`, `volume`, `filer`, and `S3`. OpenEverest users do not create them by hand. One `Instance` becomes a `Seaweed` CR, and [seaweedfs-operator](https://github.com/seaweedfs/seaweedfs-operator) runs the pods.

<div class="swfs-table">

| Component | What it does | Stateful |
| --- | --- | --- |
| Master | Cluster brain: volume assignments, topology, leader election | Optional PVC |
| Volume | Object bytes on disk | Yes |
| Filer | Object metadata (paths, directories, S3 keys) | Yes |
| S3 | S3-compatible gateway in front of filer + volumes | No |

</div>

The standalone topology defaults to **two filers**. Each filer keeps a full copy of the metadata in its own embedded store and replicates changes to its peer. S3 gateways discover filers from the master and send each key to the same owner filer, so a write through one gateway is visible through another.

More than one filer needs SeaweedFS **4.48 or newer**. Before that, a restarting filer could drop up to a minute of changes from its metadata log ([seaweedfs/seaweedfs#11359](https://github.com/seaweedfs/seaweedfs/pull/11359)). A peer that was offline then never saw those objects, and S3 returned 404 for uploads it had already acknowledged.

## The setup

<div class="swfs-table">

| Item | Detail |
| --- | --- |
| Cluster | k3d `everest-dev`, 1 server + 3 agents, Kubernetes `v1.37.2+k3s1` |
| OpenEverest | Dev/Tilt install in `everest-system` |
| Provider | `provider-seaweedfs` **0.3.1** (OCI chart) |
| Operator | `chrislusf/seaweedfs-operator:1.0.45` |
| SeaweedFS | `4.54` |
| Instance | 3 masters, 2 volumes (`001` replication), 2 filers, 2 S3 gateways |
| Load | In-cluster curl probe: PUT + GET + LIST every ~0.25s, AWS SigV4 protocol, HTTPS |

</div>

The `Instance` shape (resources trimmed for the laptop):

```yaml
apiVersion: core.openeverest.io/v1alpha1
kind: Instance
metadata:
  name: swfs-ha
  namespace: blog-ha
spec:
  providerRef:
    name: provider-seaweedfs
  version: "4.54"
  topology:
    type: standalone
  components:
    master:
      type: seaweedfs
      replicas: 3
    volume:
      type: seaweedfs
      replicas: 2
      parameters:
        maxVolumeCounts: 32
      storage:
        size: 5Gi
    filer:
      type: seaweedfs
      replicas: 2
      storage:
        size: 1Gi
    s3:
      type: seaweedfs
      replicas: 2
```

From apply to `Ready` took about two and a half minutes. The provider created one `PodDisruptionBudget` per component (`maxUnavailable: 1`), the connection Secret `swfs-ha-conn`, and the usual Services.

## How I tested

A one-replica Deployment running `curlimages/curl` loops forever. Credentials and the endpoint come straight from the connection Secret `swfs-ha-conn`, so the probe sees exactly what an application would: the in-cluster S3 Service, AWS SigV4 protocol, HTTPS (`verifyTLS=false`, because the provider uses a cluster CA).

<div class="swfs-probe not-prose" id="swfs-probe">
<div class="swfs-loop">
<div class="swfs-loop-steps">
<div class="swfs-step-card" data-op="PUT"><span class="swfs-op">PUT</span><code>obj-N</code><small>write a new object; N goes up every cycle</small></div>
<div class="swfs-loop-arrow">→</div>
<div class="swfs-step-card" data-op="GET"><span class="swfs-op">GET</span><code>obj-N</code><small>read the same key straight back</small></div>
<div class="swfs-loop-arrow">→</div>
<div class="swfs-step-card" data-op="LIST"><span class="swfs-op">LIST</span><code>?max-keys=1</code><small>list the bucket</small></div>
</div>
<div class="swfs-loop-back"><span>sleep 0.25 s, then N+1</span></div>
<ul class="swfs-loop-facts">
<li><b>One log line per request:</b> time, operation, key, HTTP code, latency.</li>
<li><b><code>curl -m 8</code>:</b> anything slower than 8 s is logged as code <code>000</code>, a timeout.</li>
<li><b>Why GET the same key:</b> it checks read-after-write on every cycle. In most failures below, a failed PUT is followed by a 404 on its GET.</li>
</ul>
</div>
<div class="swfs-term" aria-label="Replay of real probe log lines">
<div class="swfs-term-bar"><i></i><i></i><i></i><span>kubectl logs deploy/s3-probe</span></div>
<pre class="swfs-term-body" aria-live="off"></pre>
<div class="swfs-term-foot">Replaying real lines from <code>results/baseline-probe.log</code>, before any kill.</div>
</div>
</div>
<script>
(function () {
  var root = document.getElementById("swfs-probe");
  if (!root) return;
  var raw = "12:56:00 PUT obj-14 200 5|12:56:00 GET obj-14 200 4|12:56:00 LIST obj-14 200 3|12:56:01 PUT obj-15 200 9|12:56:01 GET obj-15 200 5|12:56:01 LIST obj-15 200 4|12:56:01 PUT obj-16 200 15|12:56:01 GET obj-16 200 6|12:56:01 LIST obj-16 200 4|12:56:01 PUT obj-17 200 18|12:56:01 GET obj-17 200 7|12:56:01 LIST obj-17 200 5|12:56:01 PUT obj-18 200 19|12:56:01 GET obj-18 200 7|12:56:01 LIST obj-18 200 5|12:56:02 PUT obj-19 200 18|12:56:02 GET obj-19 200 7|12:56:02 LIST obj-19 200 5|12:56:02 PUT obj-20 200 14|12:56:02 GET obj-20 200 7|12:56:02 LIST obj-20 200 6|12:56:02 PUT obj-21 200 47|12:56:02 GET obj-21 200 12|12:56:02 LIST obj-21 200 7|12:56:03 PUT obj-22 200 10|12:56:03 GET obj-22 200 6|12:56:03 LIST obj-22 200 4|12:56:03 PUT obj-23 200 4|12:56:03 GET obj-23 200 3|12:56:03 LIST obj-23 200 7";
  var lines = raw.split("|").map(function (l) { var p = l.split(" "); return { t: p[0], op: p[1], key: p[2], code: p[3], ms: p[4] }; });
  var body = root.querySelector(".swfs-term-body"), cards = root.querySelectorAll(".swfs-step-card");
  var SHOW = 7, i = 0, timer = null;
  function fmt(l) { return '<span class="swfs-t-ts">' + l.t + '</span> <span class="swfs-t-op">' + (l.op + "    ").slice(0, 4) + "</span> " + (l.key + "      ").slice(0, 7) + ' <span class="swfs-t-ok">' + l.code + "</span> " + l.ms + "ms"; }
  function render() {
    var from = Math.max(0, i - SHOW + 1), out = [];
    for (var k = from; k <= i; k++) out.push(fmt(lines[k]));
    body.innerHTML = out.join("\n");
    cards.forEach(function (c) { c.classList.toggle("is-on", c.dataset.op === lines[i].op); });
  }
  function tick() { i = (i + 1) % lines.length; render(); }
  render();
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { i = SHOW - 1; render(); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting && !timer) timer = setInterval(tick, 420);
      else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
    });
  });
  io.observe(root);
})();
</script>

## The numbers

Time below is from the first failed probe line to the last failed probe line in that scenario. The client samples about four times a second; treat the seconds as ±1. Tap a row for what the errors looked like.

<div class="swfs-chart">
  <details class="swfs-row">
    <summary><span class="swfs-label">S3 pod killed (1 of 2)</span><span class="swfs-track"><span class="swfs-bar swfs-ok" style="width:1%"></span></span><span class="swfs-val">0 s</span></summary>
    <p class="swfs-note">Clients use the Service. The surviving gateway took every request. Zero failed lines.</p>
  </details>
  <details class="swfs-row">
    <summary><span class="swfs-label">Graceful filer delete (2 filers)</span><span class="swfs-track"><span class="swfs-bar swfs-ok" style="width:1%"></span></span><span class="swfs-val">0 s</span></summary>
    <p class="swfs-note">SIGTERM restart of filer-0. No non-200 responses. Peak latency near the kill was 35 ms.</p>
  </details>
  <details class="swfs-row">
    <summary><span class="swfs-label">Force filer delete (2 filers)</span><span class="swfs-track"><span class="swfs-bar" style="width:19%"></span></span><span class="swfs-val">~4 s</span></summary>
    <p class="swfs-note">PUT returned 503; GET of that new key returned 404; LIST kept returning 200. Reads of the catalog survived; some writes did not.</p>
  </details>
  <details class="swfs-row">
    <summary><span class="swfs-label">Force filer delete (1 filer)</span><span class="swfs-track"><span class="swfs-bar" style="width:24%"></span></span><span class="swfs-val">~5 s</span></summary>
    <p class="swfs-note">Continuous 500 on PUT, GET, and LIST until the replacement pod was Ready. Fast because Kubernetes did not wait for a graceful shutdown.</p>
  </details>
  <details class="swfs-row">
    <summary><span class="swfs-label">Volume pod deleted</span><span class="swfs-track"><span class="swfs-bar swfs-plan" style="width:38%"></span></span><span class="swfs-val">~8 s</span></summary>
    <p class="swfs-note">One PUT hit the 8 s curl timeout, the matching GET was 404, then traffic resumed. Replication is 001, so a second copy exists, but the write in flight still failed.</p>
  </details>
  <details class="swfs-row">
    <summary><span class="swfs-label">Master pod deleted (1 of 3)</span><span class="swfs-track"><span class="swfs-bar swfs-warn" style="width:81%"></span></span><span class="swfs-val">~17 s</span></summary>
    <p class="swfs-note">Three PUT timeouts in a row (~8 s each), and the next PUT took 4.3 s. Two of three masters were still up. GETs and LISTs between the timeouts answered in under 10 ms.</p>
  </details>
  <details class="swfs-row">
    <summary><span class="swfs-label">Drain node (filer + volume)</span><span class="swfs-track"><span class="swfs-bar swfs-warn" style="width:81%"></span></span><span class="swfs-val">~17 s</span></summary>
    <p class="swfs-note">PDBs allowed filer-0 and volume-1 to leave together. The probe lived on the same node and was evicted too, so this run under-counts recovery traffic.</p>
  </details>
  <details class="swfs-row">
    <summary><span class="swfs-label">Graceful filer delete (1 filer)</span><span class="swfs-track"><span class="swfs-bar swfs-ctrl" style="width:100%"></span></span><span class="swfs-val">~21 s</span></summary>
    <p class="swfs-note">Full S3 outage: 500s, then curl timeouts, then recovery when the only filer was Ready again. Matches the README ballpark of ~20 s.</p>
  </details>
  <div class="swfs-legend">
    <span><i class="swfs-ok"></i>no client errors</span>
    <span><i></i>writes hurt, reads often OK</span>
    <span><i class="swfs-plan"></i>single timeout</span>
    <span><i class="swfs-warn"></i>multi-second stall</span>
    <span><i class="swfs-ctrl"></i>single-filer control</span>
  </div>
</div>

### Every request, around the kill

The bars above are one number per scenario. Below is every probe request from the raw logs, lined up on the moment the `kubectl` command ran. Pick a scenario and hover to read the log lines.

<!-- Data: probe.json, generated from results/*-probe.log by scripts/build-probe-json.py -->
<div class="swfs-widget not-prose" id="swfs-tl" data-src="probe.json" data-ds="02-filer-force-delete-2filers">
<p class="swfs-w-title"></p>
<p class="swfs-w-sub"></p>
<div class="swfs-w-controls"><span class="swfs-w-label">Scenario</span><div class="swfs-w-group" role="group" aria-label="Scenario"></div></div>
<div class="swfs-w-stats" aria-live="polite"></div>
<div class="swfs-w-plot"><div class="swfs-w-loading">Loading…</div><div class="swfs-w-tip" hidden></div></div>
<div class="swfs-w-legend">
<span><i style="background:#0aa66e"></i>200</span>
<span><i style="background:#f59e0b"></i>404</span>
<span><i style="background:#dc2626"></i>5xx</span>
<span><i style="background:#7f1d1d"></i>curl timeout (8 s)</span>
<span><i style="background:rgba(220,38,38,.12);border:1px solid rgba(220,38,38,.4)"></i>first to last failure</span>
</div>
<p class="swfs-w-note"></p>
<p class="swfs-w-note">Timestamps in the log have one-second resolution and are written when a request returns, so requests within the same second are spread evenly across it. A timed-out request shows up 8 s after it was sent.</p>
</div>
<script>
(function () {
  var root = document.getElementById("swfs-tl");
  if (!root) return;
  var state = { ds: root.dataset.ds }, data;
  var plot = root.querySelector(".swfs-w-plot"), tip = root.querySelector(".swfs-w-tip");
  var OPS = ["PUT", "GET", "LIST"];
  var OPC = { PUT: "#161641", GET: "#1a8cff", LIST: "#9ca3af" };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function codeColor(c) { return c === 200 || c === 201 ? "#0aa66e" : c === 404 ? "#f59e0b" : c === 0 ? "#7f1d1d" : "#dc2626"; }
  function codeText(c) { return c === 0 ? "timeout" : String(c); }
  function lat(ms) { return ms >= 1000 ? (ms / 1000).toFixed(1) + " s" : ms + " ms"; }
  function sec(t) { return (t >= 0 ? "+" : "−") + Math.abs(t) + " s"; }
  function buttons() {
    var g = root.querySelector(".swfs-w-group");
    g.innerHTML = data.order.map(function (k) { return '<button type="button" data-v="' + k + '" aria-pressed="' + (state.ds === k) + '">' + esc(data.sets[k].tab) + "</button>"; }).join("");
    g.onclick = function (e) { var b = e.target.closest("button"); if (!b) return; state.ds = b.dataset.v; draw(); };
  }
  function draw() {
    buttons();
    var ds = data.sets[state.ds], st = ds.stats, pts = ds.pts;
    root.querySelector(".swfs-w-title").textContent = ds.title;
    root.querySelector(".swfs-w-sub").innerHTML = "<code>" + esc(ds.cmd) + "</code> at 0 s";
    root.querySelector(".swfs-w-note").textContent = ds.note || "";
    var failBy = OPS.filter(function (o) { return st.byOp[o]; }).map(function (o) { return st.byOp[o] + " " + o; }).join(", ");
    root.querySelector(".swfs-w-stats").innerHTML = [
      [st.requests, "requests in this trace"],
      [st.failed, st.failed ? "failed (" + failBy + ")" : "failed"],
      [st.span + " s", "first to last failure"],
      [lat(st.maxLat), "slowest request"]
    ].map(function (s) { return '<div class="swfs-w-stat"><b>' + esc(s[0]) + "</b><span>" + esc(s[1]) + "</span></div>"; }).join("");
    var t0 = Math.floor(ds.t0), t1 = Math.ceil(ds.t1);
    var W = 760, L = 48, R = 14, TOP = 46, LANE = 22, SG = 34, PH = 130, B = 28;
    var stripH = LANE * OPS.length, latTop = TOP + stripH + SG, H = latTop + PH + B;
    var x = function (t) { return L + (W - L - R) * (t - t0) / (t1 - t0); };
    var minV = 1, maxV = 10000;
    var y = function (v) { v = Math.max(v, minV); return latTop + PH * (1 - Math.log10(v) / Math.log10(maxV)); };
    var o = ['<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(ds.title) + '">'];
    var fails = pts.filter(function (p) { return p[3] !== 200 && p[3] !== 201; });
    if (fails.length) {
      var fx0 = x(Math.floor(fails[0][0])), fx1 = x(Math.ceil(fails[fails.length - 1][0]));
      o.push('<rect x="' + fx0 + '" y="' + (TOP - 4) + '" width="' + Math.max(fx1 - fx0, 3) + '" height="' + (H - B - TOP + 4) + '" fill="rgba(220,38,38,.08)"/>');
    }
    var step = t1 - t0 > 60 ? 10 : 5;
    for (var t = Math.ceil(t0 / step) * step; t <= t1; t += step) {
      o.push('<line x1="' + x(t) + '" x2="' + x(t) + '" y1="' + TOP + '" y2="' + (H - B) + '" stroke="#eef0f4"/>');
      o.push('<text x="' + x(t) + '" y="' + (H - 8) + '" font-size="11" fill="#6b7280" text-anchor="middle">' + (t > 0 ? "+" : "") + t + " s</text>");
    }
    o.push('<text x="' + L + '" y="' + (TOP - 8) + '" font-size="12" font-weight="600" fill="#161641">Response code, per request</text>');
    OPS.forEach(function (op, i) {
      var ly = TOP + i * LANE;
      o.push('<text x="' + (L - 6) + '" y="' + (ly + LANE / 2 + 4) + '" font-size="10.5" fill="#6b7280" text-anchor="end">' + op + "</text>");
      o.push('<rect x="' + L + '" y="' + (ly + 3) + '" width="' + (W - L - R) + '" height="' + (LANE - 6) + '" fill="#fafbfd" stroke="#eef0f4"/>');
    });
    pts.forEach(function (p) {
      var ly = TOP + OPS.indexOf(p[1]) * LANE, ok = p[3] === 200 || p[3] === 201;
      o.push('<rect x="' + (x(p[0]) - 1).toFixed(1) + '" y="' + (ly + 4) + '" width="2" height="' + (LANE - 8) + '" fill="' + codeColor(p[3]) + '"' + (ok ? ' fill-opacity=".55"' : "") + "/>");
    });
    o.push('<text x="' + L + '" y="' + (latTop - 8) + '" font-size="12" font-weight="600" fill="#161641">Latency (log scale)</text>');
    o.push('<rect x="' + L + '" y="' + latTop + '" width="' + (W - L - R) + '" height="' + PH + '" fill="none" stroke="#eef0f4"/>');
    [1, 10, 100, 1000, 10000].forEach(function (v) {
      o.push('<text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" font-size="10.5" fill="#6b7280" text-anchor="end">' + (v >= 1000 ? v / 1000 + "s" : v + "ms") + "</text>");
    });
    o.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(8000) + '" y2="' + y(8000) + '" stroke="#7f1d1d" stroke-opacity=".35" stroke-dasharray="4 3"/>');
    o.push('<text x="' + (W - R - 4) + '" y="' + (y(8000) - 4) + '" font-size="10" fill="#7f1d1d" text-anchor="end">curl timeout</text>');
    pts.forEach(function (p) {
      var ok = p[3] === 200 || p[3] === 201, cx = x(p[0]).toFixed(1), cy = y(p[4]).toFixed(1);
      if (ok) o.push('<circle cx="' + cx + '" cy="' + cy + '" r="1.8" fill="' + OPC[p[1]] + '" fill-opacity=".55"/>');
      else o.push('<text x="' + cx + '" y="' + (+cy + 4) + '" font-size="11" font-weight="700" fill="' + codeColor(p[3]) + '" text-anchor="middle">✕</text>');
    });
    o.push('<line x1="' + x(0) + '" x2="' + x(0) + '" y1="18" y2="' + (H - B) + '" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4 3"/>');
    o.push('<text x="' + x(0) + '" y="12" font-size="11" font-weight="700" fill="#dc2626" text-anchor="middle">kill</text>');
    o.push('<line class="swfs-w-cursor" x1="0" x2="0" y1="' + TOP + '" y2="' + (H - B) + '" stroke="#161641" stroke-opacity=".3" visibility="hidden"/>');
    o.push("</svg>");
    var old = plot.querySelector("svg"), ld = plot.querySelector(".swfs-w-loading");
    if (ld) ld.remove();
    var wrap = document.createElement("div"); wrap.innerHTML = o.join("");
    var svg = wrap.firstChild;
    if (old) plot.replaceChild(svg, old); else plot.insertBefore(svg, tip);
    svg.addEventListener("mousemove", function (e) {
      var r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width;
      var t = t0 + (px - L) / (W - L - R) * (t1 - t0), cur = svg.querySelector(".swfs-w-cursor");
      if (t < t0 || t > t1) { cur.setAttribute("visibility", "hidden"); tip.hidden = true; return; }
      cur.setAttribute("x1", px); cur.setAttribute("x2", px); cur.setAttribute("visibility", "visible");
      var s = Math.floor(t), inSec = pts.filter(function (p) { return Math.floor(p[0]) === s; });
      var html = '<div class="swfs-w-tip-c">' + sec(s) + " after the kill</div>";
      if (!inSec.length) html += '<div class="swfs-w-tip-m">no request returned in this second</div>';
      inSec.slice(0, 9).forEach(function (p) {
        html += '<div class="swfs-w-tip-m"><span style="color:' + codeColor(p[3]) + '">●</span> ' + p[1] + " " + esc(p[2]) + " · " + codeText(p[3]) + " · " + lat(p[4]) + "</div>";
      });
      if (inSec.length > 9) html += '<div class="swfs-w-tip-m">… ' + (inSec.length - 9) + " more</div>";
      tip.innerHTML = html; tip.hidden = false;
      tip.style.left = Math.min(e.clientX - plot.getBoundingClientRect().left + 14, r.width - 270) + "px";
      tip.style.top = (e.clientY - plot.getBoundingClientRect().top + 12) + "px";
    });
    svg.addEventListener("mouseleave", function () { tip.hidden = true; svg.querySelector(".swfs-w-cursor").setAttribute("visibility", "hidden"); });
  }
  fetch(root.dataset.src).then(function (r) { return r.json(); }).then(function (d) { data = d; draw(); })
    .catch(function () { plot.querySelector(".swfs-w-loading").textContent = "Could not load the data."; });
})();
</script>

### Side by side: one filer vs two

<div class="swfs-compare">
  <div class="swfs-compare-col">
    <h4>1 filer</h4>
    <ul>
      <li>Graceful delete: ~21 s, PUT/GET/LIST all fail</li>
      <li>Force delete: ~5 s of continuous 500s</li>
      <li>No peer to take ownership of keys</li>
    </ul>
  </div>
  <div class="swfs-compare-col swfs-compare-good">
    <h4>2 filers</h4>
    <ul>
      <li>Graceful delete: 0 failed requests</li>
      <li>Force delete: ~4 s of write errors; LIST stayed healthy</li>
      <li>Peer keeps serving while the pod restarts</li>
    </ul>
  </div>
</div>

That is the practical reason the topology defaults to two filers.

## What the raw logs show beyond the totals

A failure span is one number. The probe logs have about 4,000 lines, and reading them line by line changes a few conclusions.

### Error counts say little about outage length

The two single-filer runs look backwards if you only count errors:

<div class="swfs-table">

| Single filer | Failed requests | First to last failure | How the failures looked |
| --- | --- | --- | --- |
| Force delete | 51 | ~5 s | every request answered `500` in 5–23 ms |
| Graceful delete | 6 | ~21 s | a few `500`s, then requests hanging until curl gave up at 8 s |

</div>

The probe sends one request at a time. When the gateway rejects requests instantly, the probe gets through 17 full PUT/GET/LIST cycles in five seconds, and each one counts three errors. When requests hang, only a handful get sent at all. If you alert on error rate, the 21-second outage looks smaller than the 5-second one. Time since the last successful request is the better signal.

### With two filers, some writes failed, not all of them

In the force-delete window with two filers, the probe sent 14 PUTs. Five failed and nine succeeded, mixed together:

```
PUT  obj-393  200  15ms
PUT  obj-394  503  24ms   → GET obj-394 404
PUT  obj-395  200  15ms
PUT  obj-396  503  15ms   → GET obj-396 404
PUT  obj-397  200  13ms
```

Every failed PUT came back fast (15–24 ms), and the GET for each failed key returned 404, so nothing was written. Every GET for a successful key returned 200, and all 13 LISTs in the window returned 200. That fits the routing described earlier: keys owned by the deleted filer failed, the rest went through. The logs alone can't show which filer owned which key, though.

### A timeout doesn't tell you whether the write happened

Seven PUTs timed out in the volume, master and drain runs, and the GET for every one of those keys returned 404. In the graceful single-filer run, one timed-out PUT went the other way:

```
PUT  obj-492  000  8004ms   curl: (28) Operation timed out
GET  obj-492  200     8ms
```

The client saw the same error in all eight cases, but one of those objects had been stored. A client that treats a timeout as a failed write will be wrong some of the time. Check with a HEAD or GET, or make retries safe to repeat.

### The failure window understates how long writes stalled

The bars above measure first to last *failure*. The PUT after the last failure was often slow too:

<div class="swfs-table">

| Run | Failure span | What the next PUT did | Time until a write succeeded |
| --- | --- | --- | --- |
| Delete one master | ~17 s | succeeded after 4.3 s | ~29 s |
| Delete one volume | one timeout | succeeded after 5.4 s | ~14 s |
| Drain filer + volume node | ~17 s | probe was evicted first | none in 25 s |

</div>

Reads never waited. Between those slow PUTs, every GET and LIST answered in 4–11 ms. Only writes stalled, and they need the master to assign a volume and a volume server to take the bytes.

### Afterwards, latency went straight back to normal

Successful requests had the same latency before the first kill and in every run after it:

<div class="swfs-table">

| | PUT median | GET median | LIST median |
| --- | --- | --- | --- |
| Before any kill | 11 ms | 6 ms | 5 ms |
| Across all 8 runs | 10–14 ms | 6–7 ms | 4–5 ms |

</div>

No run left the cluster slower once it recovered.

### What Kubernetes showed afterwards

After each run the lab saved `kubectl get pods -o wide`. Those snapshots show things the probe can't:

- **The force-deleted filer crashed twice on the way back.** `filer-1` came back with `RESTARTS 2`, both within its first second, then stayed up. The probe never noticed because `filer-0` was serving. The crash output wasn't captured.
- **A volume server can be not-Ready while writes work.** 44 s after `volume-0` was recreated it still reported `0/1` Ready, but by then the probe had been writing successfully for about half a minute.
- **The master came back as the same pod on the same node.** `master-0` returned on `agent-1` with a new pod IP. The other two masters weren't touched.
- **Drained StatefulSet pods waited for their node.** Right after the drain, `filer-0` and `volume-1` were `Pending` with no node assigned. The probe, a plain Deployment, had already been recreated on `agent-0`. Later snapshots show `filer-0` and `volume-1` running on `agent-2` again. The pending reason wasn't captured; on k3d the default local-path volumes are tied to one node, which would explain it.
- **Nothing kept the filer and the volume apart.** The generated `Seaweed` CR gives masters, volumes and filers a *preferred* pod anti-affinity on `kubernetes.io/hostname`, and only against pods of the same component. A filer and a volume can share a node, and on `agent-2` they did.

## Walkthrough: force-delete with two filers

The graceful two-filer restart was boring (in a good way). The force-delete is the useful timeline.

<div class="swfs-steps">
  <input type="radio" name="swfs-step" id="swfs-s1" checked>
  <input type="radio" name="swfs-step" id="swfs-s2">
  <input type="radio" name="swfs-step" id="swfs-s3">
  <input type="radio" name="swfs-step" id="swfs-s4">
  <div class="swfs-stepbar">
    <label for="swfs-s1" data-step="1">0 s</label>
    <label for="swfs-s2" data-step="2">+2 s</label>
    <label for="swfs-s3" data-step="3">+4 s</label>
    <label for="swfs-s4" data-step="4">+5 s</label>
  </div>
  <div class="swfs-step" data-step="1">
    <div class="swfs-nodes">
      <div class="swfs-node swfs-ok"><b>filer-0</b><span>Ready</span></div>
      <div class="swfs-node swfs-danger"><b>filer-1</b><span>force deleted</span></div>
      <div class="swfs-node swfs-ok"><b>S3 ×2</b><span>both Ready</span></div>
    </div>
    <p class="swfs-mxs">Probe: still mostly OK. Kill issued at <code>12:57:48Z</code>.</p>
  </div>
  <div class="swfs-step" data-step="2">
    <div class="swfs-nodes">
      <div class="swfs-node swfs-ok"><b>filer-0</b><span>serving alone</span></div>
      <div class="swfs-node swfs-down"><b>filer-1</b><span>gone</span></div>
      <div class="swfs-node swfs-busy"><b>S3</b><span>some PUTs → 503</span></div>
    </div>
    <p class="swfs-mxs">Failed PUTs return <b class="swfs-bad">503</b>. Immediate GET of that new key is <b class="swfs-bad">404</b>. LIST is still <b class="swfs-good">200</b>.</p>
  </div>
  <div class="swfs-step" data-step="3">
    <div class="swfs-nodes">
      <div class="swfs-node swfs-ok"><b>filer-0</b><span>owner of keys</span></div>
      <div class="swfs-node swfs-busy"><b>filer-1</b><span>Coming back</span></div>
      <div class="swfs-node swfs-ok"><b>S3</b><span>writes recovering</span></div>
    </div>
    <p class="swfs-mxs">Last failed pair at <code>12:57:54Z</code>. About four seconds of write pain.</p>
  </div>
  <div class="swfs-step" data-step="4">
    <div class="swfs-nodes">
      <div class="swfs-node swfs-ok"><b>filer-0</b><span>Ready</span></div>
      <div class="swfs-node swfs-busy"><b>filer-1</b><span>recreated, 2 restarts</span></div>
      <div class="swfs-node swfs-ok"><b>S3</b><span>PUT/GET/LIST 200</span></div>
    </div>
    <p class="swfs-mxs">Writes: <b class="swfs-good">OK</b>. Every request for the rest of the run returned 200.</p>
  </div>
</div>

Sample probe lines from that window:

```
12:57:50 PUT  … 503
12:57:50 GET  … 404
12:57:50 LIST … 200
…
12:57:54 PUT  … 503
12:57:54 GET  … 404
12:57:54 LIST … 200
12:57:54 PUT  … 200
```

That matches the README claim more tightly than a table can: with two filers, **reads of the listing path keep working** while some writes fail for a few seconds.

## Cross-gateway consistency

Two S3 replicas are not just for failover. They also exercise the “write on gateway A, read on gateway B” path that depends on filer ownership.

I took the two S3 pod IPs, wrote 500 objects through the first with SigV4, and read each object through the second:

```
ok=500 fail=0 mismatch=0
```

Same result the README reported. On 4.54 with two filers, acknowledged writes showed up on the other gateway.

## Why 4.48 matters

Before 4.48, a filer that shut down could lose recent entries from its metadata change log. The provider's e2e suite still encodes that failure mode: scale to one filer, restart it under write load, bring the second filer back, and compare listings. On fixed releases both filers agree.

The provider is supposed to refuse more than one filer on older images. Unit tests and admission both know the rule. In the lab, though, the rule had a hole.

## What broke (and what did not)

<details class="swfs-card">
  <summary><span class="swfs-badge swfs-b-pending">Bug</span> <code>version: "4.47"</code> + two filers is admitted</summary>
  <p>Creating an Instance with only <code>spec.version: "4.47"</code> and <code>filer.replicas: 2</code> (no component images) succeeded on provider 0.3.1. Sync then wrote a <code>Seaweed</code> CR with <code>image: chrislusf/seaweedfs:4.47</code> and <code>filer.replicas: 2</code>.</p>
  <p>The same shape with <code>master.image: chrislusf/seaweedfs:4.47</code> is rejected:</p>
  <pre>spec.components[filer].replicas: Invalid value: "filer" component: 2 replicas require SeaweedFS 4.48 or newer, got 4.47 …</pre>
  <p>Admission resolves the master image through <code>componentImage()</code>. With no component image or component version it falls back to the catalog <strong>default (4.54)</strong>, so <code>validateFilerVersion</code> thinks it is safe. Sync later applies the 4.47 bundle. The CEL message in the topology UI talks about <code>spec.version</code>, but the Go admission path does not use that field for this check.</p>
</details>

<details class="swfs-card">
  <summary><span class="swfs-badge swfs-b-ok">Works</span> Odd-master and explicit-image rules</summary>
  <p>An Instance with <code>master.replicas: 2</code> was rejected immediately:</p>
  <pre>spec.components[master]: Invalid value: "master" component: the number of replicas must be odd</pre>
  <p>Explicit <code>4.47</code> images with two filers were rejected too, whether or not <code>spec.version</code> was also set to <code>4.47</code>. The webhook works; the gap is only in how the version bundle maps to an image.</p>
</details>

<details class="swfs-card">
  <summary><span class="swfs-badge swfs-b-minor">Watch</span> Webhook <code>failurePolicy: Ignore</code></summary>
  <p><code>ValidatingWebhookConfiguration/provider-seaweedfs.openeverest.io</code> uses <code>failurePolicy: Ignore</code>. If the admission service is down, invalid Instances can slip through the same way a timeout would. Prefer <code>Fail</code> once the webhook is production-hardened.</p>
</details>

<details class="swfs-card">
  <summary><span class="swfs-badge swfs-b-minor">By design, easy to miss</span> Drain can remove a filer and a volume together</summary>
  <p>Each component has its own PDB with <code>maxUnavailable: 1</code>. That protects master quorum and never blocks a drain of a single-replica component. It also means a node that holds one filer and one volume can lose both in one drain. Plan node pools or anti-affinity if you care about that coupling.</p>
</details>

<details class="swfs-card">
  <summary><span class="swfs-badge swfs-b-minor">Noise</span> Instance status update conflicts</summary>
  <p>The provider logs showed occasional conflicts while reconciling:</p>
  <pre>Operation cannot be fulfilled on instances.core.openeverest.io "...": the object has been modified</pre>
  <p>Reconcile retried and the Instance still became Ready. It doesn't block anything, but it adds noise when you're reading provider logs during an incident.</p>
</details>

<details class="swfs-card">
  <summary><span class="swfs-badge swfs-b-minor">Lab note</span> OpenEverest controller RBAC on this Tilt cluster</summary>
  <p>Before the provider install, <code>everest-controller</code> was CrashLooping: its ServiceAccount could not list <code>namespaces</code> or <code>BackupStorageClass</code>. Patching the ClusterRole fixed it. This looked like a local Tilt RBAC drift, not something the SeaweedFS chart owns, but it blocked the lab until fixed.</p>
</details>

## Practical advice

If you run SeaweedFS on OpenEverest:

- Keep the default **two filers** and SeaweedFS **4.48+** (4.54 in this lab).
- Do not rely on `spec.version: "4.47"` alone as a safety rail for filer count until the admission gap is fixed; pin images or stay on 4.48+.
- Run **two S3 gateways** if you care about gateway restarts. Losing one was invisible to the probe.
- Expect short write stalls on force-delete and on master/volume restarts; make clients retry.
- Remember PDBs are per component. A drain can still remove one filer and one volume from the same node.
- These timings are from one k3d cluster. Repeat on your managed multi-node cluster before you quote them in a runbook.

## What’s next

The useful follow-ups are clear:

1. Fix admission so `spec.version` (not only a resolved component image) feeds `validateFilerVersion`.
2. Consider `failurePolicy: Fail` for the Instance webhook.
3. Re-run the same probe on a multi-node managed Kubernetes cluster, including a real node stop.
4. Keep the filer-HA e2e that encodes the pre-4.48 metadata loss scenario.

If you try this and see different numbers, open an issue on [provider-seaweedfs](https://github.com/openeverest/provider-seaweedfs). Failover bugs love timing nobody has hit yet.

## Try it yourself

<div style="display:flex;gap:12px;margin:24px 0 40px;flex-wrap:wrap;">
  <a href="https://openeverest.io/documentation/current/quick-install.html" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;background-color:#0aa66e;color:#fff;text-decoration:none;padding:10px 20px;border-radius:6px;font-weight:600;font-size:15px;">
    Install OpenEverest
  </a>
  <a href="https://github.com/openeverest/provider-seaweedfs" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;background-color:#24292f;color:#fff;text-decoration:none;padding:10px 20px;border-radius:6px;font-weight:600;font-size:15px;">
    provider-seaweedfs
  </a>
  <a href="https://cloud-native.slack.com/archives/C09RRGZL2UX" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;background-color:#4A154B;color:#fff;text-decoration:none;padding:10px 20px;border-radius:6px;font-weight:600;font-size:15px;">
    CNCF Slack
  </a>
</div>

```bash
helm install provider-seaweedfs \
  oci://ghcr.io/openeverest/charts/provider-seaweedfs \
  --version 0.3.1 \
  --namespace everest-system
```

Then create an `Instance`, point a SigV4 client at the connection Secret, and delete a filer while the client is running. The interesting question is not whether pods restart — they will — but which S3 calls your application actually sees fail.

<style>
.swfs-flow{margin:1.5rem 0;padding:0.5rem 0;}
.swfs-probe{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:16px;margin:1.5rem 0 2rem;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#161641;}
.swfs-probe code{font-family:ui-monospace,Menlo,monospace;font-size:12px;background:#f3f4f6;padding:1px 5px;border-radius:4px;}
.swfs-loop{border:1px solid #e5e7eb;border-radius:12px;padding:18px;background:#fff;}
.swfs-loop-steps{display:flex;align-items:stretch;gap:6px;}
.swfs-step-card{flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:10px 12px;border:2px solid #e5e7eb;border-radius:10px;background:#fafbfd;transition:border-color .15s,background .15s,transform .15s;}
.swfs-step-card small{font-size:12px;line-height:1.35;color:#6b7280;}
.swfs-step-card code{font-size:11.5px;}
.swfs-op{font-size:13px;font-weight:800;letter-spacing:.04em;color:#161641;}
.swfs-step-card.is-on{border-color:#0aa66e;background:#ecfdf5;transform:translateY(-2px);}
.swfs-loop-arrow{align-self:center;color:#9ca3af;font-size:18px;}
.swfs-loop-back{position:relative;margin:8px 22px 0;height:22px;border:2px dashed #cbd5e1;border-top:0;border-radius:0 0 12px 12px;}
.swfs-loop-back span{position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);background:#fff;padding:0 8px;font-size:11.5px;color:#6b7280;white-space:nowrap;}
.swfs-loop-back::before{content:"";position:absolute;left:-7px;top:-6px;border:6px solid transparent;border-bottom-color:#cbd5e1;}
.swfs-loop-facts{margin:20px 0 0;padding:0;list-style:none;font-size:13px;line-height:1.45;color:#374151;}
.swfs-loop-facts li{margin:6px 0;padding-left:14px;position:relative;}
.swfs-loop-facts li::before{content:"";position:absolute;left:0;top:7px;width:6px;height:6px;border-radius:50%;background:#0aa66e;}
.swfs-term{display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:#0f172a;box-shadow:0 10px 30px rgba(22,22,65,.12);}
.swfs-term-bar{display:flex;align-items:center;gap:6px;padding:9px 12px;background:#1e293b;}
.swfs-term-bar i{width:10px;height:10px;border-radius:50%;background:#475569;}
.swfs-term-bar span{margin-left:8px;font:12px ui-monospace,Menlo,monospace;color:#94a3b8;}
.swfs-term-body{flex:1;margin:0;padding:12px 14px;min-height:150px;font:12.5px/1.6 ui-monospace,Menlo,monospace;color:#cbd5e1;background:transparent;white-space:pre;overflow:hidden;}
.swfs-t-ts{color:#64748b;}
.swfs-t-op{color:#e2e8f0;font-weight:700;}
.swfs-t-ok{color:#34d399;}
.swfs-term-foot{padding:8px 14px;font-size:11.5px;color:#94a3b8;border-top:1px solid #1e293b;}
.swfs-term-foot code{background:#1e293b;color:#cbd5e1;}
.swfs-widget{border:1px solid #e5e7eb;border-radius:12px;padding:20px 20px 14px;margin:2rem 0;background:#fff;color:#161641;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:15px;line-height:1.4;}
.swfs-widget *{box-sizing:border-box;}
.swfs-widget code{font-size:12.5px;background:#f3f4f6;padding:1px 5px;border-radius:4px;}
.swfs-w-title{font-size:19px;font-weight:700;margin:0 0 4px;}
.swfs-w-sub{color:#6b7280;font-size:14px;margin:0 0 14px;}
.swfs-w-controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px;}
.swfs-w-label{font-size:13px;color:#6b7280;margin-right:4px;}
.swfs-w-group{display:inline-flex;flex-wrap:wrap;border:1px solid #d1d5db;border-radius:8px;overflow:hidden;}
.swfs-w-group button{appearance:none;border:0;border-right:1px solid #d1d5db;background:#fff;color:#161641;font:inherit;font-size:13.5px;padding:6px 11px;cursor:pointer;line-height:1.3;}
.swfs-w-group button:last-child{border-right:0;}
.swfs-w-group button:hover{background:#f3f4f6;}
.swfs-w-group button[aria-pressed="true"]{background:#161641;color:#fff;}
.swfs-w-group button:focus-visible{outline:2px solid #0aa66e;outline-offset:-2px;}
.swfs-w-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:12px;}
.swfs-w-stat{background:#f5f6fb;border-radius:8px;padding:8px 12px;}
.swfs-w-stat b{display:block;font-size:20px;font-weight:700;color:#161641;}
.swfs-w-stat span{font-size:12.5px;color:#6b7280;}
.swfs-w-plot{position:relative;touch-action:pan-y;}
.swfs-w-plot svg{display:block;width:100%;height:auto;user-select:none;}
.swfs-w-tip{position:absolute;top:8px;pointer-events:none;background:#161641;color:#fff;border-radius:8px;padding:8px 10px;font-size:13px;max-width:280px;box-shadow:0 4px 14px rgba(22,22,65,.25);z-index:2;}
.swfs-w-tip-c{font-weight:600;margin:0 0 2px;}
.swfs-w-tip-m{color:#e5e7eb;font-size:12px;font-family:ui-monospace,Menlo,monospace;}
.swfs-w-legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:10px;font-size:13px;color:#374151;}
.swfs-w-legend i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:-1px;}
.swfs-w-note{font-size:12.5px;color:#6b7280;margin:10px 0 0;}
.swfs-w-note:empty{display:none;}
.swfs-w-loading{color:#6b7280;padding:40px 0;text-align:center;}
.swfs-table{margin:1.5rem 0;border:1px solid rgba(127,127,127,0.25);border-radius:12px;overflow-x:auto;}
.swfs-table table{width:100%;margin:0;border-collapse:collapse;font-size:14px;line-height:1.45;}
.swfs-table th,.swfs-table td{padding:10px 16px;text-align:left;vertical-align:top;border-bottom:1px solid rgba(127,127,127,0.18);}
.swfs-table thead th{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#4b5563;background:rgba(127,127,127,0.06);}
.swfs-table tbody tr:last-child td{border-bottom:0;}
.swfs-table tbody tr:hover{background:rgba(127,127,127,0.04);}
.swfs-table td:first-child{font-weight:600;color:#111827;white-space:nowrap;}
.swfs-table td:last-child:not(:nth-child(2)){white-space:nowrap;color:#4b5563;}
.swfs-chart{margin:1.5rem 0;border:1px solid rgba(127,127,127,0.25);border-radius:12px;padding:14px 18px;}
.swfs-row{border-radius:8px;}
.swfs-row>summary{display:flex;align-items:center;gap:12px;padding:7px 6px;font-size:14px;cursor:pointer;list-style:none;border-radius:8px;-webkit-tap-highlight-color:transparent;}
.swfs-row>summary::-webkit-details-marker{display:none;}
.swfs-row>summary::before{content:"▸";flex:0 0 10px;color:#9ca3af;transition:transform .15s ease;}
.swfs-row[open]>summary::before{transform:rotate(90deg);}
.swfs-row>summary:hover,.swfs-row[open]>summary{background:rgba(127,127,127,0.08);}
.swfs-note{margin:4px 6px 10px 28px;padding:8px 12px;font-size:13px;line-height:1.45;color:#374151;background:rgba(127,127,127,0.06);border-left:3px solid #9ca3af;border-radius:4px;}
.swfs-label{flex:0 0 260px;color:#374151;}
.swfs-track{flex:1;height:16px;background:rgba(127,127,127,0.10);border-radius:8px;overflow:hidden;}
.swfs-bar{display:block;height:100%;background:#1a8cff;border-radius:8px;min-width:4px;}
.swfs-bar.swfs-ok{background:#0aa66e;}
.swfs-bar.swfs-plan{background:#6366f1;}
.swfs-bar.swfs-warn{background:#dc2626;}
.swfs-bar.swfs-ctrl{background:#9ca3af;}
.swfs-val{flex:0 0 56px;text-align:right;font-variant-numeric:tabular-nums;font-weight:600;}
.swfs-legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:10px;padding-top:10px;border-top:1px solid rgba(127,127,127,0.2);font-size:12px;color:#4b5563;}
.swfs-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;background:#1a8cff;}
.swfs-legend i.swfs-ok{background:#0aa66e;}
.swfs-legend i.swfs-plan{background:#6366f1;}
.swfs-legend i.swfs-warn{background:#dc2626;}
.swfs-legend i.swfs-ctrl{background:#9ca3af;}
.swfs-compare{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:1.5rem 0;}
.swfs-compare-col{border:1px solid rgba(127,127,127,0.25);border-radius:12px;padding:14px 18px;background:rgba(127,127,127,0.04);}
.swfs-compare-good{border-color:#0aa66e;background:#e8f7f0;}
.swfs-compare-col h4{margin:0 0 8px;font-size:15px;}
.swfs-compare-col ul{margin:0;padding-left:18px;}
.swfs-compare-col li{margin:4px 0;font-size:14px;}
.swfs-steps{margin:1.5rem 0;border:1px solid rgba(127,127,127,0.25);border-radius:12px;overflow:hidden;}
.swfs-steps>input{position:absolute;opacity:0;pointer-events:none;}
.swfs-stepbar{display:flex;flex-wrap:wrap;border-bottom:1px solid rgba(127,127,127,0.25);background:rgba(127,127,127,0.06);}
.swfs-stepbar label{flex:1;text-align:center;padding:12px 8px;font-size:14px;font-weight:600;color:#6b7280;cursor:pointer;user-select:none;border-bottom:2px solid transparent;}
.swfs-step{display:none;padding:18px 22px;}
#swfs-s1:checked~.swfs-stepbar label[data-step="1"],
#swfs-s2:checked~.swfs-stepbar label[data-step="2"],
#swfs-s3:checked~.swfs-stepbar label[data-step="3"],
#swfs-s4:checked~.swfs-stepbar label[data-step="4"]{color:#0aa66e;border-bottom-color:#0aa66e;background:#fff;}
#swfs-s1:checked~.swfs-step[data-step="1"],
#swfs-s2:checked~.swfs-step[data-step="2"],
#swfs-s3:checked~.swfs-step[data-step="3"],
#swfs-s4:checked~.swfs-step[data-step="4"]{display:block;}
.swfs-nodes{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 12px;}
.swfs-node{flex:1 1 140px;border:2px solid #9ca3af;border-radius:10px;padding:10px 12px;background:#f3f4f6;font-size:14px;}
.swfs-node b{display:block;font-size:15px;color:#111827;}
.swfs-node span{color:#4b5563;}
.swfs-ok{border-color:#0aa66e;background:#e8f7f0;}
.swfs-busy{border-color:#d97706;background:#fff7e6;}
.swfs-down{border-color:#9ca3af;border-style:dashed;background:#fafafa;opacity:.75;}
.swfs-danger{border-color:#dc2626;background:#fdecec;}
.swfs-mxs{font-size:14px;padding:8px 12px;border-radius:8px;background:#eef2ff;color:#312e81;}
.swfs-bad{color:#b91c1c;}
.swfs-good{color:#047857;}
.swfs-card{border:1px solid rgba(127,127,127,0.25);border-radius:10px;margin:12px 0;padding:2px 18px;background:rgba(127,127,127,0.05);}
.swfs-card>summary{cursor:pointer;font-weight:600;padding:14px 0;list-style:none;}
.swfs-card>summary::-webkit-details-marker{display:none;}
.swfs-card>summary::before{content:"▸";display:inline-block;margin-right:10px;transition:transform .15s ease;}
.swfs-card[open]>summary::before{transform:rotate(90deg);}
.swfs-card p,.swfs-card pre{margin:.5rem 0 .8rem;}
.swfs-card pre{white-space:pre-wrap;font-size:13px;background:rgba(127,127,127,0.08);padding:10px 12px;border-radius:6px;}
.swfs-badge{display:inline-block;font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;margin-right:8px;vertical-align:1px;}
.swfs-b-ok{background:#e8f7f0;color:#047857;}
.swfs-b-pending{background:#fff7e6;color:#b45309;}
.swfs-b-minor{background:#f3f4f6;color:#4b5563;}
@media (max-width:640px){
  .swfs-row>summary{gap:8px;}
  .swfs-label{flex-basis:130px;font-size:13px;}
  .swfs-val{flex-basis:44px;}
  .swfs-compare{grid-template-columns:1fr;}
  .swfs-probe{grid-template-columns:1fr;}
  .swfs-loop-steps{flex-direction:column;}
  .swfs-loop-arrow{transform:rotate(90deg);}
  .swfs-loop-back{display:none;}
  .swfs-stepbar label{padding:10px 4px;font-size:13px;}
}
</style>
