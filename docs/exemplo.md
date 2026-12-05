# Exemplo guiado

Este roteiro usa o exemplo que está dentro do app (**Como usar → Carregar
exemplo**). Ele mostra o caminho completo, do cadastro ao acerto, e serve como
tutorial para quem está usando o Divide Cota pela primeira vez.

## Cenário

Confraternização com 5 pessoas:

- Ana, Bruno, Carla e Marina vão sozinhas (1 cota cada);
- José vai com a família: ele, a esposa e dois filhos. Por isso vale **4 cotas**.

Despesas:

| Despesa | Valor | Quem pagou |
| --- | ---: | --- |
| Mercado | R$ 320,00 | Ana |
| Carne do churrasco | R$ 180,00 | José |
| Bebidas | R$ 96,00 | Bruno |
| Gelo e carvão | R$ 24,00 | Marina |
| Aluguel do quiosque | R$ 200,00 | Carla |

## Passo 1 — Pessoas

1. Abra a aba **Pessoas**.
2. Adicione `Ana`, `Bruno`, `Carla`, `Marina`.
3. Adicione `José (família de 4)`.
4. No cartão do José, aumente as **cotas padrão** para `4`.

As cotas padrão são usadas automaticamente nas próximas despesas. Em cada
despesa ainda é possível ajustar caso a caso.

## Passo 2 — Despesas

Em **Detalhe → Nova despesa**, para cada linha da tabela:

1. descreva a despesa (opcional, mas ajuda na memória de cálculo);
2. digite o valor (ex.: `320`);
3. escolha quem pagou;
4. mantenha todas as pessoas marcadas — as cotas já vêm preenchidas (José com 4);
5. confira a prévia: `8 cotas · R$ 40,00 por cota · total R$ 320,00`;
6. salve.

Para o **aluguel do quiosque**, que José não dividiu, desmarque o José. A prévia
passa a mostrar `4 cotas · R$ 50,00 por cota`.

## Passo 3 — Resumo

A aba **Resumo** mostra:

- total R$ 820,00 em 5 despesas;
- R$ 257,00 a receber e R$ 257,00 a pagar;
- 4 transferências.

O acerto:

| De | Para | Valor |
| --- | --- | ---: |
| José | Ana | R$ 114,00 |
| Marina | Ana | R$ 74,50 |
| Marina | Carla | R$ 33,00 |
| Bruno | Carla | R$ 35,50 |

Repare que ninguém aparece nos dois lados e não existe `A → B` com `B → A`.

Abra **Ver gráfico das transferências** para ver o mesmo acerto em forma de nós:
devedores à esquerda, credores à direita, setas mais grossas para valores
maiores.

## Passo 4 — Memória de cálculo

A aba **Memória** abre a conta de cada pessoa. Exemplo do José:

```
Mercado: R$ 320,00 ÷ 8 cotas = R$ 40,00 por cota
  4 cotas × R$ 40,00 = R$ 160,00
Carne do churrasco: R$ 180,00 ÷ 8 cotas = R$ 22,50 por cota
  4 cotas × R$ 22,50 = R$ 90,00
Bebidas: R$ 96,00 ÷ 6 cotas = R$ 16,00 por cota
  2 cotas × R$ 16,00 = R$ 32,00
Gelo e carvão: R$ 24,00 ÷ 8 cotas = R$ 3,00 por cota
  4 cotas × R$ 3,00 = R$ 12,00

Consumiu: R$ 294,00
Pagou:    R$ 180,00
Saldo:   -R$ 114,00 (a pagar)
```

A **Conferência da divisão** fecha a auditoria: total das despesas, total de
cotas, soma do consumo, soma dos pagamentos, soma dos saldos (R$ 0,00) e o
acerto.

## Passo 5 — Compartilhar

No **Resumo**, use:

- **Copiar para o WhatsApp** — mensagem com negrito e emojis, pronta para colar;
- **Baixar .txt** — relatório completo, com despesas e memória de cálculo;
- **Compartilhar** — usa o compartilhamento nativo do celular quando existe;
- **Baixar backup (.json)** (em Como usar) — guarda a divisão para outro
  aparelho.

Mensagem gerada pelo exemplo:

```
🧾 *Confraternização*
💵 Total: *R$ 820,00*
👥 5 pessoas · 5 despesas

✅ *Acerto de contas* — 4 transferências e pronto
1. *José (família de 4)* ➡️ *Ana* — *R$ 114,00*
2. *Marina* ➡️ *Ana* — *R$ 74,50*
3. *Bruno* ➡️ *Carla* — *R$ 35,50*
4. *Marina* ➡️ *Carla* — *R$ 33,00*

⚖️ *Saldos*
🟢 *Ana* recebe R$ 188,50
🔴 *Bruno* paga R$ 35,50
🟢 *Carla* recebe R$ 68,50
🔴 *José (família de 4)* paga R$ 114,00
🔴 *Marina* paga R$ 107,50

_Calculado no Divide Cota_
```

## Experimente

- Edite o valor do mercado para R$ 322,00: os centavos são distribuídos e a
  memória avisa quais cotas foram ajustadas em 1 centavo.
- Altere as cotas padrão do José para 3: todas as despesas novas passam a usar
  3 cotas, e as antigas continuam como estavam até serem editadas.
- Remova o José: o app bloqueia e mostra quais despesas precisam ser ajustadas
  antes — nada fica órfão.
- Use **Apagar tudo** em Como usar para começar uma divisão limpa.
