# ARA 728 · Custos de Nuvem

![demo](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="logo: porta redonda de cofre com moeda">

**Para onde vai o dinheiro da infra — contado moeda a moeda, no seu cofre local.**

Ferramenta local e privada (TypeScript no Node 22+, zero dependências)
que lê uma fatura CSV exportada de qualquer nuvem e responde: quanto
cada serviço custa, o que está ocioso, onde houve pico e quanto o mês
vai custar se nada mudar. Nenhuma fatura sai da sua máquina.

## O que faz

- **Compartimentos**: total por serviço, região, ambiente e os 5
  recursos mais caros, com participação percentual.
- **Custo ocioso**: soma tudo que roda com `uso_pct < 10` e lista os
  recursos — na demo, são os dois ambientes de dev esquecidos ligados.
- **Anomalias**: dia de um serviço com z ≥ 2,5 sobre a média diária dele
  e mais de 50% acima da média (pico de verdade, não ruído).
- **Tendência e projeção**: variação da 2ª metade do período contra a
  1ª, média diária e projeção de 30 dias.
- **Parser CSV de verdade**: campos entre aspas, vírgula dentro do
  campo, validação de colunas/custo/uso com linha do erro.

Formato da fatura: `data,servico,recurso,regiao,ambiente,uso_pct,custo`
(custo em reais com ponto decimal; `uso_pct` pode ficar vazio).

## Demo (valores reais, determinística e offline)

```console
$ ./bin/ara728 demo
ARA 728 Custos de Nuvem — demo (fatura fictícia fixa de 14 dias)
Período: 2026-12-01 a 2026-12-14 (14 dias)
Total: R$ 13.822,99 · média diária R$ 987,36 · projeção 30 dias R$ 29.620,69
Variação 2ª metade vs 1ª: +7,8%
Por serviço:
  computacao        R$ 6.126,97  44,3%
  banco             R$ 4.541,11  32,9%
  rede              R$ 1.351,15  9,8%
  armazenamento       R$ 918,42  6,6%
  observabilidade     R$ 718,00  5,2%
  filas               R$ 167,34  1,2%
Custo ocioso (uso < 10%): R$ 2.447,75 em postgres-dev, worker-dev
Anomalias (z >= 2,5 e >50% acima da média do serviço):
  2026-12-11 banco: R$ 820,11 contra média de R$ 324,36 (z=3,55)
```

![print do cofre](assets/print.png)

![gráfico por serviço e por dia](assets/grafico.svg)

## Como rodar

Requer Node 22+ (type stripping nativo, sem build nem `npm install`).

```bash
./bin/ara728 demo
./bin/ara728 analisar exemplo/fatura.csv
./bin/ara728 exemplo > minha-fatura.csv   # a fatura da demo, para editar
./bin/ara728 grafico assets/grafico.svg
./bin/ara728 serve                        # http://127.0.0.1:7280
```

## Interface web

Um **cofre de moedas**: a porta redonda mostra o total e a manivela
gira conforme o valor; cada serviço é uma gaveta-compartimento com
pilha de moedas proporcional ao custo — clique para inspecionar.
Cole outra fatura CSV e conte na hora.

## API JSON (só localhost)

- `GET /api/health` → `{"status":"ok","agente":"ara728","porta":7280}`
- `GET /api/demo` → resumo da demo em JSON
- `POST /api/analisar` com `{"csv":"data,servico,..."}`

## Testes

```bash
make test    # node --test tests/*.test.ts (parser, núcleo, gráfico, servidor)
make check   # testes + gráfico e exemplo byte a byte + demo
```

## Privacidade

Tudo local, só em `127.0.0.1:7280`, sem rede externa e sem
dependências. Sua fatura de nuvem é assunto seu.

## Licença

MIT — veja [LICENSE](LICENSE).
