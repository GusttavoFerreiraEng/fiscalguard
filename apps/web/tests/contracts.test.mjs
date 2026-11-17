import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { ApiError, requestJson } from "../lib/api.ts";
import { formatDate, formatMoney, formatNumber } from "../lib/presentation.ts";
import { summaryCsv } from "../lib/report.ts";

test("contrato HTTP usa mesmos caminhos, cancela e evita cache", async context => {
  const original = new AbortController();
  const fetch = context.mock.method(globalThis, "fetch", async (path, options) => {
    assert.equal(path, "/api/v1/analyses");
    assert.equal(options.cache, "no-store");
    assert.equal(options.body, "<NFe/>");
    assert.equal(options.headers["Content-Type"], "application/xml");
    assert.equal(options.signal.aborted, false);
    return Response.json({ id: "analysis-id" }, { status: 201 });
  });

  const result = await requestJson("/api/v1/analyses", {
    method: "POST", body: "<NFe/>", headers: { "Content-Type": "application/xml" }, signal: original.signal,
  });
  assert.equal(result.id, "analysis-id");
  assert.equal(fetch.mock.callCount(), 1);
  const [, options] = fetch.mock.calls[0].arguments;
  original.abort();
  assert.equal(options.signal.aborted, true);
});

test("ProblemDetails de entrada é exibido, falha de servidor tem mensagem própria", async context => {
  const fetch = context.mock.method(globalThis, "fetch", async () =>
    Response.json({ title: "XML inválido" }, { status: 422, headers: { "Content-Type": "application/problem+json" } }));
  await assert.rejects(requestJson("/api/v1/analyses"), { status: 422, message: "XML inválido" });
  fetch.mock.mockImplementation(async () =>
    Response.json({ title: "detalhe interno" }, { status: 500, headers: { "Content-Type": "application/problem+json" } }));
  await assert.rejects(requestJson("/api/v1/analyses"), error =>
    error instanceof ApiError && error.status === 500 && !error.message.includes("detalhe interno"));
  fetch.mock.mockImplementation(async () => new Response("Bad gateway"));
  await assert.rejects(requestJson("/api/v1/analyses"), { status: 502, message: "A API retornou uma resposta inválida." });
});

test("CSV usa os agregados consultados e identifica indicador indisponível", () => {
  const summary = { total: 7, needsReview: 2, clear: 5, pendingOrFailed: null };
  const rows = summaryCsv(summary, 7).split("\r\n");
  assert.equal(rows.length, 5);
  assert.equal(rows[2], "Com inconsistências;2;Últimos 7 dias");
  assert.equal(rows[4], "Pendentes ou com erro;Indisponível;Últimos 7 dias");
  assert.match(summaryCsv(summary, null), /Todo o histórico disponível/);
});

test("formatação local usa pt-BR e horário de São Paulo", () => {
  assert.match(formatDate("2026-11-18T01:05:00Z"), /17\/11\/2026.*22:05/);
  assert.match(formatMoney("1234.56"), /^R\$\s1\.234,56$/);
  assert.match(formatMoney("9999999999999999.01"), /^R\$\s9\.999\.999\.999\.999\.999,01$/);
  assert.equal(formatNumber(1234), "1.234");
});

test("tokens visuais executáveis correspondem ao DESIGN.md", () => {
  const design = readFileSync(new URL("../../../DESIGN.md", import.meta.url), "utf8");
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  for (const [section, prefix] of [["colors", "color"], ["rounded", "radius"], ["spacing", "spacing"]]) {
    const entries = design.match(new RegExp(`${section}:\\n((?:  [^\\n]+\\n)+)`))[1].trim().split("\n");
    for (const entry of entries) {
      const [token, value] = entry.trim().split(": ");
      assert.ok(css.includes(`--${prefix}-${token}: ${JSON.parse(value)};`), token);
    }
  }
  assert.ok(css.includes('--font-sans: Inter, system-ui, sans-serif;'));
});

test("textos, seleção e badges preservam contraste mínimo AA", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  const tokens = Object.fromEntries(Array.from(css.matchAll(/--color-([a-z-]+):\s*#([0-9a-f]{6});/gi),
    ([, name, hex]) => [name, hex]));
  const pairs = [
    ["text", "surface"], ["muted", "surface"], ["muted", "canvas"], ["surface", "primary"],
    ["primary-hover", "primary-soft"], ["positive", "positive-soft"], ["caution", "caution-soft"], ["quiet", "neutral-soft"],
  ];

  function luminance(hex) {
    const channels = hex.match(/../g).map(pair => {
      const channel = Number.parseInt(pair, 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }

  for (const [text, surface] of pairs) {
    const values = [luminance(tokens[text]), luminance(tokens[surface])];
    const ratio = (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
    assert.ok(ratio >= 4.5, `${text} em ${surface}: ${ratio.toFixed(2)}:1`);
  }
});
