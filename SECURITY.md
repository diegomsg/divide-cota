# Segurança

## Versões com suporte

O app é estático e roda no navegador; apenas a versão publicada em
[diegomsg.github.io/divide-cota](https://diegomsg.github.io/divide-cota) e o
branch `main` recebem correções.

## Como reportar

Não abra uma issue pública para vulnerabilidades. Use o recurso
[Security advisories](https://github.com/diegomsg/divide-cota/security/advisories/new)
do GitHub ou envie uma mensagem privada para [@diegomsg](https://github.com/diegomsg).
Descreva o problema, o impacto e, se possível, um passo a passo para reproduzir.

Não inclua dados reais de pessoas ou valores financeiros reais nas evidências.

## Escopo

Fazem parte do escopo:

- XSS ou injeção por nomes de pessoas, descrições de despesas ou arquivos de
  backup importados;
- vazamento de dados entre contas, aparelhos ou abas;
- problemas no service worker que exponham ou sirvam conteúdo de terceiros;
- dependências comprometidas (o projeto não tem dependências de produção).

Fora do escopo:

- acesso físico ao aparelho ou ao navegador já desbloqueado (os dados ficam no
  `localStorage` e são acessíveis a quem usa o dispositivo);
- limpeza de dados do navegador (o backup `.json` existe justamente para isso);
- engenharia social e phishing fora do app.

## Boas práticas no app

- nenhuma requisição de rede para APIs ou terceiros;
- texto do usuário inserido no DOM via `textContent`/`createTextNode`;
- sanitização de todo estado importado, com limites de tamanho e de valores;
- sem cookies, analytics ou rastreamento;
- service worker limitado à origem do site e com fallback offline.
