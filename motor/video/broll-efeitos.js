#!/usr/bin/env node
/**
 * B-roll com texto fixo . ffmpeg local, sem API paga. Precisa de python3 com Pillow (pip install pillow).
 * TOPO: hook + ganho + continuação (um bloco, fixo, tamanho padrão). BAIXO: "Leia a legenda".
 * Sem zoom, sem pulo e sem troca de frase. O que muda de um modelo para outro: fonte, cor do destaque e efeito
 * de entrada (fade, palavra por palavra ou digitando (clique só com --clique)). Tudo fica gravado no vídeo, e a música entra por cima no Edits.
 * Roleta: o post N usa o vídeo ((N-1) mod total). Modelo do arquivo em `guias/video.md`.
 *
 * Uso:
 *   node motor/video/broll-efeitos.js --spec clientes/<slug>/conteudo/broll/semana.json --post 1 \
 *     [--estilo A|B|C|D] [--efeito fade|palavra|digitar] [--audio mudo|manter] [--duracao 9.5] [--zoom 0.03] [--saida pasta] [--sufixo x]
 *   node motor/video/broll-efeitos.js --spec ... --todos
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const RAIZ = path.resolve(__dirname, '..', '..');
const F = (n) => path.join(RAIZ, 'motor', 'fontes', n);
const ESTILOS = {
  A: { nome: 'Poppins Bold, destaque amarelo, aparece em fade', fonte: F('Poppins-Bold.ttf'), destaque: '0xFFD400', efeito: 'fade', top: 72, cta: 54 },
  B: { nome: 'Montserrat Black, destaque ciano, palavra por palavra', fonte: F('Montserrat-Black.ttf'), destaque: '0x19E3FF', efeito: 'palavra', top: 64, cta: 50 },
  C: { nome: 'Courier Prime Bold, destaque amarelo, digitando (clique só com --clique)', fonte: F('CourierPrime-Bold.ttf'), destaque: '0xFFD400', efeito: 'digitar', top: 66, cta: 54 },
  D: { nome: 'Poppins SemiBold, sem destaque, fade (o mais parecido com o Edits)', fonte: F('Poppins-SemiBold.ttf'), destaque: 'white', efeito: 'fade', top: 72, cta: 54 },
};

function args() {
  const o = {};
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith('--')) o[a[i].slice(2)] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true;
  }
  return o;
}
function run(cmd, a, input) {
  const r = spawnSync(cmd, a, { encoding: 'utf8', input });
  if (r.status !== 0) throw new Error(`${cmd} falhou\n${(r.stderr || '').split('\n').slice(-25).join('\n')}`);
  return r.stdout;
}

const PY = `
import sys,json
from PIL import ImageFont
d=json.load(sys.stdin)
out=[]
for it in d['items']:
    f=ImageFont.truetype(d['font'],it['size'])
    lines=[]
    for seg in it['text'].split('\\n'):
        cur=[]
        for x in seg.split():
            if cur and f.getlength(' '.join(cur+[x]))>d['maxw']:
                lines.append(cur);cur=[x]
            else: cur.append(x)
        if cur: lines.append(cur)
    res=[]
    for ln in lines:
        offs=[f.getlength(' '.join(ln[:i])+(' ' if i else '')) for i in range(len(ln))]
        res.append({'words':ln,'offs':offs,'w':f.getlength(' '.join(ln))})
    out.append(res)
print(json.dumps(out))
`;
function layout(fonte, maxw, items) {
  return JSON.parse(run('python3', ['-c', PY], JSON.stringify({ font: fonte, maxw, items })));
}
const norm = (s) => s.toLowerCase().replace(/[.,!?:;]/g, '');
function marcarDestaque(texto, destaque) {
  const ws = texto.split(/\s+/).map(norm);
  const alvo = String(destaque || '').split(/\s+/).filter(Boolean).map(norm);
  const marca = new Set();
  if (!alvo.length) return marca;
  for (let i = 0; i + alvo.length <= ws.length; i++) {
    if (alvo.every((w, k) => ws[i + k] === w)) { alvo.forEach((_, k) => marca.add(i + k)); break; }
  }
  return marca;
}

function montar(spec, n, o) {
  const est = ESTILOS[o.estilo || 'A'];
  if (!est) throw new Error('estilo deve ser A, B, C ou D');
  const efeito = o.efeito || est.efeito;
  const post = spec.posts[n - 1];
  if (!post) throw new Error(`post ${n} não existe`);
  const entrada = path.resolve(RAIZ, spec.videos[(n - 1) % spec.videos.length]);
  const D = Number(o.duracao || spec.duracao || 9.5);
  const YTOP = Number(spec.yTopo || 270);
  const YCTA = Number(spec.yCta || 1440);
  const tC = D - Number(spec.tempoCta || 2.4);
  const DT = 0.055;
  const CX = 540;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bre-'));
  const ff = [];
  const janelas = [];
  let k = 0;
  const arq = (txt) => { const p = path.join(tmp, `t${k++}.txt`); fs.writeFileSync(p, txt, 'utf8'); return p; };
  const base = (cor, ws, we, y, x, tam, txt, alpha) =>
    `drawtext=fontfile='${est.fonte}':textfile='${arq(txt)}':fontsize=${tam}:fontcolor=${cor}:` +
    `borderw=3:bordercolor=0x000000@0.45:shadowx=0:shadowy=4:shadowcolor=0x000000@0.5:x=${x.toFixed(1)}:y=${y}` +
    (alpha ? `:alpha='${alpha}'` : '') + `:enable='between(t,${ws.toFixed(3)},${we.toFixed(3)})'`;

  // desenha um trecho (varias linhas centralizadas) a partir de t0. devolve o tempo em que termina de aparecer.
  function trecho(texto, destaque, tam, yTop, t0, lay) {
    const marca = marcarDestaque(texto, destaque);
    const lh = Math.round(tam * 1.2);
    let idx = 0, chars = 0, tFim = t0;
    lay.forEach((ln, li) => {
      const yc = yTop + li * lh + lh / 2;
      const yExp = `${(yc + tam * 0.3).toFixed(1)}-ascent`;
      ln.words.forEach((w, wi) => {
        const cor = marca.has(idx) ? est.destaque : 'white';
        const x = CX - ln.w / 2 + ln.offs[wi];
        let ws;
        if (efeito === 'digitar') {
          ws = t0 + chars * DT;
          for (let j = 1; j < w.length; j++) {
            ff.push(base(cor, ws + (j - 1) * DT, ws + j * DT, yExp, x, tam, w.slice(0, j)));
          }
          const wf = ws + (w.length - 1) * DT;
          ff.push(base(cor, wf, D, yExp, x, tam, w));
          chars += w.length + 1;
          tFim = ws + w.length * DT;
        } else if (efeito === 'palavra') {
          ws = t0 + idx * 0.2;
          ff.push(base(cor, ws, D, yExp, x, tam, w, `min(1,(t-${ws.toFixed(3)})/0.08)`));
          tFim = ws + 0.2;
        } else {
          ws = t0;
          ff.push(base(cor, ws, D, yExp, x, tam, w, `min(1,(t-${ws.toFixed(3)})/0.35)`));
          tFim = t0 + 0.35;
        }
        idx++;
      });
    });
    if (efeito === 'digitar' && o.clique) janelas.push([t0, t0 + chars * DT]);
    return { fim: tFim, altura: lay.length * lh };
  }

  // TOPO: hook, ganho e (se houver) continuação, num bloco só, fixo até o fim
  const cont = post.continuacao || (post.linhas && post.linhas[0] && post.linhas[0].texto) || '';
  const contD = post.continuacaoDestaque || (post.linhas && post.linhas[0] && post.linhas[0].destaque) || '';
  // padrão: uma frase só (gancho + ganho), depois "Leia na legenda" embaixo
  const textoUsado = (post.textos && post.textos[o.estilo || 'A']) || post.texto;
  const segs = textoUsado
    ? [{ t: textoUsado, d: post.textoDestaque }]
    : [{ t: post.hook, d: post.hookDestaque }, { t: post.ganho, d: post.ganhoDestaque }];
  if (!textoUsado && cont && o.continuacao) segs.push({ t: cont, d: contD });
  const lays = layout(est.fonte, 940, [...segs.map((x) => ({ text: x.t, size: est.top })), { text: post.cta || 'Leia na legenda', size: est.cta }]);
  if (lays[0].length > 3) console.warn(`Aviso: o texto tem ${lays[0].length} linhas e pode chegar no rosto. Encurte (máx. 3 linhas).`);
  let y = YTOP, t = 0.25;
  segs.forEach((sg, i) => {
    const r = trecho(sg.t, sg.d, est.top, y, t, lays[i]);
    y += r.altura;
    t = r.fim + 0.45;
  });
  // BAIXO: Leia a legenda
  const lc = lays[segs.length];
  const tamC = est.cta;
  const tIni = Math.max(tC, t);
  trecho(post.cta || 'Leia na legenda', '', tamC, YCTA, tIni, lc);

  const zoom = Number(o.zoom || 0);
  const vf = `[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1` +
    (zoom ? `,scale=w='1080*(1+${zoom}*t/${D})':h='1920*(1+${zoom}*t/${D})':eval=frame,crop=1080:1920` : '') +
    `,fps=30,${ff.join(',')}[vout]`;
  const grafo = [vf];
  const manter = o.audio === 'manter';
  const temClique = janelas.length > 0 && !!o.clique;
  if (temClique) {
    const W = janelas.map(([a, b]) => `between(t,${a.toFixed(3)},${b.toFixed(3)})`).join('+');
    const e = `(${W})*lt(mod(t,${DT}),0.011)*(random(0)*2-1)*exp(-mod(t,${DT})*320)*0.9`;
    grafo.push(`aevalsrc='${e}|${e}':d=${D}:s=44100,highpass=f=1200[cl]`);
    grafo.push(manter ? `[cl][0:a]amix=inputs=2:duration=longest:dropout_transition=0,volume=2,atrim=0:${D}[aout]` : `[cl]anull[aout]`);
  } else if (manter) {
    grafo.push(`[0:a]atrim=0:${D}[aout]`);
  }
  const script = path.join(tmp, 'grafo.txt');
  fs.writeFileSync(script, grafo.join(';\n'), 'utf8');
  const dir = path.resolve(o.saida || path.join(path.dirname(path.resolve(o.spec)), 'prontos'));
  fs.mkdirSync(dir, { recursive: true });
  const saida = path.join(dir, `${String(n).padStart(2, '0')}_${post.id}_${o.estilo || 'A'}${o.sufixo ? '_' + o.sufixo : ''}.mp4`);
  const audioArgs = temClique || manter ? ['-map', '[aout]', '-c:a', 'aac', '-b:a', '160k'] : ['-an'];
  run('ffmpeg', ['-hide_banner', '-y', '-ss', String(Number(post.inicio || 0)), '-t', String(D), '-i', entrada,
    '-filter_complex_script', script, '-map', '[vout]', ...audioArgs,
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-t', String(D), '-movflags', '+faststart', saida]);
  console.log(`ok ${saida} (${D}s, vídeo ${path.basename(entrada)}, estilo ${o.estilo || 'A'}: ${est.nome}, efeito ${efeito})`);
  return saida;
}

const o = args();
if (!o.spec) {
  console.error('Uso: node motor/video/broll-efeitos.js --spec arquivo.json (--post N | --todos) [--estilo A|B] [--audio mudo|manter] [--duracao 9.5] [--saida pasta] [--sufixo x]');
  process.exit(1);
}
const spec = JSON.parse(fs.readFileSync(path.resolve(o.spec), 'utf8'));
if (o.todos) spec.posts.forEach((_, i) => montar(spec, i + 1, o));
else montar(spec, Number(o.post || 1), o);
