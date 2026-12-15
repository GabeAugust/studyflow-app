# StudyFlow App

Repositório do **app StudyFlow**: um app de estudos para estudantes de TI, com conta, matérias, metas, plano do dia e progresso.

O teste de lançamento (landing page, lista de espera e painel) fica no repositório [GabeAugust/studyflow](https://github.com/GabeAugust/studyflow), que agora é só o registro desse teste.

Este repositório é um **lab com o [OpenBot](https://openbot.run)**. Todo o código é escrito por uma equipe de 5 agentes de IA, que trocam tarefas entre si como um time de produto.

> Status: fase 3 em planejamento. O código começa com uma cópia do teste (commit `c435c2a` de GabeAugust/studyflow). O plano do app vem do briefing da fase 3 e vai substituir o `plano.md` atual, que ainda é o do teste.

## Stack

| Parte | Tecnologia |
| --- | --- |
| Front-end | React com Vite, em JavaScript |
| Back-end | Python 3 com FastAPI |
| Banco de dados | SQLite no computador; Neon (Postgres) próprio do app na publicação |
| Publicação | Projeto próprio na Vercel, separado do site do teste |

## A equipe de agentes

| Agente | Modelo | Função |
| --- | --- | --- |
| Marketing | Claude Opus | Define produto, público e textos. Entrega o briefing ao CTO. |
| CTO | Claude Opus | Divide o briefing em tarefas, delega e faz o merge dos PRs. |
| Dev Back | Claude Sonnet | Cria a API e o banco de dados. |
| Dev Front | Claude Sonnet | Cria a landing page e o painel. |
| QA | Claude Haiku | Revisa e testa cada PR. Devolve correções aos Devs. |

## Fluxo de trabalho

1. O Gabriel envia a ideia do produto ao **Marketing**.
2. O Marketing escreve o `briefing.md` e envia ao **CTO**.
3. O CTO escreve o `plano.md`, com o contrato da API, e delega as tarefas.
4. **Dev Back** e **Dev Front** trabalham ao mesmo tempo, cada um na sua branch, e abrem um PR.
5. O **QA** revisa e testa cada PR:
    - se precisar de correção, comenta no PR e devolve ao Dev;
    - se estiver certo, avisa o CTO.
6. O **CTO** faz o merge na `main`. A ordem está no `plano.md`.
7. A entrega final volta pelo CTO e pelo Marketing até o Gabriel.

## Estrutura

```
studyflow-app/
├── briefing.md      # briefing do Marketing
├── plano.md         # plano técnico e contrato da API (CTO)
├── roadmap.md       # ideias para depois, ainda sem código (Marketing)
├── backend/         # API em FastAPI (Dev Back)
└── frontend/        # landing page e painel (Dev Front)
```

## Branches

A `main` é do CTO e só recebe código por PR. Cada PR tem a sua branch, criada a partir da `main` atualizada. A lista está no [plano.md](plano.md).

## Como rodar

Abra dois terminais na pasta do projeto.

API:

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn main:app --port 8000
```

Páginas (precisa do Node.js):

```bash
cd frontend
npm ci
npm run dev
```

- Landing page: `http://127.0.0.1:5173/`
- Painel: `http://127.0.0.1:5173/painel`
- Se a API usar outra porta: `API_PORTA=8010 npm run dev`
- Versão final: `npm run build` cria `frontend/dist`; `npm run preview` abre essa versão na porta 5173.

## Sobre o lab

O objetivo é testar, na prática, uma equipe de agentes de IA trabalhando junta: troca de tarefas, revisão por PR e uso de modelos diferentes para cada papel.

Os agentes do OpenBot rodam com acesso total ao computador. Por isso, o lab usa uma pasta separada e só tarefas confiáveis.
