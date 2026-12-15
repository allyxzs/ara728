import assert from "node:assert/strict";
import { test } from "node:test";
import { lerFatura, parseCsv, resumir } from "../src/custos.ts";
import { demoResumo, faturaDemoCsv } from "../src/demo.ts";
import { graficoSvg } from "../src/grafico.ts";

test("parseCsv respeita aspas e vírgula dentro do campo", () => {
  const linhas = parseCsv('a,b\n"x,y","ele disse ""oi"""\n');
  assert.deepEqual(linhas[1], ["x,y", 'ele disse "oi"']);
});

test("lerFatura valida colunas e custo", () => {
  assert.throws(() => lerFatura("data,servico\n2026-12-01,x\n"), /coluna obrigatória/);
  const cab = "data,servico,recurso,regiao,ambiente,uso_pct,custo\n";
  assert.throws(() => lerFatura(cab + "2026-12-01,s,r,reg,dev,50,abc\n"), /custo inválido/);
  assert.throws(() => lerFatura(cab + "2026-12-01,s,r,reg,dev,150,1.00\n"), /uso_pct inválido/);
});

test("demo: totais, compartimentos somam 100%", () => {
  const r = demoResumo();
  assert.equal(r.dias, 14);
  assert.ok(r.total > 10000, `total implausível: ${r.total}`);
  const soma = r.porServico.reduce((s, c) => s + c.participacao, 0);
  assert.ok(Math.abs(soma - 1) < 1e-9);
  assert.equal(r.porServico[0].nome, "computacao");
  assert.equal(r.projecao30d, 29620.69);
  assert.ok(Math.abs(r.projecao30d - r.mediaDiaria * 30) < 1);
});

test("demo: anomalia do banco no dia 11 e custo ocioso de dev", () => {
  const r = demoResumo();
  assert.equal(r.anomalias.length, 1);
  assert.equal(r.anomalias[0].servico, "banco");
  assert.equal(r.anomalias[0].data, "2026-12-11");
  assert.deepEqual(r.recursosOciosos, ["postgres-dev", "worker-dev"]);
  assert.ok(r.custoOcioso > 2000, `ocioso implausível: ${r.custoOcioso}`);
});

test("resumir fatura mínima", () => {
  const csv = "data,servico,recurso,regiao,ambiente,uso_pct,custo\n" +
    "2026-12-01,rede,lb,sa-east-1,producao,50,10.00\n" +
    "2026-12-02,rede,lb,sa-east-1,producao,50,30.00\n";
  const r = resumir(lerFatura(csv));
  assert.equal(r.total, 40);
  assert.equal(r.mediaDiaria, 20);
  assert.equal(r.variacaoMetades, 2);
});

test("grafico determinístico com total da demo", () => {
  const g1 = graficoSvg(demoResumo());
  assert.equal(g1, graficoSvg(demoResumo()));
  assert.match(g1, /<svg/);
  assert.match(g1, /computacao/);
});

test("fatura da demo tem 14 dias x 11 recursos", () => {
  const linhas = lerFatura(faturaDemoCsv());
  assert.equal(linhas.length, 14 * 11);
});
