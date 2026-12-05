# Divide Cota

**Divisão de contas entre várias pessoas, com cotas para famílias e o mínimo de transferências para acertar.**

[![CI](https://github.com/diegomsg/divide-cota/actions/workflows/ci.yml/badge.svg)](https://github.com/diegomsg/divide-cota/actions/workflows/ci.yml)
[![Deploy](https://github.com/diegomsg/divide-cota/actions/workflows/pages.yml/badge.svg)](https://github.com/diegomsg/divide-cota/actions/workflows/pages.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-0d7a6f.svg)](LICENSE)
[![Sem dependências](https://img.shields.io/badge/depend%C3%AAncias-zero-0d7a6f.svg)](#desempenho)

**▶ Use agora: [diegomsg.github.io/divide-cota](https://diegomsg.github.io/divide-cota/)**

<p align="center">
  <img src="docs/images/resumo.jpg" alt="Tela de resumo com o acerto de contas" width="30%">
  <img src="docs/images/grafico.jpg" alt="Gráfico de nós mostrando quem paga quem" width="38%">
  <img src="docs/images/memoria.jpg" alt="Memória de cálculo aberta na conta de uma pessoa" width="30%">
</p>

## O que ele resolve

Você foi ao mercado com os amigos, alguém pagou o churrasco, outro pagou as
bebidas, e na hora de acertar ninguém sabe quanto deve. O Divide Cota faz a
conta e responde a única pergunta que importa: **quem paga quanto para quem**.

- **Cotas por pessoa** — José entrou com a família de 4? Ele vale 4 cotas e
  consome 4 vezes mais. Não precisa criar quatro pessoas.
- **Um pagador por despesa** — quem adiantou o dinheiro entra com o valor cheio.
- **Acerto mínimo** — o app encontra o menor conjunto de transferências para
  zerar os saldos, sem ninguém pagando e recebendo na mesma rodada.
- **Sem login, sem servidor, sem planilha.** Os dados ficam no seu navegador.
- **Pronto para o grupo** — copie a mensagem com emojis e negrito direto no
  WhatsApp ou baixe um `.txt` completo com a memória de cálculo.

## Funcionalidades

| | |
| --- | --- |
| 👥 **Pessoas** | nomes, cotas padrão (família, casal, consumo maior) e remoção segura |
| 🧾 **Despesas** | valor, pagador, cotas por participante e divisão só entre alguns |
| 🧮 **Memória de cálculo** | valor ÷ cotas, cotas × valor da cota e saldo de cada pessoa |
| ⚖️ **Resumo** | total, a receber, a pagar, saldos e transferências |
| 🕸️ **Gráfico** | devedores, credores e o fluxo do acerto em SVG |
| 💳 **Pagadores** | quem pagou o quê e quanto cada um adiantou |
| 📤 **Exportação** | mensagem para WhatsApp, `.txt` completo e backup `.json` |
| 🎓 **Tutorial no app** | passo a passo, exemplo guiado e perguntas frequentes |
| 🌙 **Extras** | tema claro/escuro, offline (PWA), teclado e leitor de tela |

## Como usar

1. **Pessoas** — adicione quem participa. Se alguém representa uma família,
   aumente as **cotas padrão** dessa pessoa (ex.: 4).
2. **Detalhe → Nova despesa** — valor, quem pagou e quem participou. As cotas
   padrão já vêm preenchidas; ajuste se precisar.
3. **Resumo** — veja o acerto: quem paga quanto para quem.
4. **Compartilhar** — copie a mensagem para o WhatsApp ou baixe o `.txt`.
5. **Memória** — confira cada conta, do valor da cota ao saldo final.

O app tem um exemplo pronto embutido: **Como usar → Carregar exemplo**. O
[roteiro do exemplo](docs/exemplo.md) mostra os números esperados.

## Como a conta funciona

```
valor da cota   = valor da despesa ÷ total de cotas
consumo         = cotas da pessoa × valor da cota
saldo           = o que a pessoa pagou − o que consumiu
```

Exemplo: R$ 320,00 entre 8 cotas (José com 4) dá R$ 40,00 por cota. José
consome 4 × R$ 40,00 = R$ 160,00. Se ele pagou R$ 180,00 em outra despesa, o
saldo final considera tudo.

O acerto:

- cancela primeiro valores idênticos e depois usa um guloso (maior devedor paga
  o maior credor);
- gera **no máximo `n − 1` transferências** para `n` pessoas com saldo;
- nunca cria `A → B` junto com `B → A`;
- reproduz os saldos exatamente, ao centavo.

Detalhes, incluindo a divisão dos centavos que não fecham, estão em
[Como a conta funciona](docs/como-funciona.md).

## Privacidade

- nada é enviado para servidores: o app não tem backend nem telemetria;
- os dados ficam no `localStorage` do navegador, neste aparelho;
- não há campo de data, e-mail, telefone ou documento — só os nomes que você
  digitar e os valores;
- o compartilhamento acontece apenas quando você copia ou envia o texto;
- **Apagar tudo** (em Como usar) ou limpar os dados do site remove a divisão.

## Rodar localmente

O app é estático, mas usa módulos ES — precisa ser servido por HTTP (abrir o
`index.html` direto no disco não funciona).

```bash
git clone https://github.com/diegomsg/divide-cota.git
cd divide-cota
npm start            # python3 -m http.server 8080
# abra http://localhost:8080
```

Não há `npm install`: o projeto não tem dependências de produção. O Node.js só é
usado para os testes.

## Testes

```bash
npm test             # node --test
```

47 testes cobrem leitura de valores, divisão de centavos, saldos, acerto
(integridade, ausência de ciclos, limite de transferências), sanitização do
estado, ações, exportação e a integridade dos arquivos do site (caminhos,
imports, ausência de CDN).

Há também um roteiro de testes manuais em [docs/testes.md](docs/testes.md).

## Estrutura

```
.
├── index.html              # shell do app
├── app.css                 # estilos, temas claro/escuro, impressão
├── sw.js                   # service worker (offline)
├── manifest.webmanifest    # PWA
├── icons/                  # ícones e favicon
├── src/
│   ├── main.js             # rotas, contexto, renderização
│   ├── version.js
│   ├── core/               # regras puras (testáveis sem navegador)
│   │   ├── money.js        # centavos, formatação, divisão proporcional
│   │   ├── analysis.js     # totais, cotas, saldos
│   │   ├── settle.js       # acerto mínimo
│   │   ├── state.js        # estado, sanitização, exemplo
│   │   ├── actions.js      # casos de uso validados
│   │   ├── store.js        # persistência local
│   │   └── export.js       # WhatsApp, .txt, backup
│   └── ui/                 # telas, diálogos, gráfico, clipboard
├── test/                   # node --test
├── docs/                   # documentação e imagens
└── .github/workflows/      # CI e deploy no GitHub Pages
```

## Desempenho e compatibilidade

- **~37 KB gzip** para o app inteiro (HTML + CSS + JS), sem fontes externas,
  sem imagens de interface e sem frameworks;
- nenhuma dependência de produção, nenhum CDN;
- valores em centavos inteiros (com `BigInt` na divisão) — sem erro de
  arredondamento de ponto flutuante;
- o gráfico só é desenhado quando aberto; a análise é memoizada por estado;
- funciona em navegadores com módulos ES e `BigInt` (Chrome 67+, Firefox 68+,
  Safari 14+), incluindo celulares simples;
- offline depois da primeira visita; instalável como PWA;
- navegação por teclado, foco visível, `aria-live`, alvos de 44 px e respeito a
  `prefers-reduced-motion`.

## Documentação

- [Como a conta funciona](docs/como-funciona.md) — modelo, cotas, centavos, acerto mínimo e comparação com a planilha.
- [Exemplo guiado](docs/exemplo.md) — passo a passo com números conferidos.
- [Arquitetura](docs/arquitetura.md) — módulos, fluxo de dados e decisões técnicas.
- [Testes](docs/testes.md) — suíte automatizada e checklist manual.
- [Changelog](CHANGELOG.md) — histórico de versões.

## Contribuindo

Sugestões e correções são bem-vindas. Leia
[CONTRIBUTING.md](CONTRIBUTING.md) e abra uma issue ou pull request. Para
reportar falhas de segurança, veja [SECURITY.md](SECURITY.md).

## Licença

[MIT](LICENSE) © diegomsg

Ícones, textos e código são originais. O app não usa marcas ou bibliotecas de
terceiros.
