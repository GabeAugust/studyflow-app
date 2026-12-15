# Plano técnico: StudyFlow, versão 2

Este plano transforma o `briefing.md` (versão 2) em tarefas. Os textos da página ficam no briefing: copie de lá, sem mudanças. O plano da versão 1 está no histórico do Git.

## 1. Autorização e escopo

Palavras do Gabriel, dono do projeto, enviadas pelo Marketing:

> "Este pedido é meu e libera a equipe a passar das 3 funcionalidades iniciais."

> "Use React com Vite, em JavaScript. Isto substitui a regra de HTML, CSS e JavaScript puro das instruções, do README.md e do plano.md. O CTO atualiza esses dois arquivos."

| Etapa | O que entra |
| --- | --- |
| A | Front-end em React, com visual novo e o mesmo comportamento |
| B | Publicação na Vercel, com banco externo |
| C | Indicação, pergunta opcional, origem, painel com senha, compartilhamento e privacidade |

**Fora do escopo:** tudo o que está no `roadmap.md`, envio de e-mail, contas de usuário, ferramentas de medir visitas, prêmios, depoimentos, números de usuários, preços e data de lançamento.

## 2. Decisões técnicas

| Tema | Decisão | Motivo |
| --- | --- | --- |
| Front-end | React com Vite, em JavaScript | Pedido do Gabriel |
| Rotas do site | Escolha do componente por `window.location.pathname`, sem biblioteca | São só 4 páginas |
| Banco em produção | Neon (Postgres), criado de dentro da Vercel | Plano grátis, sem cartão segundo o Neon, e a Vercel recebe a chave sozinha. Ninguém copia segredo. |
| Banco no computador | SQLite, como hoje | Roda sem conta e sem internet |
| API na Vercel | Função Python em `api/index.py`, que importa `backend/main.py` | Site e API no mesmo endereço, em um projeto só |
| Publicação | Vercel ligada ao GitHub. Cada merge na `main` publica | Pedido do briefing |
| Prévia dos PRs | Sem banco | A prévia nunca toca nos dados reais |

## 3. Como trabalhamos

Regra do Gabriel para a versão 2: tarefas menores.

- Cada tarefa entrega uma coisa só e vira um PR só.
- Back-end e front-end ficam em tarefas separadas. O contrato da API, nas seções 5 e 7, vem antes das duas.
- Cada Dev recebe uma tarefa por vez. A próxima só sai depois do merge da anterior.
- Os dois Devs trabalham ao mesmo tempo quando uma tarefa não depende da outra.
- A `main` continua funcionando depois de cada merge.
- A cada merge, o CTO atualiza o estado na seção 10.

Passos de cada tarefa:

1. O Dev cria a branch a partir de `origin/main`, na pasta que já tem:

   ```bash
   git fetch origin
   git switch --no-track -c <branch> origin/main
   ```

2. O Dev abre o PR e envia o link ao QA.
3. O QA testa os itens de "Pronto quando" e comenta no PR. Aprovado, avisa o CTO.
4. O CTO revisa, faz o merge e atualiza o estado. Depois da tarefa 10, a Vercel publica cada merge.

Dúvida técnica: CTO. Dúvida de texto ou produto: Marketing. Ninguém muda o contrato sem o CTO. Ninguém divulga o endereço público antes do fim da etapa C, porque a página de privacidade só entra nela.

## 4. Pastas

```
studyflow/
├── api/index.py           # entrada da API na Vercel (Dev Back)
├── vercel.json            # publicação (Dev Back)
├── backend/               # Dev Back
│   ├── main.py            # rotas
│   ├── banco.py           # conexão: Neon ou SQLite
│   ├── requirements.txt
│   └── README.md
└── frontend/              # Dev Front
    ├── index.html
    ├── package.json e package-lock.json
    ├── vite.config.js
    ├── public/            # ícone e imagem de compartilhamento
    └── src/
        ├── main.jsx
        ├── App.jsx        # escolhe a página pelo endereço
        ├── api.js         # todas as chamadas fetch
        ├── textos.js      # textos do briefing
        ├── estilo.css
        ├── componentes/   # Topo, Formulario, Beneficios, Rodape...
        └── paginas/       # Inicio, Painel, Convites, Privacidade
```

Não vão para o GitHub: `node_modules`, `dist`, `.venv`, `.vercel`, `*.db` e `.env`. Não crie pasta com o nome `lib`: o `.gitignore` a ignora.

## 5. Etapa A: regras do React

O comportamento é o da versão 1. A API não muda.

**API, como já existe hoje**

| Rota | Resposta |
| --- | --- |
| `POST /api/inscritos` com `{"email": "ana@exemplo.com"}` | `201` `{"email", "mensagem"}`, `422` `{"erro": "email_invalido", "mensagem"}` ou `409` `{"erro": "email_repetido", "mensagem"}` |
| `GET /api/inscritos/total` | `200` `{"total": 0}` |

**Regras**

