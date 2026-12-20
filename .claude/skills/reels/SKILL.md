---
name: reels
description: Escreve o roteiro e edita o vídeo de verdade no ffmpeg, com corte, silêncio, legenda e B-roll com gancho. Use em /reels. Remotion e HyperFrames são extras opcionais.
---

# Reels

O caminho padrão é grátis e local: ffmpeg. Não depende de Remotion, HeyGen nem de API.

## Antes
QA da memória, estratégia, uma tese, uma experiência. Abra com a ideia principal nos primeiros segundos; o Instagram recomenda um gancho forte nos três primeiros segundos, mas isso não garante alcance. 20 a 45 segundos quando houver filmagem. Uma ideia.

## Roteiro
Grave `roteiro.md` com gancho, falas, CTA, tese e experiência. O gancho é a frase que vai por cima do B-roll. O Gustavo usa este formato porque segura a abertura: imagem de apoio, texto do gancho, depois a fala.

## Edição
Com o vídeo da pessoa:

```bash
node motor/video/editar.js --cliente <slug> --entrada video.mp4 --srt legendas.srt --cortes 0-12,14-28 --hook "Frase do gancho" --broll auto --id AAAA-MM-DD_tema
```

- `--cortes` é o que fica, em segundos, separado por vírgula.
- O comando ainda remove silêncio dentro do que ficou.
- `--broll auto` gera uma placa na cor da marca se não houver arquivo. Se a pessoa tiver B-roll, passe o caminho.
- A legenda é queimada. Se não houver `.srt`, tente a transcrição local:

```bash
node motor/video/transcrever.js --entrada video.mp4 --saida legendas.srt
```

Isso procura Whisper no computador (CLI, whisper.cpp ou `openai-whisper`). Não chama API paga. Se não houver Whisper, escreva o `.srt` a partir do roteiro e siga. Diga que a transcrição automática não rodou.

## Saída
`clientes/<slug>/conteudo/reels/<id>/reel.mp4`, `legendas.srt`, `relatorio.json`. Status aguardando. Não publicar.

O reel da demo (`2026-11-05_clareamento-consulta`) é cor e áudio sintéticos, para provar o corte. Não apresente como filmagem.

## Texto na tela e molde animado
Para B-roll com gancho fixo, frases que trocam ou cenas animadas, siga `guias/video.md`. Grave em `clientes/<slug>/conteudo/` e rode o QA do texto antes.

## Reels de teste

Quando o objetivo for experimentar tema, formato ou abertura, use Trial Reels/Reels de teste se o recurso estiver disponível na conta.

- Teste uma variável por vez. Para comparar ganchos, mantenha tema, corpo, duração e CTA tão parecidos quanto possível.
- Registre a hipótese antes de publicar e compare com a mediana recente da própria conta, não com uma promessa universal de visualizações.
- A Meta informa que métricas do teste ficam disponíveis aproximadamente 24 horas depois e que o compartilhamento automático com seguidores pode considerar as visualizações das primeiras 72 horas. Não tratar esses prazos como garantia de desempenho.
- Avalie o que combina com o objetivo: retenção/tempo assistido para consumo, compartilhamentos para distribuição, visitas ao perfil e contatos qualificados para vendas.
- Um único Reel não confirma uma hipótese. Repita o teste antes de transformar um gancho em regra.

Fonte primária: https://about.fb.com/news/2024/12/trial-reels-try-content-non-followers-first-see-what-perfoms-best/

## Extras, só se a pessoa pedir
Não instale sozinho.

- Remotion: ver skill `video-opcional`. Uso comercial de empresa com mais de 3 pessoas exige Company License. Automação de render entra no plano Remotion for Automators.
- HyperFrames (HeyGen, Apache-2.0): skill `video-opcional`. Não está copiado neste repositório.
- O repositório `Felpborges/skill-reel` não tem licença pública. Não copie os arquivos dele. O editor daqui é outro código.

Clone de voz e avatar não é este comando. É `/roteiro-clone`, plano pago plus, com autorização.
