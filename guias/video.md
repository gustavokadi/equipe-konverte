# Vídeos com texto na tela

Três scripts locais, sem API paga. Precisam de ffmpeg com o filtro `drawtext`. Nenhum publica nada.

## Frases que trocam
```bash
node motor/video/texto-na-tela.js --entrada video.mp4 --saida saida.mp4 --frases "Gancho|Apoio|Leia a legenda" --audio mudo --duracao 9
```

## B-roll com gancho fixo
Precisa também de `python3` com Pillow (`pip install pillow`). Quatro estilos: A, B, C e D.

Crie `clientes/<slug>/conteudo/broll/semana.json`. Os caminhos de vídeo partem da raiz desta pasta:
```json
{
  "duracao": 9,
  "videos": ["clientes/<slug>/conteudo/broll/base.mp4"],
  "posts": [
    { "id": "gancho-1", "texto": "Seu orçamento some no WhatsApp", "textoDestaque": "some", "cta": "Leia na legenda" }
  ]
}
```
```bash
node motor/video/broll-efeitos.js --spec clientes/<slug>/conteudo/broll/semana.json --todos --estilo A
```

## Molde animado
Monta cenas, legenda e barra de progresso a partir de um roteiro. O rascunho usa a voz do macOS (comando `say`). No Windows e no Linux, use `--gravacao` com a voz da pessoa.

```json
{
  "marca": "@suaempresa",
  "voz": "Luciana",
  "velocidade": 190,
  "cenas": [
    { "tipo": "gancho", "titulo": "Seu orçamento", "destaque": "some no WhatsApp", "rotulo": "MENSAGEM", "exemplo": "Vou pensar e te aviso", "fala": "Seu orçamento some no WhatsApp.", "legenda": "Seu orçamento some no WhatsApp." },
    { "tipo": "sinal", "numero": 1, "titulo": "Mude o final", "antes": "Qualquer coisa me chama", "depois": "Posso te ligar amanhã às 10h?", "fala": "Termine com uma pergunta.", "legenda": "Termine com uma pergunta." }
  ]
}
```
Outros tipos de cena: `fonte` (titulo, destaque), `dica` (titulo, itens) e `cta` (titulo, destaque).

```bash
node motor/video/molde.js roteiro.json
```
Com gravação própria (`pip install faster-whisper`):
```bash
python3 motor/video/alinhar-voz.py roteiro.json gravacao.mp4 tempos.json
node motor/video/molde.js roteiro.json --gravacao gravacao.mp4 --tempos tempos.json
```
Use só a voz e a imagem de quem autorizou.
