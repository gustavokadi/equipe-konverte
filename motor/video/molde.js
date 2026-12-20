#!/usr/bin/env node
// Monta um Reel 1080x1920 a partir de um roteiro.json: voz local, cenas animadas e legenda.
// Uso: node motor/video/molde.js <roteiro.json> [--rosto]
//        rascunho com a voz do Mac; --rosto deixa o espaço do rosto embaixo
//      node motor/video/molde.js <roteiro.json> --gravacao avatar.mp4 --tempos tempos.json [--so-voz]
//        usa a voz da gravação; cada cena segue o "layout" do roteiro (avatar, dividido ou cheio)
//        --so-voz: mesma voz, sem mostrar o rosto
//      tempos.json sai de motor/video/alinhar-voz.py
const fs = require('fs');
const path = require('path');
const { execFileSync, spawn } = require('child_process');
const { pathToFileURL } = require('url');
const { abrirNavegador } = require('../render-engine');

const args = process.argv.slice(2);
const arquivo = path.resolve(args[0] || '');
const opcao = (nome) => (args.includes(nome) ? args[args.indexOf(nome) + 1] : null);
const gravacao = opcao('--gravacao') && path.resolve(opcao('--gravacao'));
const soVoz = args.includes('--so-voz');
const comRosto = args.includes('--rosto');
const roteiro = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
const pasta = path.dirname(arquivo);
const tmp = path.join(pasta, '_tmp');
fs.mkdirSync(tmp, { recursive: true });

