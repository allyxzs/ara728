import { reais, type Resumo } from "./custos.ts";

// SVG determinístico: compartimentos por serviço + custo por dia.
export function graficoSvg(r: Resumo): string {
  const cores = ["#c9a227", "#2e6b4f", "#7a4a21", "#33526e", "#6e3350", "#4a5d23", "#8a6d3b"];
  const maxServico = Math.max(...r.porServico.map((c) => c.custo));
  const maxDia = Math.max(...r.porDia.map((d) => d.custo));
  const partes: string[] = [];
  partes.push(`<svg xmlns="http://www.w3.org/2000/svg" width="820" height="460" viewBox="0 0 820 460">`);
  partes.push(`<rect width="820" height="460" fill="#12241b"/>`);
  partes.push(`<text x="36" y="44" font-family="Georgia,serif" font-size="25" fill="#f0e2c4">ARA 728 Custos de Nuvem — ${reais(r.total)} em ${r.dias} dias</text>`);
  r.porServico.forEach((c, i) => {
    const y = 76 + i * 34;
    const largura = (c.custo / maxServico) * 430;
    partes.push(`<text x="36" y="${y + 17}" font-family="Georgia,serif" font-size="16" fill="#d8c491">${c.nome}</text>`);
    partes.push(`<rect x="210" y="${y}" width="${largura.toFixed(1)}" height="22" fill="${cores[i % cores.length]}"/>`);
    partes.push(`<text x="${(222 + largura).toFixed(1)}" y="${y + 17}" font-family="Georgia,serif" font-size="15" fill="#f0e2c4">${reais(c.custo)} (${(c.participacao * 100).toFixed(1).replace(".", ",")}%)</text>`);
  });
  const baseY = 76 + r.porServico.length * 34 + 58;
  partes.push(`<text x="36" y="${baseY - 14}" font-family="Georgia,serif" font-size="16" fill="#d8c491">custo por dia</text>`);
  const larguraBarra = 720 / r.porDia.length;
  r.porDia.forEach((d, i) => {
    const h = (d.custo / maxDia) * 72;
    const cor = d.custo === maxDia ? "#b3402e" : "#c9a227";
    partes.push(`<rect x="${(40 + i * larguraBarra).toFixed(1)}" y="${(baseY + 72 - h).toFixed(1)}" width="${(larguraBarra - 6).toFixed(1)}" height="${h.toFixed(1)}" fill="${cor}"/>`);
  });
  partes.push(`<text x="36" y="446" font-family="Georgia,serif" font-size="15" fill="#9ab8a4">ocioso ${reais(r.custoOcioso)} · projeção 30 dias ${reais(r.projecao30d)}</text>`);
  partes.push(`</svg>`);
  return partes.join("\n") + "\n";
}