- O front-end chama endereços relativos, como `/api/inscritos`. Em desenvolvimento, o `vite.config.js` repassa `/api` para `http://127.0.0.1:8000`, no `server` e também no `preview`. Nenhum endereço de API fica no código das telas.
- Páginas: `/` e `/painel`. O `painel.html` sai na tarefa 3. Endereço desconhecido mostra a página inicial.
- Dependências: só `react`, `react-dom`, `vite` e `@vitejs/plugin-react`. Ícones em SVG dentro do projeto. Sem fontes ou arquivos de outros sites.
- Campo vazio mostra o erro sem chamar a API. `201` sucesso, `422` inválido, `409` repetido, qualquer outro ou sem conexão = falha no envio.
- Durante o envio, o botão fica desativado com "Enviando..." e volta ao normal em todos os casos.
- Painel: total maior que 0 mostra rótulo e número; total 0 mostra rótulo, 0 e "Ainda não há inscritos."; erro mostra só o texto de erro.
- O título da aba muda conforme a página.
- Visual da seção 5 do briefing: só as cores do briefing, branco, transparências e degradês delas. Inclui o exemplo dentro do campo, que na versão 1 ficou no cinza do navegador.
- Contraste legível: texto comum com pelo menos 4,5:1. Foco do teclado visível.
- Com `prefers-reduced-motion`, não há animação.

## 6. Etapa B: regras da publicação

### 6.1 Banco

`backend/banco.py` decide onde salvar:

1. Com a variável `DATABASE_URL`: Neon, com `psycopg` 3.
2. Sem ela e fora da Vercel: SQLite em `backend/studyflow.db`.
3. Sem ela e dentro da Vercel (variável `VERCEL` presente): a API responde `503` `{"erro": "indisponivel", "mensagem": "Não foi possível fazer sua inscrição. Tente de novo em instantes."}`. Nunca grava em arquivo temporário, para não perder inscrição em silêncio.

O mesmo SQL serve aos dois bancos. Escreva com `?` e troque por `%s` só na conexão com o Postgres. No `psycopg`, use `prepare_threshold=None`, porque a conexão do Neon é compartilhada.

A tabela já nasce completa, para a etapa C não precisar alterar dados reais:

```sql
CREATE TABLE IF NOT EXISTS inscritos (
    email TEXT PRIMARY KEY,
    criado_em TEXT NOT NULL,          -- data e hora UTC, gerada no Python (ISO 8601)
    origem TEXT NOT NULL DEFAULT 'direto',
    codigo TEXT UNIQUE,               -- código público do convite (etapa C)
    convidado_por TEXT REFERENCES inscritos (codigo) ON DELETE SET NULL,
    resposta TEXT                     -- o que estuda (etapa C)
)
```

No SQLite, ligue `PRAGMA foreign_keys = ON` em cada conexão. O banco local da versão 1 tinha outro formato e só guardava testes: o README explica que é preciso apagá-lo.

A etapa B usa só `email` e `criado_em`. As rotas e respostas continuam iguais às da seção 5.

### 6.2 Vercel

- `api/index.py` só importa o `app` do `backend/main.py`.
- `vercel.json`: `framework` nulo; instala e constrói `frontend/`; saída em `frontend/dist`; `/api/(.*)` vai para `/api/index`; `/painel`, `/convites` e `/privacidade` vão para `/index.html`; `node_modules`, `frontend` e testes ficam fora da função Python.
- Python fixado em 3.14 no arquivo `.python-version`.
- A região é a padrão, Washington, a mesma do banco.
- O CORS sai da API: site e API passam a ter o mesmo endereço.
- Trocar `on_event` por `lifespan`. Se o banco falhar, a API responde `503` no formato acima, sem mostrar detalhes do erro nem o endereço do banco.
- Nenhum e-mail ou chave em `print`, log ou mensagem de erro.

**Variáveis de ambiente**

| Nome | Quem cria | Ambiente | Uso |
| --- | --- | --- | --- |
| `DATABASE_URL` | A própria Vercel, ao ligar o banco | Production | Banco |
| `PAINEL_SENHA` | Gabriel | Production | Senha do painel (etapa C) |

Nenhum agente pede, lê ou escreve esses valores.

### 6.3 Teste no endereço público (QA, depois da tarefa 10)

1. Landing page, formulário e painel funcionam no endereço público, no celular e no computador.
2. Inscrever `qa-b1@exemplo.com`, fazer uma nova publicação e confirmar que ele continua na lista: um novo envio responde "já está na lista".
3. Anotar os e-mails de teste. Eles são apagados na etapa C, pelo formulário de exclusão.

## 7. Etapa C: contrato da API

Todo erro previsto tem o formato `{"erro": "<código>", "mensagem": "<texto do briefing>"}`.

### 7.1 Convite: um código público e uma chave particular

- Na inscrição, a API sorteia uma **chave** com `secrets.token_urlsafe(24)` e a devolve uma única vez.
- O **código** público são os 16 primeiros caracteres do SHA-256 da chave, em hexadecimal. Só ele fica no banco.
- O código vai no link que a pessoa envia. A chave abre a página "Seus convites". Quem recebe o convite não consegue descobrir a chave nem ver os números.

### 7.2 Rotas de crescimento

