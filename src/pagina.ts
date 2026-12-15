// Cofre de moedas: porta redonda com o total e compartimentos por
// serviço com pilhas de moedas proporcionais ao custo.
export const paginaHtml = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ARA 728 Custos de Nuvem — cofre</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:Georgia,'Times New Roman',serif;
background:radial-gradient(900px 600px at 30% 20%,#1d3a2a,#0b1710);color:#f0e2c4;min-height:100vh}
.cofre{max-width:1020px;margin:0 auto;padding:26px 18px 42px}
h1{font-size:30px;margin:0}h1 small{display:block;font-size:15px;color:#9ab8a4;font-style:italic;margin-top:4px}
.corpo{display:grid;grid-template-columns:320px 1fr;gap:26px;margin-top:22px;align-items:start}
@media(max-width:820px){.corpo{grid-template-columns:1fr}}
.porta{width:300px;height:300px;margin:0 auto;border-radius:50%;position:relative;
background:radial-gradient(circle at 38% 32%,#3d6b50,#16301f 68%,#0d2013);
border:14px solid #8a6d2e;box-shadow:inset 0 0 0 6px #5a4517,0 18px 34px #000b;
display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.porta::before{content:"";position:absolute;inset:22px;border-radius:50%;border:3px dashed #c9a22788}
#total{font-size:34px;font-weight:bold;color:#ffeec2}
.porta .rotulo{color:#9ab8a4;font-size:13px;letter-spacing:2px;text-transform:uppercase}
#periodo{color:#d8c491;font-size:14px;margin-top:6px}
.manivela{width:74px;height:74px;border-radius:50%;border:9px solid #c9a227;margin-top:14px;
position:relative;transition:transform 1s}
.manivela::before,.manivela::after{content:"";position:absolute;background:#c9a227;left:50%;top:50%}
.manivela::before{width:64px;height:8px;transform:translate(-50%,-50%)}
.manivela::after{width:8px;height:64px;transform:translate(-50%,-50%)}
.prateleira{background:#10231a;border:3px solid #5a4517;border-radius:8px;padding:16px;
box-shadow:inset 0 0 40px #0008}
.prateleira h2{margin:0 0 12px;font-size:18px;color:#d8c491}
.compartimentos{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.gaveta{background:linear-gradient(#1d3a2a,#122a1d);border:2px solid #8a6d2e;border-radius:6px;
padding:12px;cursor:pointer;text-align:left;color:inherit;font:inherit;width:100%}
.gaveta:hover{border-color:#e8c877}
.gaveta .nome{font-size:15px;color:#d8c491;text-transform:capitalize}
.gaveta .valor{font-size:19px;font-weight:bold;color:#ffeec2;margin:4px 0}
.moedas{display:flex;align-items:flex-end;gap:3px;height:44px;margin-top:8px}
.moeda{width:22px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe9a8,#b8912e);
border:1px solid #6e5320}
#detalhe{margin-top:16px;background:#f6ecd2;color:#2c2412;border-radius:4px;padding:16px 18px;
white-space:pre-wrap;font-size:15px;line-height:1.55;box-shadow:0 10px 22px #0009}
textarea{width:100%;min-height:110px;font-family:ui-monospace,monospace;font-size:12.5px;
background:#0b1710;color:#cfe6d4;border:1px solid #3d6b50;border-radius:5px;padding:10px}
button.acao{margin-top:10px;padding:11px 22px;font:inherit;font-size:16px;cursor:pointer;
background:linear-gradient(#c9a227,#8a6d2e);color:#241a05;border:1px solid #5a4517;border-radius:5px}
footer{color:#6f8f7c;font-size:13px;text-align:center;margin-top:24px}
</style></head><body><div class="cofre">
<h1>ARA 728 · Custos de Nuvem<small>cofre de moedas — para onde vai o dinheiro da infra, sem sair da máquina</small></h1>
<div class="corpo">
 <div><div class="porta">
   <div class="rotulo">total no cofre</div><div id="total">—</div>
   <div id="periodo">carregando a demo…</div><div class="manivela" id="manivela"></div>
 </div>
 <p style="text-align:center;color:#9ab8a4;font-size:14px" id="projecao"></p></div>
 <section class="prateleira"><h2>Compartimentos por serviço (clique numa gaveta)</h2>
  <div class="compartimentos" id="gavetas"></div>
  <div id="detalhe">…</div>
 </section>
</div>
<section class="prateleira" style="margin-top:22px"><h2>Contar outra fatura</h2>
 <p style="color:#9ab8a4;font-size:14px;margin:0 0 8px">Cole um CSV <code>data,servico,recurso,regiao,ambiente,uso_pct,custo</code>:</p>
 <textarea id="csv" placeholder="data,servico,recurso,regiao,ambiente,uso_pct,custo"></textarea>
 <button class="acao" id="contar">Abrir o cofre com esta fatura</button>
</section>
<footer>Local e privado · 127.0.0.1:7280 · nenhuma fatura sai desta máquina</footer>
</div>
<script>
const $=id=>document.getElementById(id);
const reais=x=>'R$ '+x.toFixed(2).replace('.',',');
const pct=x=>(x*100).toFixed(1).replace('.',',')+'%';
let atual=null;
function mostrar(r){
  atual=r;
  $('total').textContent=reais(r.total);
  $('periodo').textContent=r.inicio+' a '+r.fim+' · '+r.dias+' dias';
  $('projecao').textContent='média diária '+reais(r.mediaDiaria)+' · projeção 30 dias '+reais(r.projecao30d);
  $('manivela').style.transform='rotate('+(r.total%360)+'deg)';
  const max=Math.max(...r.porServico.map(c=>c.custo));
  $('gavetas').innerHTML=r.porServico.map((c,i)=>{
    const pilha=Math.max(1,Math.round(c.custo/max*5));
    let moedas='';
    for(let m=0;m<pilha;m++) moedas+='<span class="moeda" style="height:'+(18+m*6)+'px"></span>';
    return '<button class="gaveta" data-i="'+i+'"><div class="nome">'+c.nome+'</div>'+
      '<div class="valor">'+reais(c.custo)+'</div><div>'+pct(c.participacao)+' do total</div>'+
      '<div class="moedas">'+moedas+'</div></button>';
  }).join('');
  document.querySelectorAll('.gaveta').forEach(g=>g.addEventListener('click',()=>{
    const c=r.porServico[+g.dataset.i];
    $('detalhe').textContent='Compartimento '+c.nome+': '+reais(c.custo)+' ('+pct(c.participacao)+
      '), '+c.linhas+' linhas de fatura no período.';
  }));
  let txt='Recursos mais caros: '+r.topRecursos.map(c=>c.nome+' '+reais(c.custo)).join(' · ')+'\\n'+
    'Por ambiente: '+r.porAmbiente.map(c=>c.nome+' '+reais(c.custo)+' ('+pct(c.participacao)+')').join(' · ')+'\\n'+
    'Custo ocioso (uso < 10%): '+reais(r.custoOcioso)+' em '+(r.recursosOciosos.join(', ')||'nenhum recurso')+'\\n'+
    'Variação 2ª metade vs 1ª: '+(r.variacaoMetades>=0?'+':'')+pct(r.variacaoMetades);
  if(r.anomalias.length) txt+='\\nAnomalias: '+r.anomalias.map(a=>a.data+' '+a.servico+' '+reais(a.custo)+
    ' (média '+reais(a.media)+', z='+a.z.toFixed(2).replace('.',',')+')').join('; ');
  $('detalhe').textContent=txt;
}
$('contar').addEventListener('click',async()=>{
  const resp=await fetch('/api/analisar',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({csv:$('csv').value})});
  const dados=await resp.json();
  if(!resp.ok){$('detalhe').textContent='Erro: '+(dados.erro||resp.status);return;}
  mostrar(dados);
});
fetch('/api/demo').then(r=>r.json()).then(mostrar);
</script></body></html>
`;