const FPS = 30;
const PAUSA = 0.18;
const roda = (cmd, a) => execFileSync(cmd, a, { encoding: 'utf8' });
const duracao = (f) => Number(roda('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));

// 1. Áudio e tempo de cada cena
let cenas, total, audio, palavras = null, quadrosRosto = null;
if (gravacao) {
  const tempos = JSON.parse(fs.readFileSync(path.resolve(opcao('--tempos')), 'utf8'));
  total = duracao(gravacao);
  audio = gravacao;
  palavras = tempos.palavras;
  cenas = roteiro.cenas.map((c, i) => ({ ...c, layout: soVoz ? 'cheio' : c.layout || 'dividido', inicio: tempos.cenas[i], duracao: (tempos.cenas[i + 1] ?? total) - tempos.cenas[i] }));
  if (!soVoz) {
    quadrosRosto = path.join(tmp, 'rosto');
    fs.mkdirSync(quadrosRosto, { recursive: true });
    roda('ffmpeg', ['-v', 'error', '-y', '-i', gravacao, '-vf', `fps=${FPS},scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920`, '-q:v', '3', path.join(quadrosRosto, '%05d.jpg')]);
  }
} else {
  // voz do macOS, local e provisória
  let t = 0;
  const lista = [];
  cenas = roteiro.cenas.map((cena, i) => {
    const aiff = path.join(tmp, `c${i}.aiff`);
    const wav = path.join(tmp, `c${i}.wav`);
    roda('say', ['-v', roteiro.voz, '-r', String(roteiro.velocidade), '-o', aiff, cena.fala]);
    roda('ffmpeg', ['-v', 'error', '-y', '-i', aiff, '-af', `apad=pad_dur=${PAUSA}`, '-ar', '48000', '-ac', '1', wav]);
    const d = duracao(wav);
    lista.push(`file '${wav.replace(/'/g, "'\\''")}'`);
    const item = { ...cena, layout: comRosto ? 'dividido' : 'cheio', inicio: t, duracao: d };
    t += d;
    return item;
  });
  total = t;
  fs.writeFileSync(path.join(tmp, 'lista.txt'), lista.join('\n'));
  audio = path.join(pasta, 'narracao.wav');
  roda('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'lista.txt'), '-c', 'copy', audio]);
}

// 2. Página animada: render(t) desenha o quadro do segundo t
const fonte = (f) => pathToFileURL(path.join(__dirname, '..', 'fontes', f)).href;
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:M;src:url('${fonte('Montserrat-Black.ttf')}')}
@font-face{font-family:I;src:url('${fonte('Inter-Bold.ttf')}')}
@font-face{font-family:C;src:url('${fonte('CourierPrime-Bold.ttf')}')}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1920px;background:#0b0b0b;color:#fff;font-family:I;overflow:hidden;position:relative}
#grade{position:absolute;inset:0;background-image:linear-gradient(#ffffff0d 2px,transparent 2px),linear-gradient(90deg,#ffffff0d 2px,transparent 2px);background-size:72px 72px}
#palco{position:absolute;left:0;width:1080px;height:700px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;text-align:center;padding:0 70px;z-index:2}
#marca{position:absolute;width:100%;text-align:center;font:32px C;color:#9a9a9a;z-index:2}
.cheio #palco{top:400px;transform:scale(1.1)}.cheio #marca{top:200px}.cheio #legenda{top:1280px;height:180px}.cheio #rosto{display:none}
.dividido #palco{top:112px;transform-origin:50% 0;transform:scale(.93)}.dividido #marca{top:34px}.dividido #legenda{top:840px;height:112px}
.dividido #rosto{top:960px;height:960px;border-top:8px solid #ffd400}.dividido #rosto img{top:-${roteiro.corteRosto ?? 640}px}
.avatar #palco{top:130px;justify-content:flex-start;transform-origin:50% 0;transform:scale(.9);filter:drop-shadow(0 6px 18px #000a)}.avatar #marca{top:60px;color:#fff}.avatar #legenda{top:1420px;height:180px}
.avatar #rosto{top:0;height:1920px}.avatar #rosto img{top:0}
.avatar #sombra{display:block}
#sombra{display:none;position:absolute;left:0;top:0;width:1080px;height:900px;background:linear-gradient(#000e 35%,#0000);z-index:1}
#barra{position:absolute;top:0;left:0;height:12px;background:#ffd400}
h1{font:86px/1.04 M;text-transform:uppercase}
h1 em{display:block;font-style:normal;color:#ffd400}
.num{width:130px;height:130px;border-radius:30px;background:#ffd400;color:#0b0b0b;font:80px/130px M}
.cartao{width:100%;border-radius:34px;padding:36px 40px;font:50px/1.25 I;text-align:left;position:relative}
.cartao small{display:block;font:28px C;margin-bottom:12px;letter-spacing:2px}
.antes{background:#2a1214;border:4px solid #ff5a5f;color:#ffd9da}.antes small{color:#ff5a5f}
.depois{background:#10261a;border:4px solid #33d17a;color:#dcffe9}.depois small{color:#33d17a}
.risco{position:absolute;left:36px;top:60%;height:7px;background:#ff5a5f;border-radius:4px}
.branco{background:#fff;color:#111}.branco small{color:#777}
.item{width:100%;background:#fff;color:#111;border-radius:999px;padding:34px;font:56px M}
.grande{font:150px/1 M;color:#0b0b0b;background:#ffd400;border-radius:36px;padding:30px 60px}
#legenda{position:absolute;left:50px;right:50px;display:flex;align-items:center;justify-content:center;z-index:3}
#legenda div{display:flex;gap:16px;flex-wrap:wrap;justify-content:center;background:#000000e6;border-radius:22px;padding:18px 28px;font:46px/1.15 M;text-transform:uppercase}
#legenda b{color:#ffd400;font-weight:normal}
#rosto{position:absolute;left:0;width:1080px;overflow:hidden;background:#1b1b1f;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:30px;color:#777;font:42px C}
#rosto img{position:absolute;left:0;width:1080px;height:1920px}
#rosto i{display:block;width:250px;height:250px;border-radius:50%;background:#33333a}
#rosto u{display:block;width:520px;height:330px;border-radius:260px 260px 0 0;background:#33333a;text-decoration:none}
</style>
<div id="grade"></div><div id="barra"></div><div id="marca">${roteiro.marca}</div><div id="palco"></div><div id="legenda"></div>
<div id="sombra"></div><div id="rosto">${quadrosRosto ? '<img id="quadro">' : '<i></i><span>seu rosto aqui</span><u></u>'}</div>
<script>
const cenas=${JSON.stringify(cenas)}, total=${total}, palavras=${JSON.stringify(palavras)};
const e=(s)=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const suave=(x)=>{x=Math.max(0,Math.min(1,x));return 1-Math.pow(1-x,3)};
// cada elemento entra no instante "a" (fração da cena)
const el=(a,h)=>'<div class="entra" data-a="'+a+'" style="width:100%;display:flex;justify-content:center">'+h+'</div>';
function montar(c){
  if(c.tipo==='gancho') return el(0,'<h1>'+e(c.titulo)+'<em>'+e(c.destaque)+'</em></h1>')+el(.25,'<div class="cartao antes"><small>'+e(c.rotulo||'EXEMPLO')+'</small>'+e(c.exemplo)+'</div>');
  if(c.tipo==='fonte') return el(0,'<div class="cartao branco"><small>'+e(c.rotulo||'FONTE')+'</small><span style="font:66px M">'+e(c.titulo)+'</span></div>')+el(.5,'<h1><em>'+e(c.destaque)+'</em></h1>');
  if(c.tipo==='sinal') return el(0,'<div class="num">'+c.numero+'</div>')+el(.05,'<h1 style="font-size:66px">'+e(c.titulo)+'</h1>')+el(.18,'<div class="cartao antes"><small>'+e(c.rotuloAntes||'ANTES')+'</small>'+e(c.antes)+'<span class="risco" data-r="1"></span></div>')+el(.62,'<div class="cartao depois"><small>'+e(c.rotuloDepois||'DEPOIS')+'</small>'+e(c.depois)+'</div>');
  if(c.tipo==='dica') return el(0,'<h1 style="font-size:72px">'+e(c.titulo)+'</h1>')+c.itens.map((x,i)=>el(.4+i*.28,'<div class="item">'+e(x)+'</div>')).join('');
  return el(0,'<h1>'+e(c.titulo)+'</h1>')+el(.15,'<div class="grande">'+e(c.destaque)+'</div>')+el(.45,'<div class="cartao branco"><small>'+e(c.rotulo||'NOS COMENTÁRIOS')+'</small>'+e(c.destaque)+'</div>');
}
// legenda em blocos de até 3 palavras ou 20 letras; com gravação, usa o tempo real de cada palavra
const blocos=[];
cenas.forEach((c,n)=>{
  const lista=palavras?palavras.filter(p=>p.cena===n):c.legenda.split(' ').map(w=>({w}));
  if(!palavras){const chars=c.legenda.length; let t=c.inicio; const util=c.duracao-${PAUSA}; lista.forEach(p=>{p.i=t; t+=util*(p.w.length+1)/(chars+1);});}
  const g=[[]]; lista.forEach(p=>{const u=g[g.length-1]; if(u.length&&(u.length>=3||(u.map(x=>x.w).join(' ')+' '+p.w).length>20)) g.push([p]); else u.push(p);});
  g.forEach(w=>blocos.push({ini:w[0].i,w}));
});
let atual=-1;
window.render=async(t)=>{
  let i=cenas.findIndex(c=>t<c.inicio+c.duracao); if(i<0)i=cenas.length-1;
  const c=cenas[i], palco=document.getElementById('palco');
  if(i!==atual){palco.innerHTML=montar(c);document.body.className=c.layout;atual=i;}
  const img=document.getElementById('quadro');
  if(img){const src='rosto/'+String(Math.min(${quadrosRosto ? fs.readdirSync(quadrosRosto).length : 1},Math.floor(t*${FPS})+1)).padStart(5,'0')+'.jpg'; if(img.getAttribute('src')!==src){img.src=src; await img.decode();}}
  const f=(t-c.inicio)/c.duracao;
  palco.querySelectorAll('.entra').forEach(n=>{const k=suave((f-n.dataset.a)*c.duracao/0.3);n.style.opacity=k;n.style.transform='translateY('+(1-k)*50+'px) scale('+(0.94+0.06*k)+')';});
  palco.querySelectorAll('[data-r]').forEach(n=>{n.style.width='calc((100% - 72px) * '+suave((f-.45)*c.duracao/0.5)+')';});
  const b=blocos.filter(b=>t>=b.ini).pop();
  if(b){const ativo=Math.max(0,b.w.filter(p=>t>=p.i).length-1);
    document.getElementById('legenda').innerHTML='<div>'+b.w.map((p,j)=>j===ativo?'<b>'+e(p.w)+'</b>':'<span>'+e(p.w)+'</span>').join('')+'</div>';}
  document.getElementById('barra').style.width=(t/total*100)+'%';
  document.getElementById('grade').style.backgroundPosition='0 '+(t*14)+'px';
};
</script>`;
const pagina = path.join(tmp, 'pagina.html');
fs.writeFileSync(pagina, html);

// 3. Quadro a quadro direto para o ffmpeg
(async () => {
  const nome = gravacao ? (soVoz ? 'video-sua-voz-sem-rosto.mp4' : 'video-com-avatar.mp4') : comRosto ? 'video-com-espaco-rosto.mp4' : 'video-sem-rosto.mp4';
  const saida = path.join(pasta, nome);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', 'pipe:0', '-i', audio, '-map', '0:v', '-map', '1:a', '-r', String(FPS), '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '48000', '-b:a', '160k', '-af', 'loudnorm=I=-15:TP=-1.5', '-t', total.toFixed(3), '-movflags', '+faststart', saida], { stdio: ['pipe', 'inherit', 'inherit'] });
  const fim = new Promise((ok, erro) => ff.on('close', (c) => (c === 0 ? ok() : erro(new Error(`ffmpeg saiu com ${c}`)))));
  const browser = await abrirNavegador();
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920 });
    await page.goto(pathToFileURL(pagina).href, { waitUntil: 'load' });
    await page.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())));
    const quadros = Math.ceil(total * FPS);
    for (let q = 0; q < quadros; q++) {
      await page.evaluate((s) => window.render(s), q / FPS);
      const img = await page.screenshot({ type: 'jpeg', quality: 90 });
      if (!ff.stdin.write(img)) await new Promise((ok) => ff.stdin.once('drain', ok));
    }
  } finally {
    await browser.close();
    ff.stdin.end();
  }
  await fim;
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`ok ${saida} (${total.toFixed(1)} s)`);
})().catch((erro) => {
  console.error(erro.message);
  process.exit(1);
});
