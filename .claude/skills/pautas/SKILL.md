---
name: pautas
description: Monta o calendário do mês na voz e nas teses do cliente. Use em /pautas.
---

# Pautas

## Antes
QA da memória. Leia teses, experiências livres, estratégia e o radar mais recente (`/radar` se o do dia não existir).

## Grade
Um mês, no canal que a estratégia mandou. Para cada peça: data, perfil/canal, objetivo (descoberta, autoridade, consideração ou conversão), formato, tese, experiência, ideia em uma linha, CTA, métrica principal e status.

Regras:

- A tese dominante da semana aparece na maioria das peças
- No máximo uma peça na semana sem tese
- Não repita experiência em sequência
- Alterne capa e formato (carrossel, reel, estático)
- Se a meta incluir alcance e descoberta, inclua Reels de teste quando disponíveis e compare hipóteses; não imponha uma frequência fixa nem presuma que um formato sempre vence.
- Escolha uma métrica principal coerente com o objetivo: visualizações/tempo assistido para descoberta, compartilhamentos ou salvamentos para utilidade, visitas qualificadas/contatos para conversão. Registre vendas separadamente.
- Não encha a grade além do que a pessoa consegue aprovar
- Manchete de radar só entra se defender tese e couber num caso. Se não couber, descarte

## Saída
`clientes/<slug>/conteudo/pautas/AAAA-MM.md`

Não produza os arquivos das peças neste comando, a menos que a pessoa peça a primeira. Produzir é `/carrossel` e `/reels`.
