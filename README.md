# ETHOS · metas SMART

App mobile para criar e acompanhar metas SMART. Funciona no navegador e pode ser
instalado na tela inicial do celular (PWA), inclusive sem internet depois da primeira visita.

## O que dá pra fazer

- **Criar metas em 5 passos**, um para cada letra: Específica, Mensurável, Alcançável,
  Relevante e Temporal. No fim aparece a frase da meta montada pra revisar.
- **Três jeitos de medir**
  - *Número*: sair de um valor e chegar em outro (ler 12 livros, juntar R$ 5.000, ir de 90 para 80 kg).
  - *Frequência*: repetir algo X vezes por semana até o prazo (treinar 3x por semana).
  - *Etapas*: uma lista de passos que você vai marcando (tirar a habilitação).
- **Acompanhar o ritmo**: cada meta compara o progresso com o tempo já usado e diz se
  você está no ritmo, abaixo dele ou com o prazo vencido, e quanto precisa fazer por semana.
- **Registrar progresso**: valor com data e nota, marcar o dia do hábito, ticar etapas.
- **Ver o todo** na aba Progresso: média das metas, sequência de dias com registro,
  mapa de atividade e conquistas.
- **Backup**: exportar e importar um arquivo `.json` na aba Ajustes.

## Dados

Tudo fica no `localStorage` do aparelho. Não tem servidor nem conta. Para trocar de
celular, exporte o backup num e importe no outro.

## Instalar no celular

- **iPhone (Safari):** Compartilhar → Adicionar à Tela de Início.
- **Android (Chrome):** menu ⋮ → Instalar app.

## Rodar localmente

Requer Node 18+.

```bash
npm install
npm run dev
```

## Deploy

O Vercel detecta o Vite sozinho (build `npm run build`, saída `dist`). Não há configuração extra.

## Estrutura

```
src/
  App.jsx            rotas por hash (#/, #/meta/:id, #/nova, #/progresso, #/ajustes)
  lib/               datas, cálculo de progresso e armazenamento
  components/        anel de progresso, cards, bottom sheet, gráficos em SVG
  screens/           Início, Nova meta, Detalhe, Progresso, Ajustes
public/              manifest, service worker e ícones
```

React 18 + Vite 5, sem outras dependências.
