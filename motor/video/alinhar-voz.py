#!/usr/bin/env python
"""Acerta o roteiro pelo tempo de uma gravação (avatar ou voz própria).
Uso: python3 motor/video/alinhar-voz.py roteiro.json gravacao.mp4 tempos.json
Transcreve localmente (pip install faster-whisper) e dá um instante para cada palavra da legenda."""
import json, sys, unicodedata, difflib
from faster_whisper import WhisperModel

def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if c.isalnum() and unicodedata.category(c) != "Mn")

roteiro = json.load(open(sys.argv[1], encoding="utf-8"))
segs, info = WhisperModel("small", device="cpu", compute_type="int8").transcribe(
    sys.argv[2], language="pt", word_timestamps=True)
ouvido, tempos = "", []
for s in segs:
    for w in s.words:
        t = norm(w.word)
        for i, c in enumerate(t):
            tempos.append(w.start + (w.end - w.start) * i / len(t))
        ouvido += t
certo, palavras = "", []
for n, cena in enumerate(roteiro["cenas"]):
    for p in cena["legenda"].split():
        palavras.append({"cena": n, "w": p, "pos": len(certo)})
        certo += norm(p)
# casa os textos letra a letra e interpola onde a transcrição errou
pontos = {0: 0}
for a, b, tam in difflib.SequenceMatcher(None, certo, ouvido, autojunk=False).get_matching_blocks():
    if tam >= 3:
        for i in range(tam):
            pontos[a + i] = b + i
pontos[len(certo)] = len(ouvido)
chaves = sorted(pontos)
def instante(pos):
    ant = max(k for k in chaves if k <= pos); prox = min(k for k in chaves if k >= pos)
    j = pontos[ant] if prox == ant else pontos[ant] + (pontos[prox] - pontos[ant]) * (pos - ant) / (prox - ant)
    return tempos[min(len(tempos) - 1, int(round(j)))]
for p in palavras:
    p["i"] = round(instante(p.pop("pos")), 3)
cenas = []
for n in range(len(roteiro["cenas"])):
    primeiro = next(p["i"] for p in palavras if p["cena"] == n)
    cenas.append(0 if n == 0 else round(max(0, primeiro - 0.15), 3))
json.dump({"cenas": cenas, "palavras": palavras}, open(sys.argv[3], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("inicio das cenas:", cenas)
