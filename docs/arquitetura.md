# Arquitetura

O Divide Cota é um app estático: HTML, CSS e JavaScript puro, sem build, sem
dependências de produção e sem servidor. Tudo roda no navegador.

## Visão geral

```
index.html ──► src/main.js ──► src/ui/*.js  (telas, diálogos, gráfico)
                   │                │
                   │                └──► src/core/*.js (regras puras)
                   │
                   └──► src/core/store.js ──► localStorage
```

- **`src/core`**: regras de negócio sem DOM. É o que os testes exercitam.
- **`src/ui`**: renderização, eventos e feedback. Nenhuma regra de dinheiro.
- **`src/main.js`**: monta o contexto, controla rotas por hash e re-renderiza a
  tela ativa quando o estado muda.

## Módulos

| Módulo | Responsabilidade |
| --- | --- |
| `core/money.js` | leitura de valores digitados, formatação BRL e divisão proporcional em centavos |
| `core/settle.js` | saldos → transferências mínimas, com verificação de integridade |
| `core/analysis.js` | deriva totais, cotas, consumo, saldos e acerto a partir do estado |
| `core/state.js` | estado inicial, sanitização, limites, ids e dados de exemplo |
| `core/actions.js` | casos de uso validados (pessoa, cotas padrão, despesa, título) |
| `core/store.js` | estado + persistência local + notificação de mudanças |
| `core/export.js` | mensagem para WhatsApp, texto puro (.txt) e backup JSON |
| `ui/dom.js` | fábrica de elementos e utilidades (sem `innerHTML` com dados do usuário) |
| `ui/feedback.js` | toast, diálogo de confirmação e diálogo de texto |
| `ui/expense-dialog.js` | formulário de despesa com cotas e prévia do valor da cota |
| `ui/graph.js` | grafo SVG bipartido devedores → credores |
| `ui/resumo.js` | totais, acerto, saldos, gráfico e compartilhamento |
| `ui/detalhe.js` | lista de despesas com cotas e ações |
| `ui/memoria.js` | conta aberta por pessoa e conferência global |
| `ui/pessoas.js` | cadastro, renomeação, cotas padrão e remoção |
| `ui/pagadores.js` | quem pagou o quê e participação no total |
| `ui/ajuda.js` | tutorial, exemplo guiado, FAQ, backup e privacidade |

## Fluxo de dados

1. Um evento de interface chama uma ação (`core/actions.js`) ou o próprio store.
2. `store.update()` clona o estado, aplica a mudança, passa por
   `sanitizeState()` e grava no `localStorage` (com debounce de 120 ms).
3. Os assinantes são notificados; `main.js` re-renderiza **apenas a rota ativa**.
4. A análise (`core/analysis.js`) é memoizada pela identidade do objeto de
   estado, então trocar de aba não recalcula nada.

O diálogo de despesa mantém um rascunho local e só toca no estado ao salvar —
cancelar não deixa lixo.

## Decisões

- **Centavos inteiros + `BigInt` na divisão.** Evita `0.1 + 0.2`. A soma das
  cotas é sempre igual ao valor da despesa.
- **Um pagador por despesa.** Mantém o modelo simples e previsível; pagamentos
  rachados viram duas despesas.
- **Rotas por hash (`#/resumo`).** Funciona em qualquer hospedagem estática, o
  botão voltar do navegador funciona e cada aba tem link direto.
- **Sem framework.** O app inteiro tem ~37 KB gzip (incluindo CSS), abre rápido
  em aparelhos modestos e não depende de CDN.
- **Persistência local.** Sem login, sem API, sem telemetria. Um backup `.json`
  cobre troca de aparelho.
- **Gráfico sob demanda.** O SVG só é desenhado quando a seção é aberta, com
  `requestAnimationFrame` e `ResizeObserver` para redesenhar em mudanças de
  largura.

## Acessibilidade

- marcos semânticos (`header`, `main`, `nav`, `footer`), um `h1` por tela e
  botões com rótulo;
- alvos de toque de pelo menos 44 px;
- foco visível, `dialog` nativo com retorno de foco, `aria-live` em avisos;
- contraste conferido nos temas claro e escuro;
- `prefers-reduced-motion` desliga animações;
- o gráfico tem `<title>` com a descrição das transferências, e a mesma
  informação aparece em texto na lista de acerto.

## Compatibilidade

Requer um navegador com módulos ES e `BigInt` (Chrome 67+, Firefox 68+, Safari
14+, Edge 79+), o que cobre praticamente todos os aparelhos em uso. `dialog` é
usado quando disponível. Sem `navigator.clipboard`, a cópia cai para
`textarea + execCommand`; sem `navigator.share`, o botão copia a mensagem; sem
service worker, o app continua funcionando online.

## Manutenção

- `node --test` roda todos os testes (cálculo, acerto, estado, exportação,
  integridade dos arquivos do site);
- o CI roda os testes em cada push e pull request;
- o deploy publica apenas os arquivos de produção em `_site/`;
- limites de segurança: 60 pessoas, 500 despesas, R$ 9.999.999.999,99 por
  despesa, 100 cotas por pessoa, 80 caracteres de descrição;
- versão em `src/version.js` e no `package.json` (mantenha as duas iguais).

## Privacidade e segurança

- nenhuma requisição de rede para APIs: o app só carrega os próprios arquivos;
- dados em `localStorage`, por origem, sem sincronização;
- todo texto do usuário entra no DOM via `textContent`/`createTextNode`, nunca
  por interpolação de HTML;
- o service worker guarda apenas respostas do próprio site;
- sem cookies, sem analytics, sem terceiros.

## Ideias de evolução

- histórico de várias divisões salvas;
- link compartilhável com o estado codificado no hash;
- exportação em CSV/PDF;
- tema próprio para embutir em outros sites;
- comparação entre "rateio igual" e "rateio por cotas".