| Rota | Entrada | Respostas |
| --- | --- | --- |
| `POST /api/inscritos` | `{"email", "origem"?, "convite"?}` | `201` `{"email", "mensagem", "codigo", "chave"}`; `409` e `422` como hoje, sem código nem chave |
| `POST /api/convites` | `{"chave"}` | `200` `{"codigo", "total"}` ou `404` `convite_nao_encontrado` |
| `POST /api/resposta` | `{"chave", "resposta"}` | `200` `{"mensagem"}`, `404` `convite_nao_encontrado` ou `422` `resposta_invalida` |
| `POST /api/convite-existe` | `{"codigo"}` | `200` `{"existe": true}` ou `{"existe": false}`; formato errado ou JSON quebrado também respondem `200` com `false` |
| `POST /api/exclusao` | `{"email"}` | `200` `{"mensagem"}`, igual para e-mail que está ou não na lista, ou `422` `email_invalido` |

- `resposta`: `faculdade`, `curso_tecnico`, `bootcamp` ou `conta_propria`.
- `origem` gravada, nesta ordem: `convite` existente → `indicacao`; `origem` igual a `linkedin` ou `instagram` → esse valor; qualquer outro caso → `direto`. Valor estranho nunca impede a inscrição.
- A chave e o e-mail vão sempre no corpo do pedido, nunca no endereço, para não aparecerem em registros de acesso.
- Excluir uma pessoa mantém os amigos que ela convidou, com a origem `indicacao`.
- `convite-existe` responde só sim ou não. Nunca mostra e-mail, total ou qualquer dado de quem convida.

### 7.3 Painel com senha

| Rota | Entrada | Respostas |
| --- | --- | --- |
| `POST /api/painel/entrar` | `{"senha"}` | `204` e cookie; `401` `senha_incorreta`; `429` `muitas_tentativas` |
| `GET /api/painel` | cookie | `200` com os números; `401` `sem_acesso` (sem cookie) ou `acesso_terminou` (cookie vencido) |
| `POST /api/painel/sair` | cookie | `204` e apaga o cookie |

```json
{
  "total": 3,
  "por_dia": [{ "dia": "2026-12-14", "total": 3 }],
  "origens": { "linkedin": 1, "instagram": 0, "indicacao": 1, "direto": 1 },
  "indicacoes": { "inscritos": 1, "pessoas": 1 },
  "estudos": { "faculdade": 1, "curso_tecnico": 0, "bootcamp": 0, "conta_propria": 0, "sem_resposta": 2 }
}
```

- `GET /api/inscritos/total` deixa de existir na tarefa 33, depois que a tela nova já não a usa.
- A senha vem de `PAINEL_SENHA` e é comparada com `hmac.compare_digest`. Sem a variável, as rotas do painel respondem `503`: nunca há senha padrão.
- A sessão é um valor sorteado. O banco guarda só o SHA-256 dele e o vencimento, de 8 horas. Sair apaga a sessão no banco.
- Cookie com `HttpOnly`, `SameSite=Strict`, `Path=/api/painel` e `Secure` na Vercel. Ele dura mais que a sessão, para a API saber dizer "acesso terminou".
- Depois de 10 senhas erradas em 15 minutos, novas entradas respondem `429`. A contagem é geral e não guarda endereço IP. Quem já entrou continua dentro.
- `por_dia` usa o dia no horário de Brasília (UTC-3), do mais novo para o mais antigo.
- As respostas do painel levam `Cache-Control: no-store`.

## 8. Etapa C: regras das telas

| Página | Endereço |
| --- | --- |
| Início | `/` |
| Link de convite | `/?convite=<codigo>` |
| Link para o LinkedIn | `/?origem=linkedin` |
| Link para o Instagram | `/?origem=instagram` |
| Seus convites | `/convites#<chave>` |
| Painel | `/painel` |
| Privacidade | `/privacidade` |

**Crescimento**

- A chave fica depois do `#`, parte do endereço que o navegador não envia ao servidor.
- O aviso para quem chega por um convite aparece só quando `POST /api/convite-existe` responde `true`. Enquanto confere, ou se a API falhar, não há aviso.
- Depois da inscrição: mensagem de sucesso, pergunta opcional e bloco do convite, com o link "Ver meus convites".
- Nada é guardado no navegador: sem cookies e sem `localStorage`. Os links entre a página inicial e a de privacidade levam junto `origem` e `convite`, para a origem não se perder.
- A página de privacidade pede confirmação antes de apagar.

**Compartilhamento**

- Marcas Open Graph e Twitter no `index.html`, com o endereço público completo da imagem.
- Imagem PNG de 1200 x 630 e ícone do site em SVG e PNG.

**Painel**

- `sem_acesso` mostra só o formulário da senha. `acesso_terminou` mostra o formulário e o aviso.
- `/painel` e `/convites` levam `noindex`, para não aparecerem em buscas.

## 9. Testes no computador

| Quem | API | Páginas |
| --- | --- | --- |
| Dev Back | `8001` | — |
| QA, PR de back-end | `8002` | — |
| Dev Front | `8000` | `5173` |
| QA, PR de front-end | `8010` | `5183` |

O `vite.config.js` lê a porta da API da variável `API_PORTA` (padrão `8000`), para dois testes rodarem ao mesmo tempo. Use um banco só seu e pare no fim só o que você iniciou.

E-mails de teste são sempre `@exemplo.com`. No endereço público, cada um apaga só os registros que criou.

## 10. Tarefas

Estados: **a fazer**, **fazendo**, **em teste** e **pronta**.

### Estado

