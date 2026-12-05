# Testes

## Automatizados

```bash
node --test
```

A suíte cobre:

| Arquivo | O que verifica |
| --- | --- |
| `test/money.test.js` | leitura de valores digitados, formatação BRL, cotas e divisão de centavos (incluindo 300 combinações aleatórias) |
| `test/settle.test.js` | acerto mínimo, ausência de ciclos, limite de `n − 1` transferências, soma exata (200 simulações) |
| `test/analysis.test.js` | totais, cotas, consumo por pessoa, despesas sem participantes e estado vazio |
| `test/state.test.js` | sanitização, limites, deduplicação e ids |
| `test/actions.test.js` | validações ao adicionar/renomear/remover pessoas e despesas |
| `test/export.test.js` | conteúdo da mensagem de WhatsApp, do `.txt` e do backup |
| `test/site.test.js` | caminhos e imports do site, ícones do manifest, ausência de CDN e de `innerHTML` com dados de usuário |

O CI roda tudo a cada push e pull request (`.github/workflows/ci.yml`), e o
deploy (`pages.yml`) roda os testes antes de publicar.

## Checklist manual

Use o exemplo embutido (**Como usar → Carregar exemplo**) e uma divisão vazia.

### Estado vazio

- [ ] Primeira visita mostra o cartão de boas-vindas com "Começar agora" e
      "Ver exemplo pronto".
- [ ] As abas Detalhe, Memória e Pagadores mostram estados vazios com um botão
      para lançar a primeira despesa.
- [ ] Adicionar pessoas e voltar ao Resumo mostra "Tudo pronto para começar".

### Pessoas

- [ ] Adicionar nome, inclusive com acento e espaço extra.
- [ ] Nome repetido é bloqueado com mensagem clara.
- [ ] Renomear mantém as despesas ligadas pelo id.
- [ ] Alterar cotas padrão com − / + e conferir o valor no cartão.
- [ ] Remover pessoa usada em despesa é bloqueado; "Ver despesas" leva ao Detalhe.
- [ ] Remover pessoa sem despesas funciona.

### Despesas

- [ ] Valores `320`, `320,50`, `320.50` e `1.234,56` são aceitos.
- [ ] Valor vazio ou zero mostra erro dentro do diálogo.
- [ ] Desmarcar todos mostra erro ao salvar.
- [ ] Nova despesa com cotas padrão já preenchidas (José com 4).
- [ ] Ajuste de cotas atualiza a prévia (cotas, valor da cota, total).
- [ ] Despesa dividida só entre alguns: os demais não aparecem no detalhe.
- [ ] Editar despesa altera valor, pagador e cotas.
- [ ] Excluir despesa pede confirmação e oferece **Desfazer** no aviso.
- [ ] Cancelar (X, ESC ou tocar fora) não altera nada.

### Cálculo

- [ ] `R$ 10,00` entre 3 cotas gera `3,34 + 3,33 + 3,33`.
- [ ] A memória de cálculo sinaliza "centavos ajustados" quando necessário.
- [ ] A soma dos saldos no Resumo é sempre R$ 0,00.
- [ ] Nenhuma pessoa aparece ao mesmo tempo como pagadora e recebedora no acerto.
- [ ] O número de transferências é menor ou igual a "pessoas com saldo − 1".
- [ ] Alterar uma despesa atualiza Resumo, Memória e Pagadores.

### Compartilhamento

- [ ] Copiar para o WhatsApp gera texto com `*negrito*` e emojis.
- [ ] Em navegador sem `navigator.share`, o botão Compartilhar copia e avisa.
- [ ] Baixar `.txt` contém resumo, acerto, saldos, despesas e memória.
- [ ] Sem clipboard disponível, a cópia cai para `textarea`.
- [ ] Backup `.json` restaura em outro navegador.
- [ ] Importar arquivo inválido mostra erro sem apagar os dados atuais.

### Gráfico

- [ ] Só desenha ao abrir a seção; reabrir mantém o estado durante a sessão.
- [ ] Setas, espessura e rótulos legíveis com 2, 5 e 10 pessoas.
- [ ] Redimensionar a janela não quebra o desenho.
- [ ] Leitor de tela anuncia a descrição das transferências.

### Plataforma

- [ ] Larguras 320 px, 390 px e desktop sem rolagem horizontal.
- [ ] Tema escuro com contraste adequado.
- [ ] Navegação completa só com teclado, foco visível e ESC fechando diálogos.
- [ ] Recarregar a página mantém os dados.
- [ ] Modo offline (DevTools → Network → Offline) após a primeira visita.
- [ ] Instalar como PWA (Android/Chrome) abre em modo standalone.
- [ ] "Apagar tudo" limpa o `localStorage` e volta ao estado inicial.

### Desempenho

- [ ] Abrir em um celular modesto leva menos de 2 s em 3G/4G.
- [ ] Alternar de aba não trava; listas com 50 despesas continuam fluidas.
- [ ] Nenhuma requisição para domínios externos na aba Network.
