import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { withSourceList } from "../src/lib/fact-search";
import { Markdown } from "../src/components/markdown";

const html = (md: string) => renderToStaticMarkup(React.createElement(Markdown, null, md));

test("withSourceList adds a Sources list only when there are sources", () => {
  const base = { text: "Edward I's tomb is a plain marble chest.", totalTokens: 10, searches: 1 };
  assert.equal(withSourceList({ ...base, sources: [] }), base.text);
  const out = withSourceList({ ...base, sources: [{ title: "Westminster Abbey [official]", url: "https://www.westminster-abbey.org/edward-i" }] });
  assert.match(out, /\*\*Sources\*\*\n- \[Westminster Abbey official\]\(https:\/\/www\.westminster-abbey\.org\/edward-i\)$/);
});

test("Markdown renders http(s) links as safe new-tab links", () => {
  const out = html("See [the Abbey](https://www.westminster-abbey.org/) for more.");
  assert.match(out, /<a href="https:\/\/www\.westminster-abbey\.org\/" target="_blank" rel="noopener noreferrer nofollow"[^>]*>the Abbey<\/a>/);
});

test("Markdown never turns javascript: or other schemes into links", () => {
  for (const md of ["[click](javascript:alert(1))", "[x](data:text/html,hi)", "[y](ftp://example.com)"]) {
    assert.doesNotMatch(html(md), /<a /, md);
  }
});

test("Markdown links work inside list items next to bold text", () => {
  const out = html("**Sources**\n- [One](https://a.example/x)\n- [Two](https://b.example/y)");
  assert.equal((out.match(/<a /g) ?? []).length, 2);
  assert.match(out, /<strong>Sources<\/strong>/);
});
