# Como a conta funciona

Este documento explica o raciocínio por trás do Divide Cota. Ele parte da mesma
ideia da planilha `divisão_de_contas.xlsx` e acrescenta três coisas: cotas por
participante, valores em centavos inteiros e um acerto com o mínimo de
transferências.

## 1. O modelo

Cada divisão tem:

- **pessoas** (`participants`): nome e uma quantidade padrão de cotas;
- **despesas** (`expenses`): descrição opcional, valor, **um** pagador e as cotas
  de cada pessoa que participou.

```json
{
  "participants": [{ "id": "p1", "name": "Ana", "defaultCotas": 1 }],
  "expenses": [
    {
      "id": "e1",
      "description": "Mercado",
      "amountCents": 32000,
      "payerId": "p1",
      "shares": [
        { "participantId": "p1", "cotas": 1 },
        { "participantId": "p2", "cotas": 4 }
      ]
    }
  ]
}
```

Os valores são **inteiros em centavos** (`32000` = R$ 320,00) e as cotas podem
ter até duas casas (`4`, `1,5`, `0,5`). Não há data, e-mail, telefone ou qualquer
outro identificador pessoal no modelo.

## 2. Da despesa para a cota

O total de cotas de uma despesa é a soma das cotas das pessoas que participaram:

```
totalCotas = Σ cotas das pessoas marcadas
valorDaCota = valor da despesa ÷ totalCotas
consumoDaPessoa = cotas da pessoa × valorDaCota
```

Exemplo: R$ 320,00 divididos entre Ana (1), Bruno (1), Carla (1), José (4) e
Marina (1) = 8 cotas.

```
valorDaCota = 32000 ÷ 8 = 4000 centavos (R$ 40,00)
José = 4 × 4000 = 16000 centavos (R$ 160,00)
```

Quem não participou da despesa não recebe cotas (e não paga nada dela). Isso
permite dividir o aluguel do quiosque só entre quem foi, por exemplo.

## 3. Centavos que não dividem certo

R$ 10,00 entre 3 cotas dá 333,333... centavos. O app nunca usa ponto flutuante
para dinheiro. Ele:

1. calcula a parte inteira de cada pessoa: `floor(valor × cotas / totalCotas)`;
2. vê quantos centavos sobraram (0 a `n − 1`);
3. distribui 1 centavo por pessoa, na ordem de quem tem maior resto, com
   desempate estável (maior cota, depois ordem da lista).

R$ 10,00 entre 3 cotas iguais fica R$ 3,34 + R$ 3,33 + R$ 3,33. A soma é sempre
exatamente igual ao valor da despesa — nenhum centavo é criado ou perdido. A
memória de cálculo avisa quando alguma cota foi ajustada em 1 centavo.

O cálculo usa aritmética inteira com `BigInt`, e as cotas são convertidas para
milésimos (`4` → `4000`) para evitar frações binárias.

## 4. Saldo de cada pessoa

```
saldo = total pago pela pessoa − total consumido pela pessoa
```

- **saldo positivo** → a pessoa pagou mais do que consumiu: **tem a receber**;
- **saldo negativo** → consumiu mais do que pagou: **tem a pagar**;
- **saldo zero** → está quitada.

A soma dos saldos é sempre zero, porque o total pago é igual ao total consumido
(cada despesa é distribuída por inteiro).

> **Atenção ao sinal:** a planilha original calcula `consumo − pago`, então lá o
> positivo significa "a pagar". O app usa `pago − consumo`, então positivo
> significa "a receber". O valor absoluto é o mesmo.

## 5. Acerto com o mínimo de transferências

Transformar saldos em transferências é o problema de "quem paga quem". O app
resolve em duas etapas:

1. **Casamento exato:** se uma pessoa deve exatamente o que outra tem a receber,
   elas são ligadas e saem da lista.
2. **Guloso:** o maior devedor paga o maior credor até um dos dois zerar; repete.

Propriedades garantidas:

- **sem círculos:** ninguém paga e recebe na mesma rodada, e não existe
  `A → B` junto com `B → A`;
- **no máximo `n − 1` transferências** para `n` pessoas com saldo diferente de
  zero (em muitos casos menos, graças ao casamento exato);
