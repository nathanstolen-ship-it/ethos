# ETHOS · ἦθος

Aplicativo pessoal de **mudança de comportamento baseada em evidência**. Traduz o método
do curso *Health Behavior Change: From Evidence to Action* (Yale / Marney White) e da
*Medicina do Estilo de Vida* numa prática diária: você define um comportamento-alvo,
desenha as estratégias comportamentais, marca as micro-ações todo dia e acompanha a
sequência.

> O caráter se forja pela repetição do ato.

Feito para aplicar em si mesmo o projeto pessoal de mudança de comportamento — o
protótipo do programa que depois vira produto de acompanhamento na clínica.

## As seis seções

- **Hoje** — o medalhão de sequência, a lista de micro-ações que você marca, e o registro do dia (ânimo + nota).
- **O Curso** — as 8 semanas do curso de Yale, item a item (vídeos, leituras, discussões e quizzes marcáveis), com o foco de estudo de cada semana, a tarefa aplicada que conecta a aula ao programa clínico, anotações por semana e barra de progresso geral.
- **O Projeto** — comportamento-alvo, meta SMART, o porquê (motivação) e as barreiras antecipadas. É aqui que você cadastra as micro-ações.
- **Estratégias** — as quatro técnicas da ciência comportamental aplicadas ao seu caso: gatilho (*prompting*), controle de estímulo, padrão ótimo (*optimal default*) e reforço.
- **Percurso** — sequência atual, recorde, adesão geral, mapa de dias (heatmap) e adesão por semana.
- **Revisão** — a revisão semanal estruturada (o que funcionou, o que travou, o ajuste) e o histórico. Também exporta/importa backup dos dados.

## Dados

Tudo é salvo no `localStorage` do navegador — nenhum servidor, nenhuma conta. Use
**Exportar dados** (na aba Revisão) de tempos em tempos para guardar um backup `.json`,
e **Importar** para restaurar ou migrar de dispositivo.

## Rodar localmente

Requer Node 18+.

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`.

## Publicar (GitHub + Vercel)

1. Crie um repositório no GitHub e suba este projeto:

   ```bash
   git init
   git add .
   git commit -m "ETHOS — projeto de mudança de comportamento"
   git branch -M main
   git remote add origin git@github.com:SEU_USUARIO/ethos.git
   git push -u origin main
   ```

2. Em [vercel.com](https://vercel.com) → **Add New… → Project** → importe o repositório.
3. O Vercel detecta o Vite sozinho. Confirme os padrões:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. **Deploy**. Pronto.

## Stack

React 18 + Vite 5, sem dependências além de `react`/`react-dom`. Gráficos em SVG puro,
zero bibliotecas de terceiros — build limpo e rápido.
