# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui. O formato segue
o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa
[Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [1.0.0] — 2026-12-05

Primeira versão pública, publicada no GitHub Pages.

### Adicionado

- pessoas com cotas padrão, incluindo representação de famílias (ex.: 4 cotas);
- despesas com valor, pagador e cotas por participante, podendo excluir pessoas
  da divisão de uma despesa específica;
- cálculo em centavos inteiros com distribuição determinística dos centavos que
  sobram e aritmética inteira (`BigInt`) no rateio;
- acerto de contas com o mínimo de transferências, cancelamento de valores
  iguais e garantia de ausência de transações em círculo;
- telas separadas em Resumo, Detalhe, Memória, Pessoas e Pagadores, com rotas
  por hash e suporte ao botão voltar;
- memória de cálculo por pessoa e conferência geral da divisão;
- gráfico SVG de nós com devedores à esquerda, credores à direita e espessura
  proporcional ao valor;
- exportação de mensagem para WhatsApp (negrito e emojis) e relatório `.txt`
  completo;
- compartilhamento nativo, cópia com fallback e download de backup `.json` com
  importação sanitizada;
- tutorial, exemplo guiado e perguntas frequentes dentro do app;
- tema claro e escuro, suporte a teclado, `aria-live`, alvos de toque de 44 px e
  respeito a `prefers-reduced-motion`;
- PWA com manifest, ícones e service worker com estratégia rede-primeiro e
  funcionamento offline;
- suíte com 47 testes automatizados, CI e deploy automático no GitHub Pages;
- documentação de uso, cálculo, arquitetura e testes manuais.

### Segurança

- nenhum backend, login, cookie ou telemetria; dados apenas no `localStorage`;
- texto do usuário inserido no DOM sem interpolação de HTML.
