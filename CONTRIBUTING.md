# Contribuindo com o Divide Cota

Obrigado pelo interesse! O projeto é pequeno de propósito: HTML, CSS e
JavaScript puro, sem build e sem dependências de produção.

## Antes de começar

- Abra uma issue descrevendo o problema ou a ideia, principalmente para mudanças
  grandes.
- Para falhas de segurança, **não** abra issue pública: siga o
  [SECURITY.md](SECURITY.md).

## Ambiente

```bash
git clone https://github.com/diegomsg/divide-cota.git
cd divide-cota
npm start          # serve em http://localhost:8080
npm test           # roda a suíte (node --test)
```

Requisitos: Node.js 20+ para os testes e qualquer navegador moderno para o app.
Não é necessário `npm install`.

## Padrões do projeto

- **Regras de dinheiro ficam em `src/core`**, sem DOM, com testes. A interface
  não faz cálculo financeiro.
- **Valores em centavos inteiros.** Nunca use ponto flutuante para dinheiro.
- **Cotas em milésimos** na divisão (`4` → `4000`) e `BigInt` no rateio.
- **Sem dependências de produção** e sem CDN. Se precisar de algo, implemente
  pequeno e explique.
- **DOM seguro:** texto do usuário entra por `textContent`/`createTextNode`,
  nunca por interpolação de HTML.
- **Acessibilidade:** alvos de 44 px, foco visível, rótulos e `aria-live` em
  avisos.
- **Português do Brasil** em textos de interface, mensagens de erro e
  documentação. Código e nomes de variáveis em inglês.
- **Sem dados pessoais** em exemplos, testes, issues ou capturas de tela.

## Fluxo de contribuição

1. Faça um fork e crie um branch: `feat/nome-curto` ou `fix/nome-curto`.
2. Faça a mudança em commits pequenos e com mensagem no padrão
   `tipo(escopo): resumo` (ex.: `fix(settle): evita par duplicado`).
3. Rode `npm test`.
4. Teste no navegador em largura de celular e no tema escuro.
5. Abra o pull request preenchendo o checklist do template.

## O que costuma ser aceito

- correções de cálculo, arredondamento e casos de borda;
- clareza para usuários leigos (textos, estados vazios, mensagens de erro);
- acessibilidade, desempenho e compatibilidade;
- documentação e testes.

## O que evitar

- frameworks, bibliotecas de UI ou passos de build;
- backend, login, analytics ou qualquer envio de dados;
- funcionalidades que exijam data, documento ou identificação pessoal;
- mudanças visuais grandes sem uma issue de discussão.

## Licença

Ao contribuir, você concorda que sua contribuição é licenciada sob a
[licença MIT](LICENSE) do projeto.
