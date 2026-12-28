---
title: "DuckDB plugin adds scheduled SQL and fixes query result ordering"
date: 2026-12-23T09:37:19
draft: false
topics:
 - duckdb
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.8
summary: The DuckDB plugin can now run your SQL on a schedule from the UI, and two result-rendering bugs are fixed.
---

The OpenEverest DuckDB plugin (v0.1.7 and v0.1.8) now lets you schedule your own SQL directly from the UI — run periodic queries without leaving the console, by @spron-in.

The same batch fixes two issues users hit when reading query results: result columns now stay in the order your query wrote them, instead of being rearranged, and bar charts now plot one value per label so grouped results read correctly.

Scheduled SQL, stable column ordering, and correct bar charts are available now in plugin-duckdb v0.1.8. To learn more, visit the [release notes](https://github.com/openeverest/plugin-duckdb/releases/tag/v0.1.8).

<!-- release-key: openeverest/plugin-duckdb@v0.1.8 -->
