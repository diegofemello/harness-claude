---
name: spec-vermelho-antes
description: Use quando escrever ou alterar um teste (spec), ou quando um spec verde ou vermelho for oferecido como evidência de que algo funciona.
---

# Spec vale com vermelho antes, verde depois

Verde sozinho prova que o teste roda, não que ele testa a mudança. A prova barata é ver o spec
**falhar sem a mudança e passar com ela**.

0. **Spec só onde há regra**: dinheiro, regra de servidor, bug consertado, lógica pura. Tela,
   markup, estilo e texto se provam no navegador, não em spec.
1. **Rode só os specs afetados**, todos numa execução. Suíte completa não é portão.
2. **Comportamento novo ou conserto**: escreva o spec ANTES da implementação e rode. Ele tem de
   ficar **vermelho pelo motivo certo**: a asserção do comportamento, não erro de import ou de
   compilação. Cole a saída.
3. Implemente e rode de novo: **verde**. Cole a saída.
4. **Spec sobre código que já existia** (caracterização): basta o verde colado.

## Spec vermelho que você não escreveu

Costuma ser **expectativa defasada**, não bug: rode `git log -S "<valor esperado>"` antes de
acusar o código.

## Desculpas que não valem

| Desculpa | Realidade |
|---|---|
| "Escrevi o spec depois, mas ele passa" | Sem o vermelho antes, não há prova de que ele testa a mudança. |
| "Ficou vermelho" (por erro de compilação) | Vermelho pelo motivo errado não conta. |
| "Rodei a suíte inteira e passou" | A suíte não é portão e esconde o arquivo que importa. |
| "Testei na mão" | Sem saída colada, não aconteceu. |

## Armadilhas

- Dublê que inventa a forma do dado esconde bug: tipe pelo contrato real.
- Runner que "passou" com status `null` não passou: faça uma rodada de controle antes de confiar.
- Arquivo falhando com zero teste vermelho costuma ser cache do runner corrompido.
