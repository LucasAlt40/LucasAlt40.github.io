# Portfólio · Lucas Theodoro

Site pessoal em HTML, CSS e JavaScript puros, sem framework e sem build. Publicado em https://lucasalt40.github.io.

Sem build, mas com a mesma organização que eu uso no trabalho: módulos com uma responsabilidade cada, regras de negócio sem DOM (e testadas), dependências injetadas por um único ponto de composição.

## Rodando

```bash
npm start
```

Abre em http://localhost:5173 (é só um `python3 -m http.server`).

```bash
npm test
```

Roda os testes com o test runner nativo do Node (`node --test`), sem dependências.

## Estrutura

```
index.html              HTML semântico; o conteúdo dinâmico entra pelos módulos
css/
  tokens.css            cores, fontes e medidas (tema claro e escuro)
  base.css              reset, utilitários e animações
  components.css        botões, títulos, listas, tags
  layout.css            topo, seções e rodapé
  hero.css · sections.css · career.css · dock.css · inspector.css · game.css
src/
  main.js               composition root: cria o estado, liga as features e renderiza
  config.js             endpoint do ranking e caminhos
  core/                 dom (h, mount), store (estado observável), i18n
  lib/                  datas (Intl) e formatação, funções puras
  data/                 conteúdo PT/EN, links e paleta de cores
  sections/             uma função de render por seção da página
  features/
    game/               bug-hunt: engine (regras), maze, board (desenho), overlay, install
    ranking/            Leaderboard + fontes de dados
    terminal/           registro de comandos + terminal
    inspector/          modo "inspecionar elemento"
    career-trail.js     linha da trajetória desenhada pela rolagem
    theme.js · accent.js · dock.js · reveal.js · console-greeting.js
assets/data/ranking.json   ranking base versionado
tests/                  engine, labirinto, ranking, comandos, datas e paridade PT/EN
```

## Padrões usados

| Padrão | Onde | Por quê |
| --- | --- | --- |
| Observer | `core/store.js` | idioma, tema, cor e modo inspecionar ficam num estado só; quem precisa se inscreve com `select` |
| Composition root / injeção de dependência | `main.js` | nenhum módulo lê globais: recebe `store`, `i18n`, `storage`, `leaderboard` pelo construtor |
| Command + Registry | `features/terminal/commands.js` | cada comando é um objeto `{ name, aliases, run }`; adicionar um é acrescentar um item na lista |
| Strategy / Repository | `features/ranking/` | o `Leaderboard` lê e grava em qualquer objeto com `read()`/`write()`: JSON estático, `localStorage` ou uma API |
| State machine | `features/game/engine.js`, `bug-hunt.js` | o jogo é `ready → playing → won/lost`; a janela é `installing → ready → playing → naming → over` |
| Separação regra × interface | `engine.js` × `board.js` | as regras do jogo não tocam no DOM, por isso rodam nos testes |
| Factory | `core/dom.js` (`h`) | cria elementos com texto e atributos sem `innerHTML` |

Outras decisões:

- Datas da experiência e formação em ISO (`"2026-09"`); a duração e o texto ("Set. 2026", "1 ano e 9 meses") são calculados com `Intl` no idioma atual.
- O conteúdo PT e EN tem a mesma estrutura, e um teste garante isso.
- Animações respeitam `prefers-reduced-motion`.
- A instalação do jogo usa `AbortController`: qualquer tecla pula a animação.

## Como atualizar

- **Textos** (PT e EN): `src/data/content.js`. Experiência e formação usam datas `AAAA-MM`.
- **Links** (e-mail, GitHub, LinkedIn, currículo): `src/data/links.js`.
- **Currículo em PDF**: edite os `.tex` em `~/Documents/curriculum` e rode `python3 scripts/build-cv.py`. O script gera as versões do site sem o telefone em `assets/cv/`.
- **Cores**: a cor de destaque padrão é `--accent` em `css/tokens.css`; as opções do visitante ficam em `src/data/palette.js`.
- **Ranking global**: por padrão as vitórias ficam no navegador de quem joga, somadas a `assets/data/ranking.json`. Para um ranking compartilhado, aponte `ranking.endpoint` em `src/config.js` para uma API que responda `GET { entries }` e aceite `POST` de uma entrada.
- **Imagem de prévia do link**: modelo em `scripts/og.html` (o comando para gerar está no topo do arquivo).

Depois de editar, faça commit e push na `main`: o GitHub Pages publica sozinho.
