import { lerFatura, reais, resumir, type Resumo } from "./custos.ts";

// Fatura fictícia determinística de 14 dias: padrão semanal, um pico no
// banco no dia 11 (anomalia) e dois recursos de dev quase parados.
const SERVICOS: [string, string, string, string, number, number][] = [
  // servico, recurso, regiao, ambiente, base diária, uso_pct
  ["computacao", "api-prod-1", "sa-east-1", "producao", 182.40, 63],
  ["computacao", "api-prod-2", "sa-east-1", "producao", 182.40, 58],
  ["computacao", "worker-dev", "sa-east-1", "dev", 96.00, 4],
  ["banco", "postgres-prod", "sa-east-1", "producao", 214.75, 71],
  ["banco", "postgres-dev", "sa-east-1", "dev", 88.20, 7],
  ["armazenamento", "bucket-assets", "sa-east-1", "producao", 41.30, 82],
  ["armazenamento", "bucket-backup", "us-east-1", "producao", 27.90, 45],
  ["rede", "balanceador", "sa-east-1", "producao", 63.50, 66],
  ["rede", "transferencia-saida", "sa-east-1", "producao", 38.25, 52],
  ["filas", "fila-pedidos", "sa-east-1", "producao", 12.60, 39],
  ["observabilidade", "logs-metricas", "sa-east-1", "producao", 54.10, 74],
];

export function faturaDemoCsv(): string {
  const linhas = ["data,servico,recurso,regiao,ambiente,uso_pct,custo"];
  for (let dia = 1; dia <= 14; dia++) {
    const data = `2026-12-${String(dia).padStart(2, "0")}`;
    const fimDeSemana = dia % 7 === 0 || dia % 7 === 6;
    for (const [servico, recurso, regiao, ambiente, base, uso] of SERVICOS) {
      let custo = base * (fimDeSemana ? 0.82 : 1) * (1 + ((dia * 7 + recurso.length) % 5 - 2) / 100);
      if (recurso === "postgres-prod" && dia === 11) custo = base * 3.4; // pico plantado
      linhas.push(`${data},${servico},${recurso},${regiao},${ambiente},${uso},${custo.toFixed(2)}`);
    }
  }
  return linhas.join("\n") + "\n";
}

export function demoResumo(): Resumo {
  return resumir(lerFatura(faturaDemoCsv()));
}

export function imprimirResumo(r: Resumo): string {
  const pct = (x: number): string => (x * 100).toFixed(1).replace(".", ",") + "%";
  const out: string[] = [];
  out.push(`Período: ${r.inicio} a ${r.fim} (${r.dias} dias)`);
  out.push(`Total: ${reais(r.total)} · média diária ${reais(r.mediaDiaria)} · projeção 30 dias ${reais(r.projecao30d)}`);
  out.push(`Variação 2ª metade vs 1ª: ${r.variacaoMetades >= 0 ? "+" : ""}${pct(r.variacaoMetades)}`);
  out.push("Por serviço:");
  for (const c of r.porServico) out.push(`  ${c.nome.padEnd(16)} ${reais(c.custo).padStart(12)}  ${pct(c.participacao)}`);
  out.push("Por ambiente:");
  for (const c of r.porAmbiente) out.push(`  ${c.nome.padEnd(16)} ${reais(c.custo).padStart(12)}  ${pct(c.participacao)}`);
  out.push("Recursos mais caros:");
  for (const c of r.topRecursos) out.push(`  ${c.nome.padEnd(16)} ${reais(c.custo).padStart(12)}  ${pct(c.participacao)}`);
  out.push(`Custo ocioso (uso < 10%): ${reais(r.custoOcioso)} em ${r.recursosOciosos.join(", ") || "nenhum recurso"}`);
  if (r.anomalias.length) {
    out.push("Anomalias (z >= 2,5 e >50% acima da média do serviço):");
    for (const a of r.anomalias) {
      out.push(`  ${a.data} ${a.servico}: ${reais(a.custo)} contra média de ${reais(a.media)} (z=${a.z.toFixed(2).replace(".", ",")})`);
    }
  } else {
    out.push("Anomalias: nenhuma.");
  }
  return out.join("\n") + "\n";
}

export function rodarDemo(): string {
  return "ARA 728 Custos de Nuvem — demo (fatura fictícia fixa de 14 dias)\n" + imprimirResumo(demoResumo());
}
