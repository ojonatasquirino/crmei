# CRMEI

Gestão financeira simples para MEI e pequenos negócios. Responde em um minuto por dia:
quanto tenho, quanto posso usar e se vai faltar dinheiro nos próximos 90 dias.

Stack: Next.js 15 (App Router) · TypeScript · Tailwind v4 · componentes no padrão shadcn/ui · Recharts · Firebase (Auth + Firestore) · Zod · Vitest.

## Rodar local

O projeto Firebase já está criado e configurado: **crmei-86ea4** (Firestore em São Paulo, login Google e link por e-mail ativos, regras publicadas). As chaves públicas estão em `.env`.

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # motor financeiro
```

Para republicar as regras depois de mudar `firestore.rules`:

```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules
```

## Deploy na Vercel

1. Importe o repositório na Vercel. O `.env` já vai junto, então não precisa cadastrar variáveis.
2. Depois do primeiro deploy, adicione o domínio (ex.: `crmei.vercel.app`) em Firebase › Authentication › Configurações › Domínios autorizados. Sem isso, o login não funciona em produção.

## Como o app funciona

- **Um caixa só.** Caixa = valor inicial + tudo que entrou − tudo que saiu até hoje. Nunca é armazenado, sempre recalculado.
- **Lançamento:** entrada ou saída, valor, descrição, tipo, data, forma de pagamento e anexo opcional (foto ou PDF da nota/comprovante).
- **Tipos** mudam conforme o negócio: produto (Venda, Mercadoria, Custo fixo, Ferramenta, Outros) ou serviço (Serviço prestado, Material, Custo fixo, Ferramenta, Outros).
- **Contas fixas:** semanal, mensal, anual ou personalizada (a cada N dias/semanas/meses, ou meses escolhidos). "Pagar" cria a saída ligada àquele vencimento.
- **Ferramentas:** saídas do tipo Ferramenta, com nota anexada.
- **Anexos** ficam no próprio Firestore (coleção `attachments`), até ~600 KB. Fotos são reduzidas automaticamente. Não precisa do plano pago do Firebase Storage.
- Contas fixas usam a coleção `recurrences` para manter compatibilidade com os dados da versão anterior.

## Segurança

- Cada empresa vive em `companies/{id}` com suas subcoleções. As **Firestore Rules** (`firestore.rules`) só liberam leitura e escrita para membros, validam tipos e valores, limitam a 2 pessoas por empresa e bloqueiam exclusão física.
- O convite é por e-mail. A pessoa entra com esse e-mail e é adicionada automaticamente, e só consegue incluir a si mesma.

## Estrutura

```
src/
  app/
    login/  onboarding/
    (app)/  page.tsx (Início) · lancamentos/ · previsibilidade/ · ajustes/
  components/   ui/ (button, card, input, badge, segmented, sheet) · charts · new-tx · shell · tx-row
  lib/
    domain/     engine.ts (saldo, projeção, fixas, resumo) + testes · money.ts · dates.ts · types.ts
    firebase/   client.ts · session.tsx
    data.tsx    leitura em tempo real e escritas validadas com Zod
```

## Fora do MVP (de propósito)

Cartão de crédito, importação de extrato (OFX), PDF, planos pagos e mais de 2 usuários.