| # | Tarefa | Quem | Depende de | Estado | PR |
| --- | --- | --- | --- | --- | --- |
| 1 | Projeto React com a landing page igual à atual | Dev Front | — | pronta | [#4](https://github.com/GabeAugust/studyflow/pull/4) |
| 2 | Formulário em React | Dev Front | 1 | pronta | [#6](https://github.com/GabeAugust/studyflow/pull/6) |
| 3 | Painel em React | Dev Front | 2 | pronta | [#7](https://github.com/GabeAugust/studyflow/pull/7) |
| 4 | Primeira tela com visual novo | Dev Front | 3 | pronta | [#9](https://github.com/GabeAugust/studyflow/pull/9) |
| 5 | Benefícios em cartões com ícones | Dev Front | 4 | pronta | [#11](https://github.com/GabeAugust/studyflow/pull/11) |
| 6 | Animações leves | Dev Front | 5 | pronta | [#13](https://github.com/GabeAugust/studyflow/pull/13) |
| 7 | Banco em arquivo próprio | Dev Back | — | pronta | [#3](https://github.com/GabeAugust/studyflow/pull/3) |
| 8 | API ligada ao Neon | Dev Back | 7 | pronta | [#5](https://github.com/GabeAugust/studyflow/pull/5) |
| 9 | Resposta clara quando o banco falha | Dev Back | 8 | pronta | [#8](https://github.com/GabeAugust/studyflow/pull/8) |
| 10 | Publicação na Vercel | Dev Back | 3, 9 | pronta | [#10](https://github.com/GabeAugust/studyflow/pull/10) |
| 11 | API sem CORS | Dev Back | 10 | pronta | [#12](https://github.com/GabeAugust/studyflow/pull/12) |
| 12 | API: código e chave do convite | Dev Back | 10 | pronta | [#14](https://github.com/GabeAugust/studyflow/pull/14) |
| 13 | API: origem da inscrição | Dev Back | 12 | pronta | [#15](https://github.com/GabeAugust/studyflow/pull/15) |
| 16 | API: exclusão de dados | Dev Back | 13 | pronta | [#17](https://github.com/GabeAugust/studyflow/pull/17) |
| 14 | API: consulta de convites | Dev Back | 16 | em teste | [#19](https://github.com/GabeAugust/studyflow/pull/19) |
| 34 | API: conferir se o convite existe | Dev Back | 14 | a fazer | — |
| 15 | API: resposta da pergunta | Dev Back | 34 | a fazer | — |
| 17 | Bloco do convite depois da inscrição | Dev Front | 6, 12 | pronta | [#16](https://github.com/GabeAugust/studyflow/pull/16) |
| 18 | Entrada por link de convite ou de rede | Dev Front | 13, 17 | pronta | [#18](https://github.com/GabeAugust/studyflow/pull/18) |
| 21 | Página de privacidade | Dev Front | 18 | fazendo | — |
| 22 | Formulário de exclusão | Dev Front | 16, 21 | a fazer | — |
| 19 | Página "Seus convites" | Dev Front | 14, 22 | a fazer | — |
| 35 | Aviso só para convite que existe | Dev Front | 34, 19 | a fazer | — |
| 20 | Pergunta opcional | Dev Front | 15, 35 | a fazer | — |
| 23 | Ícone do site | Dev Front | 20 | a fazer | — |
| 24 | Prévia do link nas redes | Dev Front | 10, 23 | a fazer | — |
| 25 | API: entrada no painel com senha | Dev Back | 15 | a fazer | — |
| 26 | API: limite de tentativas | Dev Back | 25 | a fazer | — |
| 27 | API: números do painel | Dev Back | 26 | a fazer | — |
| 28 | Tela de senha do painel | Dev Front | 24, 27 | a fazer | — |
| 29 | Painel: inscritos por dia | Dev Front | 28 | a fazer | — |
| 30 | Painel: de onde vieram | Dev Front | 29 | a fazer | — |
| 31 | Painel: indicações | Dev Front | 30 | a fazer | — |
| 32 | Painel: o que estudam | Dev Front | 31 | a fazer | — |
| 33 | Fechar a rota aberta do total | Dev Back | 28 | a fazer | — |

### Etapa A: React

#### 1. Projeto React com a landing page igual à atual

- **Quem:** Dev Front
- **O que fazer:** Criar o projeto com Vite em `frontend/` e montar a landing page em componentes simples, com os mesmos textos e o mesmo visual. O formulário continua com a lógica atual, ligada por um `useEffect`. O painel antigo vai sem mudanças para `frontend/public/`, com `API_URL` vazia no `config.js`. O `vite.config.js` repassa `/api` para a API local.
- **Arquivos:** `frontend/` e a seção "Como rodar" do `README.md`
- **Branch:** `feat/react-landing`
- **Depende de:** nenhuma

Pronto quando:

- [x] `npm ci` e `npm run build` passam numa cópia limpa.
- [x] A landing page tem os mesmos textos e a mesma aparência da versão 1.
- [x] O formulário mostra sucesso, inválido, repetido e falha.
- [x] `/painel.html` mostra o total da API.
- [x] `node_modules` e `dist` não estão no PR.

#### 2. Formulário em React

- **Quem:** Dev Front
- **O que fazer:** Trocar a lógica antiga do formulário por um componente com estado. As chamadas `fetch` ficam em `src/api.js`.
- **Arquivos:** `frontend/src/componentes/Formulario.jsx`, `frontend/src/api.js`; sai o `index.js` antigo
- **Branch:** `feat/react-formulario`
- **Depende de:** tarefa 1

Pronto quando:

- [x] Campo vazio mostra o erro sem chamar a API.
- [x] `201`, `422`, `409` e API parada mostram cada um o seu texto, sem recarregar a página.
- [x] O botão mostra "Enviando...", fica desativado e volta ao normal em todos os casos.
- [x] O campo é limpo só no sucesso.

#### 3. Painel em React

- **Quem:** Dev Front
- **O que fazer:** Criar a página `/painel` em React e remover o painel antigo de `public/`.
- **Arquivos:** `frontend/src/App.jsx`, `frontend/src/paginas/`, `frontend/public/` e o endereço do painel no `README.md`
- **Branch:** `feat/react-painel`
- **Depende de:** tarefa 2

Pronto quando:

- [x] `/painel` mostra rótulo e número iguais aos da API.
- [x] Com total 0, aparece também "Ainda não há inscritos.".
- [x] Com a API parada, aparece só o texto de erro, sem número.
- [x] O título da aba é o certo em cada página.

#### 4. Primeira tela com visual novo

- **Quem:** Dev Front
- **O que fazer:** Modernizar o topo da landing page: título grande, mais espaço e formulário em destaque.
- **Arquivos:** `frontend/src/estilo.css` e o componente do topo
- **Branch:** `feat/visual-primeira-tela`
- **Depende de:** tarefa 3

Pronto quando:

- [x] O formulário aparece inteiro sem rolar em 360 x 740 e em 1280 x 800.
- [x] Não há rolagem horizontal nesses tamanhos.
- [x] Só há cores do briefing, também no exemplo dentro do campo.
- [x] Os textos não mudaram, e o contraste é de pelo menos 4,5:1.

#### 5. Benefícios em cartões com ícones

- **Quem:** Dev Front
- **O que fazer:** Mostrar os 3 benefícios em cartões, cada um com um ícone SVG do mesmo estilo. No computador, benefícios e rodapé ficam alinhados com o topo.
- **Arquivos:** `frontend/src/componentes/` e `frontend/src/estilo.css`
- **Branch:** `feat/visual-beneficios`
- **Depende de:** tarefa 4

Pronto quando:

- [x] Os 3 cartões têm ícone, título e frase do briefing.
- [x] Os ícones estão no projeto, sem arquivo de outro site.
- [x] Os cartões ficam em coluna no celular e lado a lado no computador.

#### 6. Animações leves

- **Quem:** Dev Front
- **O que fazer:** Adicionar animações curtas de entrada e de toque, só com CSS.
- **Arquivos:** `frontend/src/estilo.css`
- **Branch:** `feat/animacoes`
- **Depende de:** tarefa 5

Pronto quando:

- [x] As animações duram no máximo meio segundo e não atrasam o uso do formulário.
- [x] Com `prefers-reduced-motion`, não há animação.
- [x] Todo o conteúdo aparece depois da animação, no celular e no computador.

### Etapa B: Publicação

#### 7. Banco em arquivo próprio

- **Quem:** Dev Back
- **O que fazer:** Levar o código do banco para `banco.py` e criar a tabela completa da seção 6.1, ainda em SQLite. Trocar `on_event` por `lifespan`. As rotas não mudam.
- **Arquivos:** `backend/banco.py`, `backend/main.py`, `backend/README.md`
- **Branch:** `feat/banco-arquivo`
- **Depende de:** nenhuma

Pronto quando:

- [x] As duas rotas respondem como na seção 5.
- [x] Dois envios ao mesmo tempo do mesmo e-mail dão um `201` e um `409`.
- [x] O total continua igual depois de reiniciar a API.
- [x] O README avisa que é preciso apagar o banco local da versão 1.

#### 8. API ligada ao Neon

- **Quem:** Dev Back
- **O que fazer:** Com `DATABASE_URL`, usar Postgres no lugar do SQLite.
- **Arquivos:** `backend/banco.py`, `backend/requirements.txt`, `backend/README.md`
- **Branch:** `feat/banco-neon`
- **Depende de:** tarefa 7

Pronto quando:

- [x] Com `DATABASE_URL` de um Postgres local de teste, as rotas respondem como na seção 5.
- [x] Sem `DATABASE_URL`, a API continua em SQLite.
- [x] Nenhum endereço de banco aparece no código, no PR ou nos registros da API.

#### 9. Resposta clara quando o banco falha

- **Quem:** Dev Back
- **O que fazer:** Responder `503` no formato da seção 6.1 quando o banco não existir ou não responder.
- **Arquivos:** `backend/main.py`, `backend/banco.py`
- **Branch:** `feat/banco-falha`
- **Depende de:** tarefa 8

Pronto quando:

- [x] Com `VERCEL=1` e sem `DATABASE_URL`, as duas rotas respondem `503` e nenhum arquivo de banco é criado.
- [x] Com `DATABASE_URL` de um banco desligado, a resposta é `503`, sem detalhe do erro.
- [x] Quando o banco volta, a API funciona sem reiniciar.

#### 10. Publicação na Vercel

- **Quem:** Dev Back
- **O que fazer:** Adicionar a configuração da seção 6.2, para site e API saírem no mesmo endereço. O código pode ser feito já. O merge espera a prévia da Vercel, que depende do projeto e do banco criados pelo Gabriel.
- **Arquivos:** `api/index.py`, `vercel.json`, `.python-version`, `requirements.txt` da raiz (lista completa) e `backend/requirements.txt` (aponta para a raiz)
- **Branch:** `feat/publicacao-vercel`
- **Depende de:** tarefas 3 e 9

Pronto quando:

- [x] A prévia da Vercel no PR termina sem erro.
- [x] Depois do merge, `/`, `/painel` e `/api/inscritos/total` abrem no endereço público.
- [x] Uma inscrição de teste continua salva depois de uma nova publicação.
- [x] Nenhum segredo está no código ou no histórico do GitHub.

Situação: aprovada pelo QA em https://studyflow-one-coral.vercel.app. Os dois e-mails de teste foram apagados na tarefa 16.

#### 11. API sem CORS

- **Quem:** Dev Back
- **O que fazer:** Remover a permissão para outros sites chamarem a API.
- **Arquivos:** `backend/main.py`
- **Branch:** `feat/sem-cors`
- **Depende de:** tarefa 10

Pronto quando:

- [x] O site público e o projeto local continuam funcionando.
- [x] A API não responde mais com o cabeçalho `Access-Control-Allow-Origin`.

### Etapa C: Crescimento

#### 12. API: código e chave do convite

- **Quem:** Dev Back
- **O que fazer:** Criar código e chave na inscrição, como na seção 7.1.
- **Arquivos:** `backend/main.py`, `backend/banco.py`
- **Branch:** `feat/api-convite-codigo`
- **Depende de:** tarefa 10

Pronto quando:

- [x] O `201` traz `codigo` e `chave`, e cada pessoa recebe valores diferentes.
- [x] O `409` não traz nenhum dos dois.
- [x] A chave não está no banco.

#### 13. API: origem da inscrição

- **Quem:** Dev Back
- **O que fazer:** Aceitar `origem` e `convite` em `POST /api/inscritos` e gravar a origem, na ordem da seção 7.2.
- **Arquivos:** `backend/main.py`, `backend/banco.py`
- **Branch:** `feat/api-origem`
- **Depende de:** tarefa 12

Pronto quando:

- [x] `linkedin` e `instagram` são gravados como enviados.
- [x] Convite existente grava `indicacao`, mesmo junto com `linkedin`.
- [x] Valor desconhecido ou convite inexistente grava `direto`, e a inscrição é feita.

#### 14. API: consulta de convites

- **Quem:** Dev Back
- **O que fazer:** Criar `POST /api/convites`.
- **Arquivos:** `backend/main.py`, `backend/banco.py`
- **Branch:** `feat/api-convites`
- **Depende de:** tarefa 16

Pronto quando:

- [ ] Com a chave certa, responde o código e o total de inscritos por ele.
- [ ] O total sobe 1 a cada inscrição concluída pelo convite.
- [ ] Chave errada, ou o código público no lugar dela, responde `404`.

#### 34. API: conferir se o convite existe

- **Quem:** Dev Back
- **O que fazer:** Criar `POST /api/convite-existe`.
- **Arquivos:** `backend/main.py`, `backend/banco.py`
- **Branch:** `feat/api-convite-existe`
- **Depende de:** tarefa 14

Pronto quando:

- [ ] Código de alguém na lista responde `{"existe": true}`.
- [ ] Código que não existe, de quem apagou os dados, com formato errado ou JSON quebrado responde `{"existe": false}`.
- [ ] A resposta não traz nenhum outro dado.

#### 15. API: resposta da pergunta

- **Quem:** Dev Back
- **O que fazer:** Criar `POST /api/resposta`.
- **Arquivos:** `backend/main.py`, `backend/banco.py`
- **Branch:** `feat/api-resposta`
- **Depende de:** tarefa 34

Pronto quando:

- [ ] As 4 opções são salvas.
- [ ] Um segundo envio troca a resposta, sem criar outra.
- [ ] Opção desconhecida responde `422`, e chave errada responde `404`.

#### 16. API: exclusão de dados

- **Quem:** Dev Back
- **O que fazer:** Criar `POST /api/exclusao`.
- **Arquivos:** `backend/main.py`, `backend/banco.py`
- **Branch:** `feat/api-exclusao`
- **Depende de:** tarefa 13

Vem antes das tarefas 14 e 15, para os e-mails de teste saírem logo do banco público.

Pronto quando:

- [x] O e-mail some da lista e pode se inscrever de novo.
- [x] A resposta é igual para e-mail que não está na lista.
- [x] Os amigos convidados continuam na lista, com a origem `indicacao`.
- [x] E-mail inválido responde `422`.
- [x] No endereço público, os e-mails de teste `qa-…@exemplo.com` foram apagados por essa rota.

Situação: PR na `main` e publicado. O QA apagou os dois e-mails de teste do endereço público, e o total voltou a 0.

#### 17. Bloco do convite depois da inscrição

- **Quem:** Dev Front
- **O que fazer:** Mostrar o link próprio, com o botão de copiar, depois da mensagem de sucesso.
- **Arquivos:** `frontend/src/componentes/`, `frontend/src/api.js`
- **Branch:** `feat/convite-bloco`
- **Depende de:** tarefas 6 e 12

Pronto quando:

- [x] O link tem o código público, e não a chave nem o e-mail.
- [x] "Copiar link" copia e mostra "Link copiado!".
- [x] Se a cópia falhar, aparece o texto de erro, e o link pode ser selecionado.
- [x] E-mail repetido não mostra o bloco.

#### 18. Entrada por link de convite ou de rede

- **Quem:** Dev Front
- **O que fazer:** Ler `convite` e `origem` do endereço, enviar na inscrição e mostrar o aviso a quem chega por um convite.
- **Arquivos:** `frontend/src/paginas/Inicio.jsx`, `frontend/src/api.js`
- **Branch:** `feat/entrada-por-link`
- **Depende de:** tarefas 13 e 17

Pronto quando:

- [x] A inscrição por `/?origem=linkedin` e por `/?origem=instagram` grava a origem certa.
- [x] A inscrição por `/?convite=<codigo>` grava `indicacao` e mostra o aviso do briefing.
- [x] Sem esses dados no endereço, a origem é `direto` e não há aviso.

#### 19. Página "Seus convites"

- **Quem:** Dev Front
- **O que fazer:** Criar `/convites`, com o link e a contagem, e o link "Ver meus convites" no bloco do convite.
- **Arquivos:** `frontend/src/App.jsx`, `frontend/src/paginas/Convites.jsx`
- **Branch:** `feat/pagina-convites`
- **Depende de:** tarefas 14 e 22

Pronto quando:

- [ ] Os textos para 0, 1 e 2 convites estão iguais ao briefing.
- [ ] Chave errada ou ausente mostra "Não encontramos este convite. Confira o link.".
- [ ] Com a API parada, aparece o texto de erro ao carregar.
- [ ] A chave fica só depois do `#`, e a página tem `noindex`.

#### 35. Aviso só para convite que existe

- **Quem:** Dev Front
- **O que fazer:** Mostrar o aviso do convite só quando `POST /api/convite-existe` responder `true`.
- **Arquivos:** `frontend/src/componentes/Formulario.jsx`, `frontend/src/api.js`
- **Branch:** `feat/aviso-convite`
- **Depende de:** tarefas 34 e 19

Pronto quando:

- [ ] Convite de alguém na lista mostra o aviso.
- [ ] Código que não existe não mostra o aviso, e a inscrição grava `direto`.
- [ ] Com a API parada, não há aviso, e o formulário funciona como antes.

#### 20. Pergunta opcional

- **Quem:** Dev Front
- **O que fazer:** Mostrar "O que você estuda?" depois da inscrição salva.
- **Arquivos:** `frontend/src/componentes/Pergunta.jsx`, `frontend/src/api.js`
- **Branch:** `feat/pergunta`
- **Depende de:** tarefas 15 e 35

Pronto quando:

- [ ] Responder salva uma opção e mostra o agradecimento.
- [ ] "Pular" esconde a pergunta, e a inscrição continua salva.
- [ ] Com a API parada, aparece o texto de erro, e dá para tentar de novo.

#### 21. Página de privacidade

- **Quem:** Dev Front
- **O que fazer:** Criar `/privacidade` e os links "Privacidade" no rodapé e perto do formulário. A parte "Como pedir a exclusão" entra na tarefa 22, junto com o formulário.
- **Arquivos:** `frontend/src/App.jsx`, `frontend/src/paginas/Privacidade.jsx`, rodapé e formulário
- **Branch:** `feat/privacidade`
- **Depende de:** tarefa 18

Pronto quando:

- [ ] O texto está igual ao briefing, menos a parte da exclusão.
- [ ] Os dois links abrem a página, e "Voltar ao início" volta.
- [ ] Ir e voltar mantém `origem` e `convite` no endereço.

#### 22. Formulário de exclusão

- **Quem:** Dev Front
- **O que fazer:** Adicionar "Como pedir a exclusão" à página de privacidade, com o formulário e a confirmação.
- **Arquivos:** `frontend/src/paginas/Privacidade.jsx`, `frontend/src/api.js`
- **Branch:** `feat/exclusao`
- **Depende de:** tarefas 16 e 21

Pronto quando:

- [ ] "Sim, apagar" remove o e-mail da lista, e o resultado aparece.
- [ ] "Cancelar" não apaga nada.
- [ ] O resultado é igual para e-mail que não está na lista.
- [ ] E-mail inválido e API parada mostram cada um o seu erro.

#### 23. Ícone do site

- **Quem:** Dev Front
- **O que fazer:** Criar o ícone em índigo e branco.
- **Arquivos:** `frontend/public/`, `frontend/index.html`
- **Branch:** `feat/icone`
- **Depende de:** tarefa 20

Pronto quando:

- [ ] O ícone aparece na aba de todas as páginas.
- [ ] O símbolo é legível em 16 x 16.

#### 24. Prévia do link nas redes

- **Quem:** Dev Front
- **O que fazer:** Adicionar título, descrição e imagem para quando o link for postado.
- **Arquivos:** `frontend/public/`, `frontend/index.html`
- **Branch:** `feat/compartilhamento`
- **Depende de:** tarefas 10 e 23

Pronto quando:

- [ ] Título, descrição e texto da imagem estão iguais ao briefing.
- [ ] A imagem tem 1200 x 630 e continua legível em tamanho pequeno.
- [ ] Depois do merge, o endereço completo da imagem abre no site público.

#### 25. API: entrada no painel com senha

- **Quem:** Dev Back
- **O que fazer:** Criar `POST /api/painel/entrar` e `POST /api/painel/sair`, com a sessão da seção 7.3.
- **Arquivos:** `backend/main.py`, `backend/painel.py`, `backend/banco.py`
- **Branch:** `feat/api-painel-entrada`
- **Depende de:** tarefa 15

Pronto quando:

- [ ] Senha certa responde `204` com o cookie da seção 7.3.
- [ ] Senha errada ou vazia responde `401`.
- [ ] Sem `PAINEL_SENHA`, a resposta é `503`.
- [ ] Sair apaga a sessão no banco.

**Antes do merge:** avisar o Gabriel e esperar a resposta, porque ele vai trocar a senha do painel na Vercel.

#### 26. API: limite de tentativas

- **Quem:** Dev Back
- **O que fazer:** Bloquear novas entradas depois de 10 senhas erradas em 15 minutos.
- **Arquivos:** `backend/painel.py`, `backend/banco.py`
- **Branch:** `feat/api-painel-limite`
- **Depende de:** tarefa 25

Pronto quando:

- [ ] Depois de 10 erros, a próxima tentativa responde `429`, mesmo com a senha certa.
- [ ] Depois de 15 minutos, a entrada volta a funcionar.
- [ ] Nenhum endereço IP é guardado.

#### 27. API: números do painel

- **Quem:** Dev Back
- **O que fazer:** Criar `GET /api/painel`.
- **Arquivos:** `backend/painel.py`, `backend/banco.py`
- **Branch:** `feat/api-painel-numeros`
- **Depende de:** tarefa 26

Pronto quando:

- [ ] Com a sessão, responde o JSON da seção 7.3, e os números batem com os inscritos de teste.
- [ ] Sem cookie responde `sem_acesso`, e com sessão vencida responde `acesso_terminou`.
- [ ] Nenhum e-mail aparece na resposta.

#### 28. Tela de senha do painel

- **Quem:** Dev Front
- **O que fazer:** Pedir a senha em `/painel` e mostrar o total só depois da entrada.
- **Arquivos:** `frontend/src/paginas/Painel.jsx`, `frontend/src/api.js`
- **Branch:** `feat/painel-senha`
- **Depende de:** tarefas 24 e 27

Pronto quando:

- [ ] Sem entrar, nenhum número aparece.
- [ ] Senha errada, muitas tentativas e acesso terminado mostram cada um o seu texto.
- [ ] Depois de entrar, o total é igual ao da API, e recarregar mantém o acesso.
- [ ] "Sair" volta para a tela de senha.
- [ ] A página tem `noindex`.

#### 29. Painel: inscritos por dia

- **Quem:** Dev Front
- **O que fazer:** Adicionar o bloco "Inscritos por dia".
- **Arquivos:** `frontend/src/paginas/Painel.jsx`, `frontend/src/estilo.css`
- **Branch:** `feat/painel-dias`
- **Depende de:** tarefa 28

Pronto quando:

- [ ] Os dias e os totais são iguais aos da API, do mais novo para o mais antigo.
- [ ] O bloco é legível em 360 px, sem rolagem horizontal.

#### 30. Painel: de onde vieram

- **Quem:** Dev Front
- **O que fazer:** Adicionar o bloco "De onde vieram".
- **Arquivos:** `frontend/src/paginas/Painel.jsx`, `frontend/src/estilo.css`
- **Branch:** `feat/painel-origem`
- **Depende de:** tarefa 29

Pronto quando:

- [ ] As 4 origens aparecem, também quando o número é 0.
- [ ] A soma é igual ao total de inscritos.

#### 31. Painel: indicações

- **Quem:** Dev Front
- **O que fazer:** Adicionar o bloco "Indicações".
- **Arquivos:** `frontend/src/paginas/Painel.jsx`, `frontend/src/estilo.css`
- **Branch:** `feat/painel-indicacoes`
- **Depende de:** tarefa 30

Pronto quando:

- [ ] Os dois números são iguais aos da API.
- [ ] Nenhum nome, e-mail ou código aparece.

#### 32. Painel: o que estudam

- **Quem:** Dev Front
- **O que fazer:** Adicionar o bloco "O que estudam".
- **Arquivos:** `frontend/src/paginas/Painel.jsx`, `frontend/src/estilo.css`
- **Branch:** `feat/painel-estudos`
- **Depende de:** tarefa 31

Pronto quando:

- [ ] As 4 opções e "Sem resposta" aparecem, também quando o número é 0.
- [ ] A soma é igual ao total de inscritos.

#### 33. Fechar a rota aberta do total

- **Quem:** Dev Back
- **O que fazer:** Remover `GET /api/inscritos/total`.
- **Arquivos:** `backend/main.py`, `backend/README.md`
- **Branch:** `feat/fechar-total`
- **Depende de:** tarefa 28

Pronto quando:

- [ ] A rota responde `404`.
- [ ] O painel com senha continua mostrando o total.
- [ ] Sem a senha, nenhuma rota da API mostra números.
