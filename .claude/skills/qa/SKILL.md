---
name: qa
description: Gate bloqueante de qualidade. Reprova conteúdo genérico, fora da voz, fora da paleta ou com promessa proibida. Use antes de mostrar qualquer peça como pronta.
---

# QA bloqueante

Nada é "pronto" com ressalva. Se falhar, corrija e rode de novo.

## Memória
`node motor/qa.js --cliente <slug>`

Tem que passar: DNA, 8 experiências, teses, antimodelo, paleta, zero `{{ }}`.

## Texto da peça
`node motor/qa.js --cliente <slug> --arquivo <arquivo>`

O script reprova travessão e as palavras da seção "proibidas" do antimodelo. Além do script, reprove você mesmo se:

1. A peça serviria para qualquer marca. Não usa caso, cidade, oferta ou fala do cliente.
2. Não há tese, salvo a exceção semanal já registrada.
3. Não há experiência do banco, quando o banco tem caso livre.
4. Headline não diz o que a pessoa ganha ou o que está em jogo.
5. CTA ausente, ou "saiba mais" sem contexto.
6. Promessa que o cliente não pode cumprir. Número inventado. Depoimento inventado.
7. Cor fora de `identidade/paleta.css`.
8. Tom de guru: jornada, transformação, método revolucionário, "você sabia que".
9. Hashtag demais. No máximo 6 no carrossel, 8 se a peça for só distribuição e a memória permitir.
10. Para site: sem CTA visível, sem responsivo, com overflow horizontal.

## Escrita anti-IA e gancho (obrigatório em toda peça de texto)
Leia `guias/escrita/checklist-anti-ia.md` e passe a peça item por item. Reprove com 3 ou mais sinais. Os que mais aparecem: vocabulário de IA (jornada, cenário, alavancar, ecossistema), "não é X, é Y" mais de uma vez, regra de três, frase de importância inflada, fonte vaga ("especialistas dizem"), conclusão que repete o texto.

A peça precisa ter pelo menos 2 destes: nome ou número real, caso ou cena, opinião do cliente, algo que deu errado, fala no jeito dele. Se faltar, peça ao cliente ou busque em `memoria/experiencias.md`. Não invente.

Gancho: confira o tipo em `guias/escrita/banco-de-ganchos.md`. Slide 1 de carrossel e primeiros 3 segundos de vídeo têm que abrir com dor, cena, número real, erro, pergunta ou opinião. Reprove abertura de enchimento ("No mundo atual", "Você sabia que", "Vou te contar").

Registre no `ficha.md` qual gancho foi usado, para a tabela de testes do banco de ganchos.

## Guia visual, carrossel
`node motor/qa.js --cliente <slug> --carrossel <spec.json>`

Isso exige `guia-visual.md` com paleta, tipografia, composição, foto ou gráfico, densidade, faça e não faça.

O padrão exige pelo menos duas fotos, quatro desenhos diferentes quando há quatro slides ou mais, e tipos que não se repetem lado a lado.

`"estilo": "basico"` só se pedirem. Aí o fundo alterna preto e branco, os tipos são `texto` e `lista`, e foto reprova.

Além do script, reprove se a peça fizer algo da seção "Não faça" do guia, ou se ignorar a paleta que o guia tirou das referências.

## Redes, além do texto
- Capa legível em miniatura. Até 10 palavras no título.
- Uma ideia por slide. Lista com cada item em linha grande.
- O quadro inteiro trabalha. Metade vazia reprova.
- Reel: gancho nos 3 segundos, uma ideia, CTA no fim.
- Não repita o mesmo tipo de slide no seguinte.

## Tendência, sem copiar moda cega
Combo da semana: carrossel e reel, não um só. Responder comentário é regra de operação humana, não deste script. Não use áudio de trend se a tese pedir silêncio.

## Saída
Grave um bloco curto no `ficha.md` da peça: passou, ou a lista do que foi corrigido. Sem isso, não mova o status para fora de "aguardando".
