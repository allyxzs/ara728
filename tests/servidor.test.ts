import assert from "node:assert/strict";
import { test } from "node:test";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";
import { faturaDemoCsv } from "../src/demo.ts";

test("health, demo, página e análise via API", async () => {
  const servidor = criarServidor();
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  try {
    const health = await (await fetch(`${base}/api/health`)).json() as { status: string };
    assert.equal(health.status, "ok");
    const demo = await (await fetch(`${base}/api/demo`)).json() as { dias: number; total: number };
    assert.equal(demo.dias, 14);
    assert.ok(demo.total > 0);
    const pagina = await (await fetch(`${base}/`)).text();
    assert.match(pagina, /cofre/i);
    const analise = await fetch(`${base}/api/analisar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv: faturaDemoCsv() }),
    });
    assert.equal(analise.status, 200);
    const ruim = await fetch(`${base}/api/analisar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv: "x,y\n1,2\n" }),
    });
    assert.equal(ruim.status, 400);
  } finally {
    servidor.close();
  }
});
