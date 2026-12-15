// Núcleo do ARA 728 Custos de Nuvem: lê uma fatura CSV exportada de
// qualquer nuvem e responde para onde vai o dinheiro da infra.
// Formato: data,servico,recurso,regiao,ambiente,uso_pct,custo
// (custo em reais, ponto decimal; uso_pct 0–100, pode ficar vazio).

export interface LinhaFatura {
  data: string;
  servico: string;
  recurso: string;
  regiao: string;
  ambiente: string;
  usoPct: number | null;
  custo: number;
}

export interface Compartimento {
  nome: string;
  custo: number;
  participacao: number; // 0–1
  linhas: number;
}

export interface Anomalia {
  data: string;
  servico: string;
  custo: number;
  media: number;
  z: number;
}

export interface Resumo {
  total: number;
  dias: number;
  inicio: string;
  fim: string;
  porServico: Compartimento[];
  porRegiao: Compartimento[];
  porAmbiente: Compartimento[];
  topRecursos: Compartimento[];
  porDia: { data: string; custo: number }[];
  mediaDiaria: number;
  projecao30d: number;
  variacaoMetades: number; // 2ª metade vs 1ª metade do período
  custoOcioso: number; // uso_pct < 10
  recursosOciosos: string[];
  anomalias: Anomalia[];
}

// Parser CSV mínimo com suporte a campos entre aspas e vírgula dentro delas.
export function parseCsv(texto: string): string[][] {
  const linhas: string[][] = [];
  let campo = "";
  let linha: string[] = [];
  let aspas = false;
  const txt = texto.replace(/\r\n/g, "\n");
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (aspas) {
      if (c === '"' && txt[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === ",") { linha.push(campo); campo = ""; }
    else if (c === "\n") { linha.push(campo); campo = ""; linhas.push(linha); linha = []; }
    else campo += c;
  }
  if (campo !== "" || linha.length) { linha.push(campo); linhas.push(linha); }
  return linhas.filter((l) => l.some((c) => c.trim() !== ""));
}

export function lerFatura(texto: string): LinhaFatura[] {
  const linhas = parseCsv(texto);
  if (!linhas.length) throw new Error("fatura vazia");
  const cab = linhas[0].map((c) => c.trim().toLowerCase());
  const idx = (nome: string): number => {
    const i = cab.indexOf(nome);
    if (i < 0) throw new Error(`coluna obrigatória ausente: ${nome}`);
    return i;
  };
  const iData = idx("data"), iServ = idx("servico"), iRec = idx("recurso"),
    iReg = idx("regiao"), iAmb = idx("ambiente"), iCusto = idx("custo");
  const iUso = cab.indexOf("uso_pct");
  const saida: LinhaFatura[] = [];
  for (let n = 1; n < linhas.length; n++) {
    const l = linhas[n];
    const custo = Number((l[iCusto] ?? "").trim());
    if (!Number.isFinite(custo) || custo < 0) {
      throw new Error(`linha ${n + 1}: custo inválido "${l[iCusto]}"`);
    }
    const usoBruto = iUso >= 0 ? (l[iUso] ?? "").trim() : "";
    const uso = usoBruto === "" ? null : Number(usoBruto);
    if (uso !== null && (!Number.isFinite(uso) || uso < 0 || uso > 100)) {
      throw new Error(`linha ${n + 1}: uso_pct inválido "${usoBruto}"`);
    }
    saida.push({
      data: (l[iData] ?? "").trim(),
      servico: (l[iServ] ?? "").trim(),
      recurso: (l[iRec] ?? "").trim(),
      regiao: (l[iReg] ?? "").trim(),
      ambiente: (l[iAmb] ?? "").trim(),
      usoPct: uso,
      custo,
    });
  }
  if (!saida.length) throw new Error("fatura sem linhas de custo");
  return saida;
}

function agrupar(linhas: LinhaFatura[], chave: (l: LinhaFatura) => string, total: number): Compartimento[] {
  const mapa = new Map<string, { custo: number; linhas: number }>();
  for (const l of linhas) {
    const k = chave(l);
    const atual = mapa.get(k) ?? { custo: 0, linhas: 0 };
    atual.custo += l.custo;
    atual.linhas++;
    mapa.set(k, atual);
  }
  return [...mapa.entries()]
    .map(([nome, v]) => ({ nome, custo: v.custo, participacao: total ? v.custo / total : 0, linhas: v.linhas }))
    .sort((a, b) => b.custo - a.custo || a.nome.localeCompare(b.nome));
}

const arred = (x: number): number => Math.round(x * 100) / 100;

export function resumir(linhas: LinhaFatura[]): Resumo {
  const total = linhas.reduce((s, l) => s + l.custo, 0);
  const datas = [...new Set(linhas.map((l) => l.data))].sort();
  const porDia = datas.map((data) => ({
    data,
    custo: arred(linhas.filter((l) => l.data === data).reduce((s, l) => s + l.custo, 0)),
  }));
  const meio = Math.floor(datas.length / 2);
  const somaDatas = (ds: string[]): number =>
    linhas.filter((l) => ds.includes(l.data)).reduce((s, l) => s + l.custo, 0);
  const primeira = somaDatas(datas.slice(0, meio));
  const segunda = somaDatas(datas.slice(meio));
  const ociosas = linhas.filter((l) => l.usoPct !== null && l.usoPct < 10);
  // Anomalia: dia de um serviço com z >= 2,5 sobre a média diária dele
  // e pelo menos 50% acima da média (evita ruído em serviço miúdo).
  const anomalias: Anomalia[] = [];
  for (const servico of new Set(linhas.map((l) => l.servico))) {
    const diarios = datas.map((data) =>
      linhas.filter((l) => l.data === data && l.servico === servico)
        .reduce((s, l) => s + l.custo, 0));
    const media = diarios.reduce((s, v) => s + v, 0) / diarios.length;
    const desvio = Math.sqrt(diarios.reduce((s, v) => s + (v - media) ** 2, 0) / diarios.length);
    if (desvio === 0) continue;
    diarios.forEach((custo, i) => {
      const z = (custo - media) / desvio;
      if (z >= 2.5 && custo > media * 1.5) {
        anomalias.push({ data: datas[i], servico, custo: arred(custo), media: arred(media), z: arred(z) });
      }
    });
  }
  anomalias.sort((a, b) => b.z - a.z);
  const mediaDiaria = datas.length ? total / datas.length : 0;
  return {
    total: arred(total),
    dias: datas.length,
    inicio: datas[0],
    fim: datas[datas.length - 1],
    porServico: agrupar(linhas, (l) => l.servico, total),
    porRegiao: agrupar(linhas, (l) => l.regiao, total),
    porAmbiente: agrupar(linhas, (l) => l.ambiente, total),
    topRecursos: agrupar(linhas, (l) => l.recurso, total).slice(0, 5),
    porDia,
    mediaDiaria: arred(mediaDiaria),
    projecao30d: arred(mediaDiaria * 30),
    variacaoMetades: primeira ? segunda / primeira - 1 : 0,
    custoOcioso: arred(ociosas.reduce((s, l) => s + l.custo, 0)),
    recursosOciosos: [...new Set(ociosas.map((l) => l.recurso))].sort(),
    anomalias,
  };
}

export const reais = (x: number): string =>
  "R$ " + x.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
