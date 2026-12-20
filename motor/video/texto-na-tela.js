#!/usr/bin/env node
/**
 * B-roll com texto na tela. ffmpeg local, sem API paga e sem gastar limite de IA.
 * Pega um vídeo, enquadra em 1080x1920 (vertical) e troca as frases ao longo do tempo.
 * Fonte Inter Bold, branco com contorno escuro, no terço de cima (nada cobre o rosto).
 *
 * Uso:
 *   node motor/video/texto-na-tela.js --entrada video.mp4 --saida saida.mp4 \
 *     --frases "Frase 1|Frase 2|Frase 3" [--audio manter|mudo] [--inicio 0] [--duracao 9] [--y 260] [--tamanho 80]
 *
 * Formato padrão (7 a 10 s): 1) gancho, 2) uma frase de apoio, 3) 'Leia a legenda'. As frases dividem o tempo igualmente. A música entra no Instagram ou no Edits, na hora de postar.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const RAIZ = path.resolve(__dirname, '..', '..');
const FONTE = path.join(RAIZ, 'motor', 'fontes', 'Inter-Bold.ttf');

function args() {
  const o = {};
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith('--')) o[a[i].slice(2)] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true;
  }
  return o;
}

function run(cmd, a) {
  const r = spawnSync(cmd, a, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${cmd} falhou\n${(r.stderr || '').split('\n').slice(-20).join('\n')}`);
  return r.stdout;
}

function quebrar(texto, max = 20) {
  const palavras = String(texto).split(/\s+/);
  const linhas = [];
  let atual = '';
  for (const p of palavras) {
    if ((atual + ' ' + p).trim().length > max && atual) {
      linhas.push(atual);
      atual = p;
    } else atual = (atual + ' ' + p).trim();
  }
  if (atual) linhas.push(atual);
  return linhas;
}

const o = args();
if (!o.entrada || !o.saida || !o.frases) {
  console.error('Uso: node motor/video/texto-na-tela.js --entrada video.mp4 --saida saida.mp4 --frases "A|B|C" [--audio manter|mudo] [--inicio 0] [--duracao 9] [--y 260] [--tamanho 80]');
  process.exit(1);
}

const frases = String(o.frases).split('|').map((s) => s.trim()).filter(Boolean);
const ini = Number(o.inicio || 0);
const dur0 = Number(JSON.parse(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', o.entrada])).format.duration);
const dur = Number(o.duracao || Math.max(1, dur0 - ini));
const passo = dur / frases.length;
if (dur < 7 || dur > 10) console.warn(`Aviso: duração ${dur.toFixed(1)}s. O padrão é de 7 a 10 segundos (use --duracao e --inicio).`);
const Y0 = Number(o.y || 260);
const TAM = Number(o.tamanho || 80);
const ESP = Math.round(TAM * 1.3);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tnt-'));
const filtros = ['scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1'];
frases.forEach((frase, i) => {
  const t0 = (i * passo).toFixed(2);
  const t1 = ((i + 1) * passo - 0.02).toFixed(2);
  quebrar(frase).forEach((linha, j) => {
    const arq = path.join(tmp, `f${i}_${j}.txt`);
    fs.writeFileSync(arq, linha, 'utf8');
    filtros.push(
      `drawtext=fontfile='${FONTE}':textfile='${arq}':fontsize=${TAM}:fontcolor=white:borderw=7:bordercolor=0x111111:x=(w-text_w)/2:y=${Y0 + j * ESP}:enable='between(t,${t0},${t1})'`
    );
  });
});

const saida = path.resolve(o.saida);
fs.mkdirSync(path.dirname(saida), { recursive: true });
const ffArgs = ['-hide_banner', '-y', '-ss', String(ini), '-t', String(dur), '-i', o.entrada, '-vf', filtros.join(','),
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium'];
if (o.audio === 'mudo') ffArgs.push('-an'); else ffArgs.push('-c:a', 'aac', '-b:a', '160k');
ffArgs.push('-movflags', '+faststart', saida);
run('ffmpeg', ffArgs);
console.log(`ok ${saida} (${dur.toFixed(1)}s, ${frases.length} frases)`);
