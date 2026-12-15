import { createServer, type Server } from "node:http";
import { lerFatura, resumir } from "./custos.ts";
import { demoResumo } from "./demo.ts";
import { paginaHtml } from "./pagina.ts";

export function criarServidor(): Server {
  return createServer((req, res) => {
    const json = (status: number, corpo: unknown): void => {
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(corpo) + "\n");
    };
    if (req.url === "/" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(paginaHtml);
    } else if (req.url === "/api/health") {
      json(200, { status: "ok", agente: "ara728", porta: 7280 });
    } else if (req.url === "/api/demo") {
      json(200, demoResumo());
    } else if (req.url === "/api/analisar" && req.method === "POST") {
      let corpo = "";
      req.on("data", (parte) => { corpo += parte; });
      req.on("end", () => {
        try {
          const pedido = JSON.parse(corpo) as { csv?: string };
          if (!pedido.csv) throw new Error('campo "csv" ausente');
          json(200, resumir(lerFatura(pedido.csv)));
        } catch (e) {
          json(400, { erro: e instanceof Error ? e.message : String(e) });
        }
      });
    } else {
      json(404, { erro: "rota não encontrada" });
    }
  });
}

export function servir(porta: number): void {
  criarServidor().listen(porta, "127.0.0.1", () => {
    console.log(`ARA 728 Custos de Nuvem em http://127.0.0.1:${porta} (Ctrl+C para parar)`);
  });
}