- **soma exata:** as transferências reproduzem os saldos originais ao centavo;
- **determinístico:** a mesma divisão gera sempre a mesma lista.

Exemplo com os saldos do caso de teste:

| Pessoa | Saldo | Situação |
| --- | ---: | --- |
| Ana | +R$ 188,50 | recebe |
| Carla | +R$ 68,50 | recebe |
| Bruno | −R$ 35,50 | paga |
| Marina | −R$ 107,50 | paga |
| José | −R$ 114,00 | paga |

Resultado (4 transferências):

1. José → Ana: R$ 114,00
2. Marina → Ana: R$ 74,50
3. Marina → Carla: R$ 33,00
4. Bruno → Carla: R$ 35,50

Nenhuma pessoa aparece recebendo e pagando, e ninguém paga duas vezes para a
mesma pessoa.

## 6. Comparação com a planilha

| Planilha | App |
| --- | --- |
| Coluna `Dia` | removida (o app não usa datas) |
| `Despesa` | `description` |
| `valor` | `amountCents` |
| `q.cotas` | soma das cotas das pessoas marcadas |
| `cota` (`=valor/q.cotas`) | `amountCents ÷ totalCotas` |
| Colunas `André`, `Andréa`, ... | `shares[]` com as cotas de cada pessoa |
| `Pagador` | `payerId` (um pagador por despesa) |
| `Valor a pagar (+) ou a receber (-)` | `balanceCents` com sinal invertido |
| `Total individual` / `Resultado` | abas **Memória** e **Resumo** |

Diferenças intencionais:

- número de pessoas variável (a planilha tem colunas fixas);
- cotas fracionadas (0,5) e cotas padrão por pessoa;
- nenhuma data ou identificador pessoal;
- divisão de centavos documentada e exata;
- acerto calculado automaticamente, sem transações em círculo.

## 7. Exemplo completo

O exemplo do app (`src/core/state.js` → `sampleState`) tem 5 pessoas e 5
despesas. José representa uma família de 4 pessoas, então vale 4 cotas.

| Despesa | Valor | Pagou | Cotas | Valor da cota |
| --- | ---: | --- | ---: | ---: |
| Mercado | R$ 320,00 | Ana | 8 | R$ 40,00 |
| Carne do churrasco | R$ 180,00 | José | 8 | R$ 22,50 |
| Bebidas | R$ 96,00 | Bruno | 6 | R$ 16,00 |
| Gelo e carvão | R$ 24,00 | Marina | 8 | R$ 3,00 |
| Aluguel do quiosque | R$ 200,00 | Carla | 4 | R$ 50,00 |

Consumo por pessoa:

| Pessoa | Mercado | Carne | Bebidas | Gelo | Quiosque | Consumiu | Pagou | Saldo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ana | 40,00 | 22,50 | 16,00 | 3,00 | 50,00 | 131,50 | 320,00 | +188,50 |
| Bruno | 40,00 | 22,50 | 16,00 | 3,00 | 50,00 | 131,50 | 96,00 | −35,50 |
| Carla | 40,00 | 22,50 | 16,00 | 3,00 | 50,00 | 131,50 | 200,00 | +68,50 |
| José | 160,00 | 90,00 | 32,00 | 12,00 | — | 294,00 | 180,00 | −114,00 |
| Marina | 40,00 | 22,50 | 16,00 | 3,00 | 50,00 | 131,50 | 24,00 | −107,50 |

Total: R$ 820,00 · 34 cotas · soma dos saldos = R$ 0,00.

## 8. Casos de borda

- **Pagador que não participou:** é permitido. Quem paga entra com o valor cheio
  e quem consumiu entra com as cotas; o saldo resolve a diferença.
- **Despesa dividida só entre alguns:** basta desmarcar quem não participou.
- **Duas pessoas pagaram a mesma conta:** lance duas despesas, uma para cada
  pagador, com o valor que cada um colocou.
- **Remover pessoa:** só é permitido quando ela não aparece em nenhuma despesa
  (como pagadora ou participante), para não gerar dados órfãos. A tela mostra
  quais despesas precisam ser ajustadas antes.
- **Importar backup:** o estado passa por uma sanitização que descarta cotas
  inválidas, pessoas repetidas e despesas sem participantes, e limita valores e
  tamanhos de texto.
