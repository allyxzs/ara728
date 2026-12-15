import { readFileSync, writeFileSync } from "node:fs";
import { lerFatura, resumir } from "./custos.ts";
import { demoResumo, faturaDemoCsv, imprimirResumo, rodarDemo } from "./demo.ts";
import { graficoSvg } from "./grafico.ts";
import { servir } from "./servidor.ts";

const AJUDA = `ARA 728 Custos de Nuvem — para onde vai o dinheiro da infra (local e privado)

Uso: ara728 <comando> [opções]

Comandos:
  demo                      fatura fictícia fixa de 14 dias (offline)
  grafico [arquivo]         SVG por serviço/dia (padrão: stdout)
  serve [--porta 7280]      interface web em 127.0.0.1
  analisar <fatura.csv>     resume uma fatura data,servico,recurso,regiao,ambiente,uso_pct,custo
  exemplo                   imprime a fatura CSV da demo
  --version | --help
`;

export function main(args: string[]): number {
  const [comando, ...resto] = args;
  try {
    switch (comando) {
      case undefined:
      case "--help":
      case "-h":
      case "help":
        process.stdout.write(AJUDA);
        return 0;
      case "--version":
      case "version":
        console.log("ara728 1.0.0");
        return 0;
      case "demo":
        process.stdout.write(rodarDemo());
        return 0;
      case "exemplo":
        process.stdout.write(faturaDemoCsv());
        return 0;
      case "grafico": {
        const svg = graficoSvg(demoResumo());
        if (resto[0]) {
          writeFileSync(resto[0], svg);
          console.log(`gráfico escrito em ${resto[0]}`);
        } else process.stdout.write(svg);
        return 0;
      }
      case "analisar": {
        if (!resto[0]) {
          console.error("uso: ara728 analisar <fatura.csv>");
          return 2;
        }
        const resumo = resumir(lerFatura(readFileSync(resto[0], "utf-8")));
        process.stdout.write(imprimirResumo(resumo));
        return 0;
      }
      case "serve": {
        const i = resto.indexOf("--porta");
        servir(i >= 0 ? Number(resto[i + 1]) : 7280);
        return 0;
      }
      default:
        console.error(`comando desconhecido: ${comando}\n\n${AJUDA}`);
        return 2;
    }
  } catch (e) {
    console.error("erro:", e instanceof Error ? e.message : String(e));
    return 1;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = main(process.argv.slice(2));
}
