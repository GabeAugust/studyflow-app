# Plano técnico: StudyFlow App, versão 1

Este plano transforma o `briefing.md` (versão 3, com a fase 4: visual profissional) em tarefas. Os textos das telas ficam no briefing: copie de lá, sem mudanças. O que vem depois está no `roadmap.md` e não entra agora. O plano do teste (lista de espera) está no histórico do repositório `GabeAugust/studyflow`.

## 1. Autorização e escopo

Palavras do Gabriel, dono do projeto, enviadas pelo Marketing:

> "Quero o StudyFlow funcionando de verdade, para um estudante criar conta e organizar os estudos. Este pedido substitui a lista de espera como objetivo e libera a equipe a construir o app."

**Entra:** conta, matérias, metas da semana, tempo livre, plano de hoje, registrar estudo, progresso com sequência, privacidade e apagar a conta (briefing, seção 4).

**Fora do escopo:** recuperar senha, login com Google, app de celular, lembretes, recursos pagos, grupos, trilhas, parcerias, envio de e-mail e ferramentas de medir visitas. Nenhum gasto, plano pago ou cartão sem aprovação do Gabriel.

## 2. Decisões técnicas

| Tema | Decisão | Motivo |
| --- | --- | --- |
| Base do código | Cópia do teste final (`GabeAugust/studyflow`, commit `be8a065`), já aprovado pelo QA | Traz a privacidade, a exclusão da lista de espera, o ícone e a prévia de compartilhamento |
| Front-end | React com Vite, em JavaScript. Rotas por `window.location.pathname` com `history.pushState`, sem biblioteca | Poucas telas |
| Back-end | FastAPI em Python. Na Vercel, `api/index.py` importa `backend/main.py` | Igual ao teste |
| Banco no computador | SQLite (`backend/studyflow.db`) | Roda sem conta e sem internet |
| Banco do app | Neon novo, só do app. Ramo `main` para produção e ramo `preview` para as prévias dos PRs | Teste e dado real nunca se misturam. Ramos são grátis no Neon |
| Lista de espera | Fica no banco do teste. Só a exclusão usa esse banco, pela variável `LISTA_DATABASE_URL` (só em produção). No fim, o site do teste para de aceitar e-mails e manda as visitas para o app (tarefa 28) | Os e-mails não saem de lá e a exclusão prometida continua funcionando |
| Senha | Argon2id com `argon2-cffi` (padrões da biblioteca) | Pedido de segurança. Tem pacote pronto para Python 3.14 |
| Sessão | Cookie `sessao`, valor aleatório. O banco guarda só o SHA-256 dele | Quem lê o banco não consegue entrar como ninguém |
| Datas | Dia em `America/Sao_Paulo` (`zoneinfo` + pacote `tzdata`). Semana de segunda a domingo | Briefing 5.2 |
| IDs | Números inteiros. Toda consulta filtra pelo dono | A proteção é o filtro, não o número difícil |
| Visual (fase 4) | Tailwind CSS 4 (`@tailwindcss/vite`), componentes do shadcn/ui em JavaScript (`components.json` com `"tsx": false`), ícones `lucide-react`. Cores do briefing 7.2 como variáveis CSS, com modo escuro por `prefers-color-scheme` | Pedido do Gabriel. shadcn/ui usa Radix, que já cuida de foco e teclado. Sem botão de tema, nada fica salvo no navegador |
| Fonte | Inter pelo pacote `@fontsource-variable/inter`, servida pelo próprio app, com a fonte do sistema como reserva | Grátis. Sem pedido a Google Fonts, então a privacidade (6.13) continua certa |
| Navegador | Só o cookie de sessão. Nada em `localStorage`, `sessionStorage` ou outro cookie | O texto de privacidade (6.13) diz isso |

## 3. Como trabalhamos

- Cada tarefa entrega uma coisa só e vira um PR só, pequeno.
- Back-end e front-end ficam em tarefas separadas. O contrato da API (seção 6) vem antes das duas.
- Cada Dev recebe uma tarefa por vez. A próxima só sai depois do merge da anterior.
- Os dois Devs trabalham ao mesmo tempo quando não há dependência.
- A `main` funciona depois de cada merge.
- A cada merge, o CTO atualiza o estado na seção 11.

Passos de cada tarefa:

1. O Dev cria a branch na sua pasta (`studyflow-app-back`, `studyflow-app-front`):

   ```bash
   git fetch origin
   git switch --no-track -c <branch> origin/main
   ```

2. O Dev abre o PR com `--repo GabeAugust/studyflow-app` e envia o link ao QA.
3. O QA testa os itens de "Pronto quando" na pasta `studyflow-app-qa` e comenta no PR. Até o projeto da Vercel existir, testa no computador. Depois, também na prévia do PR.
4. Aprovado, o QA avisa o CTO. O CTO revisa, faz o merge e atualiza o plano. A Vercel publica a `main`.

Dúvida técnica: CTO. Dúvida de texto ou produto: Marketing. Ninguém muda o contrato sem o CTO.

## 4. Pastas

```text
studyflow-app/
├── api/index.py          # entrada da API na Vercel
├── backend/
│   ├── main.py           # app FastAPI, erros comuns, exclusão da lista
│   ├── banco.py          # conexão, tabelas, data de hoje
│   ├── conta.py          # criar conta, entrar, sair, apagar conta
│   ├── materias.py
│   ├── metas.py
│   ├── tempo_livre.py
│   ├── registros.py
│   └── plano.py          # plano de hoje, sequência e progresso
├── frontend/src/
│   ├── App.jsx           # escolhe a página pelo endereço
│   ├── api.js            # chamadas à API
│   ├── tempo.js          # formata "45 min", "1 h", "1 h 30 min"
│   ├── componentes/
│   └── paginas/
├── vercel.json
├── requirements.txt      # pacotes Python (a Vercel lê este)
└── briefing.md · roadmap.md · plano.md · README.md
```

Cada Dev mexe só nos arquivos da sua tarefa. Arquivo novo fora desta lista é combinado com o CTO.

## 5. Banco de dados

O mesmo SQL roda no SQLite e no Postgres (o `banco.py` troca `?` por `%s`). Onde a sintaxe muda (chave automática), o `banco.py` escolhe a versão certa. No SQLite, ligar `PRAGMA foreign_keys = ON` em cada conexão.

Cada tarefa cria só as suas tabelas, com `CREATE TABLE IF NOT EXISTS`, ao iniciar a API.

| Tabela | Colunas | Tarefa |
| --- | --- | --- |
| `inscritos` | Igual ao teste. Só a exclusão usa | já existe |
| `usuarios` | `id` (chave automática), `nome` (até 60), `email` (único, minúsculo), `senha_hash`, `criado_em` (UTC) | 4 |
| `sessoes_usuario` | `hash` (chave, SHA-256 do cookie), `usuario_id` → usuarios ON DELETE CASCADE, `vence_em` (UTC) | 4 |
| `tentativas_login` | `chave` (SHA-256 do e-mail digitado, já limpo), `feito_em` (UTC) | 6 |
| `materias` | `id`, `usuario_id` → usuarios CASCADE, `nome` (até 60), `tipo`, `cor`, `criado_em` | 10 |
| `metas` | `id`, `usuario_id` → usuarios CASCADE, `materia_id` → materias CASCADE, `semana` (data da segunda, `AAAA-MM-DD`), `tipo` (`tempo` ou `tarefa`), `alvo_min` (só tempo), `descricao` (só tarefa), `concluida` (0/1, só tarefa), `criado_em` | 12 |
| `tempo_livre` | `usuario_id` (chave) → usuarios CASCADE, `seg`, `ter`, `qua`, `qui`, `sex`, `sab`, `dom` (minutos) | 16 |
| `registros` | `id`, `usuario_id` → usuarios CASCADE, `materia_id` → materias CASCADE, `minutos`, `dia` (`AAAA-MM-DD`), `criado_em` | 18 |

- Os nomes `sessoes_usuario` e `tentativas_login` não repetem as tabelas `sessoes` e `tentativas` do painel antigo.
- Registro não aponta para meta. Por isso, apagar uma meta não apaga registros.
- O tempo feito numa meta de tempo nunca é guardado. É sempre a soma dos registros da matéria na semana da meta.

**Data de hoje:** uma função só, `banco.hoje()`, devolve a data em `America/Sao_Paulo`. Para testar dias da semana, o QA pode fixar a data com a variável `STUDYFLOW_HOJE=AAAA-MM-DD`. Ela só vale no computador: com `VERCEL` definida, é ignorada.

## 6. Contrato da API

### 6.1 Regras comuns

- Todo corpo é JSON. `POST`, `PUT` e `PATCH` sem `Content-Type: application/json` ou com JSON quebrado: `422 dados_invalidos`.
- Erro sempre neste formato: `{"erro": "<codigo>", "mensagem": "<texto>"}`. O front mostra o texto da tela (briefing), escolhido pelo código.
- Toda resposta de `/api/*` leva `Cache-Control: no-store`.
- Banco fora do ar: `503 indisponivel`, sem detalhes do erro.
- Rota que não existe em `/api/*`: `404`.

| Código | Status | Quando |
| --- | --- | --- |
| `sem_sessao` | 401 | Sem cookie, cookie vencido ou desconhecido. Mensagem: "Sua sessão terminou. Entre de novo." |
| `nao_encontrado` | 404 | Item que não existe, que é de outra pessoa, ou id que não é número. Mensagem: "Não encontramos este item." |
| `dados_invalidos` | 422 | Campo faltando, tipo errado, valor fora da lista |
| `indisponivel` | 503 | Banco fora do ar |

**Dono dos dados.** Toda rota com sessão filtra por `usuario_id` da sessão em toda consulta, inclusive nos ids que vêm no corpo (`materia_id`, `concluir_meta_id`). Item de outra pessoa responde igual a item que não existe: `404 nao_encontrado`. Nunca `403`, para não confirmar que o item existe.

### 6.2 Sessão e cookie

- Valor: `secrets.token_urlsafe(32)`. O banco guarda só o SHA-256.
- Cookie `sessao`: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age` de 30 dias. `Secure` sempre que `VERCEL` estiver definida (produção e prévia).
- Sessão vencida é apagada quando aparece.
- Criar conta e entrar criam uma sessão nova. Sair apaga a sessão. Apagar a conta apaga todas as sessões dela.

### 6.3 Limite de tentativas

- Cada senha errada (em entrar ou em apagar a conta) grava uma linha em `tentativas_login` com o SHA-256 do e-mail.
- Com 5 erros nos últimos 15 minutos para o mesmo e-mail, a rota responde `429 muitas_tentativas` sem conferir a senha.
- Entrar com sucesso apaga as tentativas daquele e-mail. Linhas com mais de 15 minutos são apagadas a cada tentativa.
- Não guarda IP nem nada do navegador.
- E-mail que não existe também conta, e o tempo de resposta é parecido (confere a senha contra um hash falso). Assim o erro não revela se o e-mail existe.

### 6.4 Conta

| Rota | Corpo | Sucesso | Erros |
| --- | --- | --- | --- |
| `POST /api/conta` | `{nome, email, senha}` | `201 {nome, email}` e cookie | `422 nome_vazio`, `422 email_invalido`, `422 senha_curta`, `409 email_repetido` |
| `GET /api/conta` | — | `200 {nome, email}` | `401 sem_sessao` |
| `POST /api/sessao` | `{email, senha}` | `200 {nome, email}` e cookie | `401 dados_incorretos`, `429 muitas_tentativas` |
| `DELETE /api/sessao` | — | `204`, apaga o cookie e a sessão | — (sem sessão também dá 204) |
| `POST /api/conta/apagar` | `{senha}` | `204`, apaga tudo e o cookie | `401 sem_sessao`, `403 senha_incorreta`, `429 muitas_tentativas` |

- `nome`: espaços nas pontas saem. Vazio: `nome_vazio`. Mais de 60 caracteres: `dados_invalidos` (o campo da tela já limita a 60).
- `email`: espaços nas pontas saem e vira minúsculo. Mesma regra de formato do teste.
- `senha`: de 10 a 128 caracteres. Menos de 10: `senha_curta`. Mais de 128: `dados_invalidos`. A senha nunca vai para o registro (log), nem em erro.
- Em `POST /api/sessao`, qualquer corpo errado responde `401 dados_incorretos`.
- `POST /api/conta/apagar` apaga a linha de `usuarios`. O banco apaga o resto em cascata. Não mexe em `inscritos`.

### 6.5 Matérias

Objeto: `{id, nome, tipo, cor}`. `tipo`: `faculdade`, `curso` ou `projeto`. `cor`: `indigo`, `verde`, `ambar`, `rosa`, `azul` ou `laranja`.

| Rota | Corpo | Sucesso | Erros |
| --- | --- | --- | --- |
| `GET /api/materias` | — | `200 [matéria]`, da mais antiga para a mais nova | — |
| `POST /api/materias` | `{nome, tipo, cor}` | `201 matéria` | `422 nome_vazio`, `422 nome_longo`, `422 dados_invalidos` |
| `PUT /api/materias/{id}` | `{nome, tipo, cor}` | `200 matéria` | os mesmos e `404` |
| `DELETE /api/materias/{id}` | — | `204`, apaga as metas e os registros dela | `404` |

### 6.6 Metas

Objeto meta:

```json
{"id": 7, "materia_id": 3, "materia_nome": "Banco de Dados", "materia_cor": "verde",
 "tipo": "tempo", "alvo_min": 300, "descricao": null, "feito_min": 90, "concluida": false}
```

- Meta de tempo: `descricao` é `null`, `feito_min` é a soma dos registros da matéria na semana, `concluida` é `feito_min >= alvo_min`.
- Meta de tarefa: `alvo_min` e `feito_min` são `null`, `concluida` é a marcação da pessoa.
- Todas as rotas de metas só enxergam a semana atual. Meta de outra semana dá `404`.

| Rota | Corpo | Sucesso | Erros |
| --- | --- | --- | --- |
| `GET /api/metas` | — | `200 {semana_inicio, semana_fim, metas: [meta]}`, da mais antiga para a mais nova | — |
| `POST /api/metas` | `{materia_id, tipo, alvo_min}` ou `{materia_id, tipo, descricao}` | `201 meta` | `422 tempo_fora` (fora de 15 a 2400), `422 tarefa_vazia`, `422 tarefa_longa` (mais de 80), `422 dados_invalidos`, `404` (matéria) |
| `PUT /api/metas/{id}` | igual ao `POST` | `200 meta` (a marcação de concluída se mantém se continuar tarefa) | os mesmos |
| `PATCH /api/metas/{id}/concluida` | `{concluida: true/false}` | `200 meta` | `422 dados_invalidos` (meta de tempo), `404` |
| `DELETE /api/metas/{id}` | — | `204`. Os registros ficam | `404` |
| `POST /api/metas/repetir` | — | `200 {copiadas: n}` | `409 nada_para_repetir` |

Repetir: copia as metas da semana anterior para a atual, com tarefas desmarcadas. Pula a meta que já existe igual na semana atual (mesma matéria, tipo, alvo ou descrição). Apertar duas vezes não duplica. Se a semana anterior não tem metas: `409`.

### 6.7 Tempo livre

| Rota | Corpo | Sucesso | Erros |
| --- | --- | --- | --- |
| `GET /api/tempo-livre` | — | `200 {dias: [seg, ter, qua, qui, sex, sab, dom]}` ou `{dias: null}` se nunca salvou | — |
| `PUT /api/tempo-livre` | `{dias: [7 inteiros]}` | `200 {dias}` | `422 fora_do_limite` (fora de 0 a 720), `422 dados_invalidos` (não são 7 inteiros) |

### 6.8 Registros

Objeto: `{id, materia_id, materia_nome, materia_cor, minutos, dia}`.

| Rota | Corpo | Sucesso | Erros |
| --- | --- | --- | --- |
| `GET /api/registros` | — | `200 [registro]` de hoje e dos 6 dias anteriores, do mais novo para o mais antigo | — |
| `POST /api/registros` | `{materia_id, minutos, dia, concluir_meta_id?}` | `201 registro` | `422 tempo_fora` (fora de 5 a 720), `422 dia_invalido` (futuro ou antes de 6 dias atrás), `422 dados_invalidos`, `404` |
| `DELETE /api/registros/{id}` | — | `204` | `404` |

- `concluir_meta_id` (opcional): meta de tarefa da semana atual, da mesma matéria. Fica concluída no mesmo pedido. Meta de outra matéria ou de tempo: `422 dados_invalidos`. Meta de outra pessoa: `404`.
- Apagar um registro volta atrás as metas de tempo sozinho (a soma muda). A tarefa marcada continua marcada. A pessoa pode desmarcar na tela de metas.

### 6.9 Progresso

`GET /api/progresso` → `200 {metas: [meta], sequencia: n, registros: [registro]}`. As listas são as mesmas de `GET /api/metas` e `GET /api/registros`.

**Sequência:**

1. Começa hoje, se hoje tem registro. Senão, começa ontem.
2. Anda um dia para trás de cada vez. Dia com registro soma 1.
3. Dia sem registro e com 0 minutos de tempo livre (dia de folga) não soma e não quebra.
4. Para no primeiro dia sem registro que não é de folga, ou antes do registro mais antigo.

- O dia de folga usa o tempo livre atual. Se a pessoa nunca salvou o tempo livre, nenhum dia é de folga.

### 6.10 Plano de hoje

`GET /api/hoje` →

```json
{"nome": "Ana", "hoje": "2026-12-16", "estado": "plano",
 "livre_dia": 60, "livre_hoje": 40,
 "blocos": [{"meta_id": 7, "materia_id": 3, "materia_nome": "Banco de Dados", "materia_cor": "verde", "minutos": 40}],
 "tarefas": [{"meta_id": 9, "materia_id": 5, "descricao": "Terminar o módulo 3", "materia_nome": "Algoritmos", "materia_cor": "rosa"}],
 "sequencia": 2, "semana_min": 95}
```

- `semana_min`: soma dos minutos dos registros da pessoa de segunda-feira desta semana até hoje. Vem em todos os estados (`0` se não há registro). Usado no cartão "Nesta semana" (fase 4).

- `livre_dia`: tempo livre de hoje. `livre_hoje`: o que sobra depois do estudo já registrado hoje. Ambos `null` se o tempo livre nunca foi salvo.
- `tarefas`: metas de tarefa abertas da semana. Vêm em todos os estados.
- `estado`, conferido nesta ordem (o primeiro que valer):

| Estado | Quando | Texto (briefing 6.5) |
| --- | --- | --- |
| `sem_materias` | Nenhuma matéria | Comece cadastrando o que você estuda. |
| `sem_metas` | Nenhuma meta na semana | Defina suas metas da semana para montar o plano. |
| `sem_tempo_livre` | Tempo livre nunca salvo | Diga quanto tempo você tem para estudar em cada dia. |
| `todas_cumpridas` | Todas as metas de tempo cumpridas e todas as tarefas concluídas | Todas as metas da semana estão cumpridas. Mandou bem! |
| `folga` | Tempo livre de hoje é 0 | Hoje é dia de folga. Descanse, ou registre um estudo extra. |
| `tempo_usado` | Já tem estudo hoje e `livre_hoje` é menor que 15 | Você já usou o tempo de hoje. Bom trabalho! |
| `plano` | Os outros casos | Blocos (pode vir sem blocos, por exemplo se só há tarefas abertas) |

**Fórmula (seção 5.6 do briefing).** Tudo em minutos inteiros.

```text
i      = dia da semana de hoje (seg = 0 … dom = 6)
L[k]   = tempo livre do dia k
LT     = L[0] + … + L[6]          (total da semana)
LA     = L[0] + … + L[i]          (até o fim de hoje)
S      = minutos registrados com dia = hoje, em todas as matérias
R      = max(0, L[i] − S)         → livre_hoje             (regra 5)

Para cada meta de tempo da semana com feito F < alvo T:  (regra 1)
  falta    = T − F
  esperado = T × LA / LT, arredondado para cima → (T*LA + LT - 1) // LT
  atraso   = esperado − F                           (pode ser 0 ou negativo)

Ordem: maior atraso primeiro; empate: maior falta; empate: meta mais antiga.  (regra 2)

Passo 1, em ordem, só metas com atraso > 0:
  b = min(atraso, falta, R), arredondado para baixo a múltiplo de 5
  se b ≥ 15: bloco = b; R = R − b                   (regras 3 e 4)
Passo 2, se R ≥ 15, em ordem, todas as metas:
  extra = min(falta − bloco, R), arredondado para baixo a múltiplo de 5
  se extra > 0 e bloco + extra ≥ 15: bloco = bloco + extra; R = R − extra
Blocos com 0 não aparecem. A ordem dos blocos é a ordem acima.
```

- O `F` inclui o estudo de hoje. O `S` sai do tempo livre de hoje. Assim, cada minuto registrado conta uma vez só.
- "Esperado" é quanto da meta deveria estar feito até o fim de hoje, na proporção do tempo livre da semana. Assim, dia de folga não deixa a meta "atrasada".
- O plano não é guardado. É calculado a cada pedido, então muda sozinho quando há registro (regra 7).
- Meta com menos de 15 minutos faltando não aparece em bloco (regra 4).

### 6.11 Exemplos (o QA testa com `STUDYFLOW_HOJE=2026-12-16`, uma quarta-feira)

Plano de hoje (`i = 2`):

| # | Tempo livre | Metas e feito | Registrado hoje | Resultado esperado |
| --- | --- | --- | --- | --- |
| 1 | seg–sex 60, sáb 120, dom 0 (LT 420, LA 180) | BD tempo 300, feito 60 antes de hoje. Redes tempo 120, feito 60. Algoritmos tarefa aberta | 0 | `livre_hoje` 60. Blocos: BD 60 (atraso 69). Redes fora (atraso −8, sem tempo sobrando). Tarefas: Algoritmos |
| 2 | igual ao 1 | igual ao 1 | 20 min de BD | `livre_hoje` 40. Blocos: BD 40 |
| 3 | todos os dias 120 (LT 840, LA 360) | A tempo 180, feito 0. B tempo 120, feito 0. C tempo 60, feito 50 | 0 | Blocos: A 75 (atraso 78), B 45 (atraso 52, limitado ao que sobrou). C fora (falta 10) |
| 4 | todos os dias 180 (LT 1260, LA 540) | igual ao 3 | 0 | Passo 1: A 75, B 50. Passo 2: A + 55. Blocos: A 130 ("2 h 10 min"), B 50 |
| 5 | quarta 0 | alguma meta aberta | 0 | `estado` `folga` |
| 6 | quarta 60 | alguma meta aberta depois do registro | 60 min | `estado` `tempo_usado` |
| 7 | quarta > 0 | todas as metas de tempo cumpridas e tarefas concluídas | — | `estado` `todas_cumpridas` |
| 8 | qualquer | nenhuma matéria | — | `estado` `sem_materias` |
| 9 | qualquer | matérias, mas nenhuma meta nesta semana | — | `estado` `sem_metas` |
| 10 | nunca salvo | matéria e meta aberta | — | `estado` `sem_tempo_livre`, `livre_dia` e `livre_hoje` `null` |
| 11 | quarta 60 | só uma tarefa aberta, nenhuma meta de tempo | 0 | `estado` `plano`, `blocos` vazio, a tarefa em `tarefas` |
| 12 | todos os dias 120 (LT 840, LA 360) | A tempo 60, feito 0. X tempo 70, feito 60 | 0 | Passo 1: A 25 (atraso 26). Passo 2: A + 35 = 60. X fica fora (extra 10, bloco + extra < 15). Blocos: só A 60 |

Sequência (tempo livre de todos os dias maior que 0, exceto onde dito):

| # | Dias com registro | Resultado |
| --- | --- | --- |
| 1 | 16, 15 e 14/12. Nada em 13/12 | 3 |
| 2 | 15 e 14/12. Nada hoje | 2 (conta até ontem) |
| 3 | 16 e 14/12. 15/12 é terça, e terça tem 0 min | 2 (folga não quebra) |
| 4 | Nada em 16 e 15/12 | 0 |
| 5 | 15 e 14/12. Nada hoje, e quarta tem 0 min | 2 (sem registro hoje, começa ontem) |
| 6 | 16 e 14/12. Nada em 15/12. Tempo livre nunca salvo | 1 (sem tempo livre, nenhum dia é folga) |

## 7. Rotas antigas e páginas

| Endereço | Comportamento |
| --- | --- |
| `/`, `/?origem=…`, `/?convite=…` | Página inicial. Os parâmetros são ignorados e nada é guardado. Quem já entrou vai para `/hoje` |
| `/painel`, `/convites` | Redirecionamento 308 para `/` no `vercel.json` (a lista e os convites continuam no site do teste) |
| `/criar-conta`, `/entrar` | Telas 6.2 e 6.3. Quem já entrou vai para `/hoje` |
| `/hoje`, `/metas`, `/materias`, `/progresso`, `/configuracoes` | Telas do app. Sem sessão, vão para `/entrar` |
| `/privacidade` | Tela 6.13, com ou sem sessão |
| Qualquer outro | "Página não encontrada." com o link "Voltar ao início" (6.14) |

- API antiga: `/api/inscritos`, `/api/convites`, `/api/convite-existe`, `/api/resposta` e `/api/painel*` saem (passam a dar 404). Só `/api/exclusao` fica, igual ao teste.
- "Registrar estudo" (6.9) abre como janela sobre a tela atual, sem endereço próprio.
- Quando uma chamada dá `401` numa tela do app, o front vai para `/entrar` e mostra "Sua sessão terminou. Entre de novo."
- O `vercel.json` manda `/api/(.*)` para a função e todo o resto para `/index.html`. Arquivos que existem (`/icone.svg`, `/assets/…`) continuam servidos antes.

## 8. Regras das telas

- Visual pela seção 7 do briefing (fase 4): cores dos modos claro e escuro, Inter, cartões, ícones, barra lateral a partir de 1024 px e abas embaixo no celular, telas vazias, animações. Contraste de pelo menos 4,5:1 e foco do teclado visível nos dois modos.
- Cada tela da fase 4 usa os componentes da base (tarefa 30). Classes do `estilo.css` antigo só nas telas ainda não refeitas. Ele sai na tarefa 37.
- Textos exatamente como no briefing, seção 6. Formato de tempo: `frontend/src/tempo.js` (`45 min`, `1 h`, `1 h 30 min`).
- Celular primeiro. Em `/hoje`, o plano e o botão "Registrar estudo" aparecem sem rolar numa tela de 360 × 640.
- Menu (6.4) fácil de alcançar com o polegar no celular. "Sair" chama `DELETE /api/sessao` e vai para `/`.
- Cor da matéria: bolinha ou faixa ao lado do nome, nunca no texto. O nome da cor ("Índigo", "Verde", "Âmbar", "Rosa", "Azul", "Laranja") fica para leitor de tela.
- Barras de progresso em verde `#10B981`, com o número em texto ao lado.
- `prefers-reduced-motion: reduce`: sem animação.
- Toda ação de apagar pede confirmação com o texto do briefing. Na confirmação, o foco vai para "Cancelar".
- Campos com rótulo visível, erros ligados ao campo (`aria-describedby`) e anunciados (`role="alert"` ou `aria-live`).
- Título da aba de cada tela como no briefing.

## 9. Testes no computador

- Back: `cd backend && python -m venv .venv && .venv/bin/pip install -r requirements.txt && .venv/bin/uvicorn main:app --port <porta>`.
- Front: `cd frontend && npm ci && API_PORTA=<porta do back> npm run dev -- --port <porta>`.
- Portas: Dev Back 8001, Dev Front 8000 e 5173, QA 8010 e 5183, CTO 8020 e 5193.
- Contas de teste só com e-mails `@exemplo.com`. Senha de teste gerada na hora e nunca escrita em PR, comentário ou mensagem.
- Teste de duas contas em toda tarefa de back com dados: a conta B tenta ler, mudar e apagar itens da conta A trocando os ids. Tudo responde `404` e nada muda.

## 10. Publicação

O Gabriel cria o projeto da Vercel e o banco Neon do app. Lista do que ele configura:

1. Vercel: projeto novo ligado a `GabeAugust/studyflow-app`, com as opções padrão (o `vercel.json` faz o resto).
2. Neon: projeto novo, plano grátis, com um ramo extra chamado `preview`.
3. Variáveis do projeto novo na Vercel:
   - `DATABASE_URL` em Production: ramo `main` do Neon novo.
   - `DATABASE_URL` em Preview: ramo `preview` do Neon novo.
   - `LISTA_DATABASE_URL` só em Production: o mesmo valor do `DATABASE_URL` do projeto do teste. Só copiar, sem mudar nada no projeto do teste.
4. Se as prévias pedirem login da Vercel, desligar "Vercel Authentication" em Deployment Protection, para o QA abrir.

Sem chave nova: a sessão não usa segredo. Nenhum valor passa por mensagem, código ou GitHub.

Até a Vercel existir, o QA testa no computador. Depois, testa também na prévia de cada PR (banco `preview`). No endereço público, só o teste final da tarefa 27.

## 11. Tarefas

| # | Tarefa | Quem | Depende de | Estado | PR |
| --- | --- | --- | --- | --- | --- |
| 0 | Ponto de partida: código final do teste e briefing v3 | CTO | — | pronta | — |
| 1 | API: só a exclusão da lista de espera | Dev Back | — | pronta | [#2](https://github.com/GabeAugust/studyflow-app/pull/2) |
| 2 | Página inicial do app | Dev Front | — | pronta | [#1](https://github.com/GabeAugust/studyflow-app/pull/1) |
| 3 | Rotas, página não encontrada e links antigos | Dev Front | 2 | pronta | [#3](https://github.com/GabeAugust/studyflow-app/pull/3) |
| 4 | API: criar conta, sessão e sair | Dev Back | 1 | pronta | [#5](https://github.com/GabeAugust/studyflow-app/pull/5) |
| 5 | Privacidade: texto novo | Dev Front | 3 | pronta | [#4](https://github.com/GabeAugust/studyflow-app/pull/4) |
| 6 | API: entrar e limite de tentativas | Dev Back | 4 | pronta | [#7](https://github.com/GabeAugust/studyflow-app/pull/7) |
| 7 | Tela: criar conta | Dev Front | 3, 4 | pronta | [#6](https://github.com/GabeAugust/studyflow-app/pull/6) |
| 8 | Tela: entrar | Dev Front | 6, 7 | pronta | [#8](https://github.com/GabeAugust/studyflow-app/pull/8) |
| 9 | Menu do app e acesso com sessão | Dev Front | 8 | pronta | [#10](https://github.com/GabeAugust/studyflow-app/pull/10) |
| 10 | API: matérias | Dev Back | 4 | pronta | [#9](https://github.com/GabeAugust/studyflow-app/pull/9) |
| 11 | Tela: matérias | Dev Front | 9, 10 | pronta | [#12](https://github.com/GabeAugust/studyflow-app/pull/12) |
| 12 | API: metas | Dev Back | 10 | pronta | [#11](https://github.com/GabeAugust/studyflow-app/pull/11) |
| 13 | Tela: metas | Dev Front | 11, 12 | pronta | [#14](https://github.com/GabeAugust/studyflow-app/pull/14) |
| 14 | API: repetir metas | Dev Back | 12 | pronta | [#13](https://github.com/GabeAugust/studyflow-app/pull/13) |
| 15 | Tela: repetir metas | Dev Front | 13, 14 | pronta | [#15](https://github.com/GabeAugust/studyflow-app/pull/15) |
| 16 | API: tempo livre | Dev Back | 4 | pronta | [#16](https://github.com/GabeAugust/studyflow-app/pull/16) |
| 17 | Tela: configurações e tempo livre | Dev Front | 9, 16 | pronta | [#17](https://github.com/GabeAugust/studyflow-app/pull/17) |
| 18 | API: registros | Dev Back | 12 | pronta | [#18](https://github.com/GabeAugust/studyflow-app/pull/18) |
| 19 | Janela: registrar estudo | Dev Front | 13, 18 | pronta | [#19](https://github.com/GabeAugust/studyflow-app/pull/19) |
| 20 | API: progresso e sequência | Dev Back | 16, 18 | pronta | [#22](https://github.com/GabeAugust/studyflow-app/pull/22) |
| 21 | API: plano de hoje | Dev Back | 20 | pronta | [#24](https://github.com/GabeAugust/studyflow-app/pull/24) |
| 22 | Tela: hoje | Dev Front | 17, 19, 21 | pronta | [#25](https://github.com/GabeAugust/studyflow-app/pull/25) |
| 23 | Tela: progresso | Dev Front | 19, 20 | pronta | [#23](https://github.com/GabeAugust/studyflow-app/pull/23) |
| 24 | API: apagar a conta | Dev Back | 6 | pronta | [#20](https://github.com/GabeAugust/studyflow-app/pull/20) |
| 25 | Tela: apagar a conta | Dev Front | 5, 17, 24 | pronta | [#21](https://github.com/GabeAugust/studyflow-app/pull/21) |
| 26 | Endereço do app no compartilhamento | Dev Front | 2 e o projeto da Vercel | pronta | [#26](https://github.com/GabeAugust/studyflow-app/pull/26) |
| 27 | Teste final e conta de teste do Gabriel | QA | todas | pronta | — |
| 28 | Site do teste manda as visitas para o app (repositório antigo) | Dev Front | 27 | pronta | [studyflow#38](https://github.com/GabeAugust/studyflow/pull/38) |
| 29 | API: minutos da semana no plano de hoje | Dev Back | 21 | pronta | [#27](https://github.com/GabeAugust/studyflow-app/pull/27) |
| 30 | Visual: base, menu e tela Hoje (o Gabriel aprova a prévia) | Dev Front | 22, 29 | pronta | [#28](https://github.com/GabeAugust/studyflow-app/pull/28) |
| 31 | Visual: tela Metas | Dev Front | 30 | pronta | [#29](https://github.com/GabeAugust/studyflow-app/pull/29) |
| 32 | Visual: tela Matérias | Dev Front | 30 | pronta | [#30](https://github.com/GabeAugust/studyflow-app/pull/30) |
| 33 | Visual: tela Progresso | Dev Front | 30 | pronta | [#31](https://github.com/GabeAugust/studyflow-app/pull/31) |
| 34 | Visual: tela Configurações | Dev Front | 30 | pronta | [#32](https://github.com/GabeAugust/studyflow-app/pull/32) |
| 35 | Visual: telas Criar conta e Entrar | Dev Front | 30, 36 | pronta | [#36](https://github.com/GabeAugust/studyflow-app/pull/36) |
| 36 | Visual: página inicial com prévia do app | Dev Front | 30 | pronta | [#35](https://github.com/GabeAugust/studyflow-app/pull/35) |
| 37 | Visual: Privacidade, página não encontrada e saída do CSS antigo | Dev Front | 31 a 36 | pronta | [#37](https://github.com/GabeAugust/studyflow-app/pull/37) |

Ordem (pedido do Gabriel): a fase 4 (29 a 37) vem antes do teste final (27) e da troca do site antigo (28). O Gabriel aprova só a prévia da tarefa 30. As outras seguem o fluxo normal: QA na prévia e merge do CTO.

### Detalhes

#### 1. API: só a exclusão da lista de espera

- **Quem:** Dev Back
- **O que fazer:** Tirar as rotas da inscrição, do convite, da pergunta e do painel (`backend/painel.py` sai). Manter `POST /api/exclusao` igual. Com `LISTA_DATABASE_URL`, a exclusão apaga no banco da lista e não cria tabela lá. Sem ela, usa a tabela `inscritos` do banco do app. Adicionar `Cache-Control: no-store` em `/api/*` e o formato de erro da seção 6.1.
- **Arquivos:** `backend/main.py`, `backend/banco.py`, `backend/painel.py`, `backend/README.md`
- **Branch:** `feat/api-so-exclusao`
- **Depende de:** nada

Pronto quando:

- [x] `/api/inscritos`, `/api/convites`, `/api/convite-existe`, `/api/resposta` e `/api/painel` dão 404.
- [x] `POST /api/exclusao` responde igual ao teste (200 com a mesma mensagem, exista o e-mail ou não; 422 para e-mail inválido) e apaga a linha.
- [x] Com `LISTA_DATABASE_URL` apontando para outro banco de teste, a linha some de lá, e o banco do app não muda.
- [x] Toda resposta de `/api/*` tem `Cache-Control: no-store`.

#### 2. Página inicial do app

- **Quem:** Dev Front
- **O que fazer:** Página inicial da seção 6.1: título, subtítulo, botões "Criar conta" (`/criar-conta`) e "Entrar" (`/entrar`), benefícios (seção 3), "Como funciona" e chamada final. Sai o formulário de e-mail, a pergunta e o aviso de convite (`Formulario.jsx`, `Pergunta.jsx`, `Convite.jsx`, `entrada.js`). Descrição do `index.html` (Google, `og:` e `twitter:`) com o texto da seção 6.15.
- **Arquivos:** `frontend/src/paginas/Inicio.jsx`, `frontend/src/componentes/*`, `frontend/src/entrada.js`, `frontend/src/api.js`, `frontend/index.html`, `frontend/src/estilo.css`
- **Branch:** `feat/inicio-app`
- **Depende de:** nada

Pronto quando:

- [x] Todos os textos da 6.1 e da seção 3 estão iguais ao briefing. Visual, cores, cartões e animações continuam.
- [x] Não há campo de e-mail na página inicial.
- [x] `/?origem=linkedin` e `/?convite=abc` abrem a página sem erro e sem nada no `localStorage`, `sessionStorage` ou cookie.
- [x] As três descrições do `index.html` têm o texto exato da 6.15.

#### 3. Rotas, página não encontrada e links antigos

- **Quem:** Dev Front
- **O que fazer:** Rotas da seção 7 no `App.jsx`, com navegação por `history.pushState` e o botão voltar funcionando. Página "Página não encontrada." (6.14). As páginas do painel e dos convites saem. No `vercel.json`: redirecionar `/painel` e `/convites` para `/` e mandar o resto para `/index.html`. As telas do app ainda não existem: por enquanto, `/criar-conta` e `/entrar` mostram só o título.
- **Arquivos:** `frontend/src/App.jsx`, `frontend/src/paginas/*`, `vercel.json`
- **Branch:** `feat/rotas-app`
- **Depende de:** tarefa 2

Pronto quando:

- [x] `/qualquer-coisa` mostra "Página não encontrada." e "Voltar ao início" leva a `/`.
- [x] `/painel` e `/convites` não mostram mais o painel nem os convites (no computador, mostram "Página não encontrada."; no `vercel.json`, redirecionam para `/`).
- [x] Os botões da página inicial levam a `/criar-conta` e `/entrar` sem recarregar a página, e o voltar do navegador funciona.
- [x] `/privacidade` continua abrindo, com o formulário de exclusão funcionando.

#### 4. API: criar conta, sessão e sair

- **Quem:** Dev Back
- **O que fazer:** Tabelas `usuarios` e `sessoes_usuario`. Rotas `POST /api/conta`, `GET /api/conta` e `DELETE /api/sessao` (seções 6.2 e 6.4). Senha com Argon2id (`argon2-cffi` no `requirements.txt` da raiz). Função de sessão reutilizável pelas próximas rotas (devolve o usuário ou `401 sem_sessao`).
- **Arquivos:** `backend/conta.py`, `backend/main.py`, `backend/banco.py`, `requirements.txt`
- **Branch:** `feat/api-conta`
- **Depende de:** tarefa 1

Pronto quando:

- [x] Criar conta dá 201 com cookie `sessao` `HttpOnly`, `SameSite=Lax`, `Path=/` (e `Secure` com `VERCEL` definida), e `GET /api/conta` devolve nome e e-mail.
- [x] `Ana@Exemplo.com ` e `ana@exemplo.com` são a mesma conta: a segunda dá `409 email_repetido`.
- [x] Nome vazio, e-mail inválido e senha com 9 caracteres dão os erros da tabela 6.4.
- [x] No banco, a senha começa com `$argon2id$` e a sessão guarda só o SHA-256 (o valor do cookie não aparece no banco).
- [x] `DELETE /api/sessao` apaga a sessão: o mesmo cookie depois dá `401 sem_sessao`.

#### 5. Privacidade: texto novo

- **Quem:** Dev Front
- **O que fazer:** Texto da seção 6.13 no lugar do atual. O formulário de exclusão da lista de espera continua igual, com os textos da versão 2. O botão "Apagar minha conta" entra na tarefa 25.
- **Arquivos:** `frontend/src/paginas/Privacidade.jsx`, `frontend/src/estilo.css`
- **Branch:** `feat/privacidade-app`
- **Depende de:** tarefa 3

Pronto quando:

- [x] O título da aba e todo o texto estão iguais à 6.13.
- [x] O formulário de exclusão funciona como antes (mensagens da versão 2).
- [x] O link "Privacidade" do rodapé leva a esta página.

#### 6. API: entrar e limite de tentativas

- **Quem:** Dev Back
- **O que fazer:** Tabela `tentativas_login`. Rota `POST /api/sessao` (6.4) e limite da seção 6.3, numa função que a tarefa 24 também usa.
- **Arquivos:** `backend/conta.py`, `backend/banco.py`
- **Branch:** `feat/api-entrar`
- **Depende de:** tarefa 4

Pronto quando:

- [x] Senha certa dá 200 com cookie novo. Senha errada e e-mail que não existe dão a mesma resposta: `401 dados_incorretos`.
- [x] Depois de 5 senhas erradas para um e-mail, a 6ª tentativa dá `429`, mesmo com a senha certa. Outro e-mail continua entrando.
- [x] Com as tentativas mais velhas que 15 minutos (o QA pode mudar `feito_em` no SQLite), a senha certa volta a entrar.
- [x] `tentativas_login` não guarda e-mail em texto, IP nem nada do navegador.

#### 7. Tela: criar conta

- **Quem:** Dev Front
- **O que fazer:** Tela 6.2 em `/criar-conta`. Campo de nome com limite de 60 caracteres e de senha com limite de 128. Ao criar, vai para `/hoje` (por enquanto, uma página só com "Oi, {nome}!"). Quem já tem sessão e abre `/criar-conta` vai para `/hoje`.
- **Arquivos:** `frontend/src/paginas/CriarConta.jsx`, `frontend/src/paginas/Hoje.jsx`, `frontend/src/api.js`, `frontend/src/App.jsx`, `frontend/src/estilo.css`
- **Branch:** `feat/tela-criar-conta`
- **Depende de:** tarefas 3 e 4

Pronto quando:

- [x] Todos os textos e erros da 6.2 aparecem iguais ao briefing, cada erro no seu campo.
- [x] Criar conta leva a `/hoje` com "Oi, {nome}!".
- [x] O botão mostra "Criando conta..." e não envia duas vezes.
- [x] Banco fora do ar mostra "Não foi possível criar sua conta. Tente de novo em instantes."

#### 8. Tela: entrar

- **Quem:** Dev Front
- **O que fazer:** Tela 6.3 em `/entrar`, com o aviso sobre a senha. Mostra "Sua sessão terminou. Entre de novo." quando chega de uma tela do app por `401`.
- **Arquivos:** `frontend/src/paginas/Entrar.jsx`, `frontend/src/api.js`, `frontend/src/App.jsx`, `frontend/src/estilo.css`
- **Branch:** `feat/tela-entrar`
- **Depende de:** tarefas 6 e 7

Pronto quando:

- [x] Todos os textos da 6.3 aparecem iguais ao briefing.
- [x] Senha certa leva a `/hoje`. Senha errada mostra "E-mail ou senha incorretos.".
- [x] Depois de 5 erros, aparece "Muitas tentativas. Espere alguns minutos e tente de novo."
- [x] O botão mostra "Entrando..." e não envia duas vezes.

#### 9. Menu do app e acesso com sessão

- **Quem:** Dev Front
- **O que fazer:** Menu 6.4 em todas as telas do app, com "Sair". Telas do app sem sessão vão para `/entrar`. Página inicial com sessão vai para `/hoje`. Quando uma chamada dá `401`, vai para `/entrar` com o aviso de sessão terminada. As telas ainda não feitas mostram só o título.
- **Arquivos:** `frontend/src/componentes/Menu.jsx`, `frontend/src/App.jsx`, `frontend/src/api.js`, `frontend/src/estilo.css`
- **Branch:** `feat/menu-app`
- **Depende de:** tarefa 8

Pronto quando:

- [x] Os 5 itens e "Sair" têm os textos da 6.4 e levam às telas certas. No celular (360 px), ficam no alcance do polegar.
- [x] Sem sessão, `/hoje`, `/metas`, `/materias`, `/progresso` e `/configuracoes` levam a `/entrar`.
- [x] Com sessão, `/` leva a `/hoje`.
- [x] "Sair" apaga a sessão e volta à página inicial. Voltar no navegador não mostra dados.

#### 10. API: matérias

- **Quem:** Dev Back
- **O que fazer:** Tabela `materias` e as rotas da seção 6.5, com o filtro de dono em todas.
- **Arquivos:** `backend/materias.py`, `backend/main.py`, `backend/banco.py`
- **Branch:** `feat/api-materias`
- **Depende de:** tarefa 4

Pronto quando:

- [x] Criar, listar, editar e apagar funcionam, com os erros da tabela 6.5 (nome vazio, 61 caracteres, tipo ou cor fora da lista).
- [x] Teste de duas contas: B não vê, não edita e não apaga matéria de A, trocando o id. Tudo dá `404` e nada muda.
- [x] Sem sessão, todas as rotas dão `401`.

#### 11. Tela: matérias

- **Quem:** Dev Front
- **O que fazer:** Tela 6.6 em `/materias`: lista, formulário de nova e de editar, cores com nome para leitor de tela, confirmação de apagar.
- **Arquivos:** `frontend/src/paginas/Materias.jsx`, `frontend/src/componentes/CorMateria.jsx`, `frontend/src/api.js`, `frontend/src/estilo.css`
- **Branch:** `feat/tela-materias`
- **Depende de:** tarefas 9 e 10

Pronto quando:

- [x] Todos os textos da 6.6 aparecem iguais ao briefing, inclusive lista vazia e mensagens de salvar e apagar.
- [x] As 6 cores aparecem como bolinha ou faixa, nunca no texto, e o leitor de tela diz o nome da cor.
- [x] Apagar pede a confirmação "Apagar {nome}? …" com foco em "Cancelar".

#### 12. API: metas

- **Quem:** Dev Back
- **O que fazer:** Tabela `metas` e as rotas da seção 6.6, menos repetir. `banco.hoje()` e a semana (seção 5), com `tzdata` no `requirements.txt`. `feito_min` volta 0 até a tarefa 18.
- **Arquivos:** `backend/metas.py`, `backend/main.py`, `backend/banco.py`, `requirements.txt`
- **Branch:** `feat/api-metas`
- **Depende de:** tarefa 10

Pronto quando:

- [x] Metas de tempo (15 a 2400) e de tarefa (até 80) são criadas, editadas, marcadas e apagadas, com os erros da tabela 6.6.
- [x] `semana_inicio` é a segunda-feira e `semana_fim` o domingo, pelo horário de Brasília (o QA testa com `STUDYFLOW_HOJE` num domingo e numa segunda).
- [x] Meta de uma semana passada não aparece e dá `404` em editar ou apagar.
- [x] Teste de duas contas: B não vê, não muda e não apaga meta de A, nem cria meta numa matéria de A. Tudo `404`.
- [x] Apagar a matéria apaga as metas dela.

#### 13. Tela: metas

- **Quem:** Dev Front
- **O que fazer:** Tela 6.7 em `/metas`, menos o botão de repetir. Tempo em horas e minutos. Criar `frontend/src/tempo.js`.
- **Arquivos:** `frontend/src/paginas/Metas.jsx`, `frontend/src/tempo.js`, `frontend/src/api.js`, `frontend/src/estilo.css`
- **Branch:** `feat/tela-metas`
- **Depende de:** tarefas 11 e 12

Pronto quando:

- [x] Todos os textos da 6.7 aparecem iguais ao briefing, menos os de repetir. "Semana de {dd/mm} a {dd/mm}" usa as datas da API.
- [x] Tempo aparece como "45 min", "1 h" e "1 h 30 min".
- [x] Sem matérias, aparece "Cadastre uma matéria antes de criar metas." e não dá para criar meta.
- [x] Marcar e desmarcar uma tarefa muda a etiqueta "Concluída" na hora.

#### 14. API: repetir metas

- **Quem:** Dev Back
- **O que fazer:** `POST /api/metas/repetir` (seção 6.6).
- **Arquivos:** `backend/metas.py`
- **Branch:** `feat/api-repetir-metas`
- **Depende de:** tarefa 12

Pronto quando:

- [x] As metas da semana passada viram metas desta semana, com tarefas desmarcadas e tempo feito da semana nova.
- [x] Apertar duas vezes não duplica.
- [x] Semana passada sem metas dá `409 nada_para_repetir`.
- [x] Só copia metas da própria pessoa (teste de duas contas).

#### 15. Tela: repetir metas

- **Quem:** Dev Front
- **O que fazer:** Botão "Repetir metas da semana passada" em `/metas`, com as mensagens da 6.7.
- **Arquivos:** `frontend/src/paginas/Metas.jsx`, `frontend/src/api.js`
- **Branch:** `feat/tela-repetir-metas`
- **Depende de:** tarefas 13 e 14

Pronto quando:

- [x] Com metas na semana passada, aparece "Metas da semana passada copiadas." e a lista atualiza.
- [x] Sem metas na semana passada, aparece "A semana passada não tem metas para copiar."

#### 16. API: tempo livre

- **Quem:** Dev Back
- **O que fazer:** Tabela `tempo_livre` e as rotas da seção 6.7.
- **Arquivos:** `backend/tempo_livre.py`, `backend/main.py`, `backend/banco.py`
- **Branch:** `feat/api-tempo-livre`
- **Depende de:** tarefa 4

Pronto quando:

- [x] Antes de salvar, `GET` devolve `{dias: null}`. Depois, os 7 valores salvos.
- [x] 0 e 720 são aceitos. −1, 721, 6 valores ou texto dão os erros da tabela 6.7.
- [x] Cada conta vê e muda só o seu tempo livre (teste de duas contas).

#### 17. Tela: configurações e tempo livre

- **Quem:** Dev Front
- **O que fazer:** Tela 6.11 em `/configuracoes` com a seção "Seu tempo livre" (6.8) e "Sua conta" (nome, e-mail e link "Privacidade"). O botão "Apagar minha conta" entra na tarefa 25.
- **Arquivos:** `frontend/src/paginas/Configuracoes.jsx`, `frontend/src/componentes/TempoLivre.jsx`, `frontend/src/api.js`, `frontend/src/estilo.css`
- **Branch:** `feat/tela-configuracoes`
- **Depende de:** tarefas 9 e 16

Pronto quando:

- [x] Todos os textos da 6.8 e da 6.11 aparecem iguais ao briefing.
- [x] "Total na semana: {tempo}" muda enquanto a pessoa digita.
- [x] Valor fora de 0 a 720 mostra "Use de 0 a 720 minutos por dia." e não salva.
- [x] O componente de tempo livre funciona sozinho (a tela Hoje usa na tarefa 22).

#### 18. API: registros

- **Quem:** Dev Back
- **O que fazer:** Tabela `registros` e as rotas da seção 6.8, com `concluir_meta_id`. `feito_min` das metas de tempo passa a somar os registros.
- **Arquivos:** `backend/registros.py`, `backend/metas.py`, `backend/main.py`, `backend/banco.py`
- **Branch:** `feat/api-registros`
- **Depende de:** tarefa 12

Pronto quando:

- [x] Registrar 5 e 720 minutos funciona. 4 e 721 dão `tempo_fora`. Amanhã e 7 dias atrás dão `dia_invalido`.
- [x] Registrar soma no `feito_min` da meta de tempo da matéria. Apagar o registro tira.
- [x] `concluir_meta_id` marca a tarefa da mesma matéria. Tarefa de outra matéria dá `422`.
- [x] Teste de duas contas: B não registra em matéria de A, não conclui tarefa de A, não lista nem apaga registro de A. Tudo `404`.
- [x] Apagar a matéria apaga os registros dela. Apagar a meta não apaga.

#### 19. Janela: registrar estudo

- **Quem:** Dev Front
- **O que fazer:** Janela 6.9, que abre com matéria e tempo já preenchidos (quando vier de um bloco) ou vazia. Atalhos de tempo, opções de dia e a lista de tarefas abertas da matéria. Por enquanto, o botão "Registrar estudo" fica na página `/hoje` provisória.
- **Arquivos:** `frontend/src/componentes/RegistrarEstudo.jsx`, `frontend/src/paginas/Hoje.jsx`, `frontend/src/api.js`, `frontend/src/estilo.css`
- **Branch:** `feat/janela-registrar`
- **Depende de:** tarefas 13 e 18

Pronto quando:

- [x] Todos os textos da 6.9 aparecem iguais ao briefing.
- [x] "Outro dia" só deixa escolher entre hoje e os 6 dias anteriores.
- [x] A lista "Concluiu alguma tarefa desta matéria?" mostra só tarefas abertas da matéria escolhida, mais "Nenhuma".
- [x] A janela prende o foco, fecha com Esc e devolve o foco ao botão que a abriu.

#### 20. API: progresso e sequência

- **Quem:** Dev Back
- **O que fazer:** `GET /api/progresso` e a sequência da seção 6.9, numa função que a tarefa 21 também usa.
- **Arquivos:** `backend/plano.py`, `backend/main.py`
- **Branch:** `feat/api-progresso`
- **Depende de:** tarefas 16 e 18

Pronto quando:

- [x] Os 6 exemplos de sequência da seção 6.11 dão o resultado da tabela (com `STUDYFLOW_HOJE`).
- [x] As metas e os registros são os mesmos de `GET /api/metas` e `GET /api/registros`.
- [x] Teste de duas contas: os registros de A não entram na sequência nem nas metas de B.

#### 21. API: plano de hoje

- **Quem:** Dev Back
- **O que fazer:** `GET /api/hoje` com os estados e a fórmula da seção 6.10.
- **Arquivos:** `backend/plano.py`, `backend/main.py`
- **Branch:** `feat/api-plano-hoje`
- **Depende de:** tarefa 20

Pronto quando:

- [x] Os 12 exemplos do plano da seção 6.11 dão o resultado da tabela.
- [x] Os 7 estados aparecem cada um na sua situação, na ordem da tabela.
- [x] Registrar estudo muda `livre_hoje` e os blocos no pedido seguinte.
- [x] Teste de duas contas: metas, registros e tempo livre de A não mudam o plano de B.

#### 22. Tela: hoje

- **Quem:** Dev Front
- **O que fazer:** Tela 6.5 em `/hoje`, no lugar da provisória: saudação, resumo, blocos com "Registrar", tarefas, sequência, estados vazios com seus botões e erro ao carregar. O botão "Informar tempo livre" abre o componente da tarefa 17. Depois de registrar, a tela recarrega o plano.
- **Arquivos:** `frontend/src/paginas/Hoje.jsx`, `frontend/src/api.js`, `frontend/src/estilo.css`
- **Branch:** `feat/tela-hoje`
- **Depende de:** tarefas 17, 19 e 21

Pronto quando:

- [x] Todos os textos da 6.5 aparecem iguais ao briefing, inclusive os 7 estados e a sequência de 0, 1 e vários dias.
- [x] "Registrar" num bloco abre a janela com a matéria e o tempo do bloco.
- [x] Depois de salvar um registro, plano e sequência mudam sem recarregar a página.
- [x] Num celular de 360 × 640, o plano e "Registrar estudo" aparecem sem rolar.

#### 23. Tela: progresso

- **Quem:** Dev Front
- **O que fazer:** Tela 6.10 em `/progresso`: metas com barra verde e número, sequência e registros dos últimos 7 dias com apagar.
- **Arquivos:** `frontend/src/paginas/Progresso.jsx`, `frontend/src/api.js`, `frontend/src/estilo.css`
- **Branch:** `feat/tela-progresso`
- **Depende de:** tarefas 19 e 20

Pronto quando:

- [x] Todos os textos da 6.10 aparecem iguais ao briefing.
- [x] A barra e "{feito} de {meta}" batem com a API. A barra não passa de 100%.
- [x] Apagar um registro pede confirmação e atualiza metas e sequência na hora.

#### 24. API: apagar a conta

- **Quem:** Dev Back
- **O que fazer:** `POST /api/conta/apagar` (seção 6.4), com o limite de tentativas da tarefa 6.
- **Arquivos:** `backend/conta.py`
- **Branch:** `feat/api-apagar-conta`
- **Depende de:** tarefa 6

Pronto quando:

- [x] Senha certa apaga a conta, as sessões, as matérias, as metas, o tempo livre e os registros. Nenhuma linha da conta sobra no banco.
- [x] Senha errada dá `403 senha_incorreta` e conta para o limite (5 erros dão `429`).
- [x] A linha da pessoa em `inscritos`, se existir, continua lá.
- [x] A conta B continua inteira depois que A se apaga.

#### 25. Tela: apagar a conta

- **Quem:** Dev Front
- **O que fazer:** Tela 6.12, aberta pelo botão "Apagar minha conta" em `/configuracoes` e em `/privacidade` (só com sessão). Depois de apagar, a página inicial mostra "Sua conta e seus dados foram apagados." (sem guardar nada no navegador).
- **Arquivos:** `frontend/src/componentes/ApagarConta.jsx`, `frontend/src/paginas/Configuracoes.jsx`, `frontend/src/paginas/Privacidade.jsx`, `frontend/src/paginas/Inicio.jsx`, `frontend/src/api.js`
- **Branch:** `feat/tela-apagar-conta`
- **Depende de:** tarefas 5, 17 e 24

Pronto quando:

- [x] Todos os textos da 6.12 aparecem iguais ao briefing.
- [x] Sem sessão, `/privacidade` não mostra o botão. Com sessão, mostra.
- [x] Senha errada mostra "Senha incorreta.". Senha certa leva à página inicial com o aviso.

#### 26. Endereço do app no compartilhamento

- **Quem:** Dev Front
- **O que fazer:** Trocar `og:url` e `og:image` do `index.html` para o endereço público do app, `https://studyflow-app-gamma.vercel.app`.
- **Arquivos:** `frontend/index.html`
- **Branch:** `feat/endereco-compartilhar`
- **Depende de:** tarefa 2 e o projeto da Vercel

Pronto quando:

- [x] `og:url` e `og:image` usam o endereço do app, e a imagem abre nesse endereço.
- [x] Nenhum endereço do site do teste sobra no `index.html`.

#### 27. Teste final e conta de teste do Gabriel

- **Quem:** QA (sem PR)
- **Depende de:** todas as outras, incluindo a fase 4 (29 a 37), e a publicação. Com 31 a 37 publicadas, o CTO manda ao Marketing, numa só mensagem, a lista dos PRs e o link público. O Marketing confere os textos e os itens 14 a 16 do Gabriel no site publicado. Só depois disso seguem a 27 e a 28
- **Resultado (16/12, depois da fase 4):** no endereço público, visual e alertas 423/423, duas contas trocando ids 24/24, títulos 11/11, plano com a data real e correção #38 ok. Repetir metas deu 409 no público por não haver metas da semana passada (esperado); na API local com a data da semana anterior, 200 sem duplicar (5/5). Conta do Gabriel recriada; só ela ficou.
- **Andamento anterior:** em 16/12 a parte funcional e de segurança passou no endereço público (65/65), A conta do Gabriel foi criada, mas saiu na limpeza da pausa. Depois da fase 4 falta: o visual e os textos (critério 8), o plano com a data real, repetir metas e criar de novo a conta do Gabriel com o arquivo.

Pronto quando:

- [x] No endereço público: os critérios de sucesso do briefing (seção 8, incluindo o 8: visual em 360 px e no computador, modos claro e escuro), com duas contas `@exemplo.com` trocando ids em todas as rotas.
- [x] Exclusão da lista de espera funcionando no endereço público, e os e-mails da lista continuam no banco do teste.
- [x] Conta de teste do Gabriel criada no endereço público (e-mail `@exemplo.com`, senha forte aleatória) com 2 matérias, 2 metas, tempo livre e 1 registro.
- [x] E-mail e senha só em `/home/gabrielpereira/OpenBot/Shared/studyflow-conta-teste.txt`, com `chmod 600`.
- [x] As outras contas criadas pela equipe no endereço público foram apagadas.

#### 28. Site do teste manda as visitas para o app

Decisão do Gabriel, enviada pelo Marketing: "Site novo, separado. O site antigo para de aceitar e-mails e manda os visitantes para o app."

- **Quem:** Dev Front
- **Repositório:** `GabeAugust/studyflow` (o antigo), pasta do Dev Front de lá. É a única tarefa permitida nesse repositório.
- **O que fazer:** No `vercel.json` do teste, redirecionar todas as visitas para o endereço público do app, com o mesmo caminho e os mesmos parâmetros (`/?origem=…`, `/?convite=…`, `/privacidade`). Ficam de fora só `/painel` e `/api/painel*`, para o Gabriel continuar vendo os números da lista. A inscrição para de funcionar porque a página e `/api/inscritos` passam a redirecionar.
- **Não entra:** apagar e-mails, mudar o banco ou as variáveis do projeto do teste. A exclusão do app usa esse banco.
- **Branch:** `feat/redirecionar-para-app`
- **Depende de:** tarefa 27. O merge só acontece com o app publicado e testado.

Pronto quando:

- [x] Na prévia do PR, `/`, `/?origem=linkedin`, `/?convite=abc` e `/privacidade` levam ao mesmo caminho no endereço do app.
- [x] `POST /api/inscritos` não grava mais nada.
- [x] `/painel` continua abrindo no site do teste.
- [ ] O total de inscritos no banco do teste é o mesmo antes e depois. (Não conferido: ninguém da equipe tem a senha do painel. O 307 responde antes da função, então nada é gravado.)

#### 29. API: minutos da semana no plano de hoje

- **Quem:** Dev Back
- **O que fazer:** `GET /api/hoje` ganha `semana_min` (seção 6.10): soma dos minutos dos registros da pessoa de segunda-feira desta semana até hoje, em todos os estados. Nada mais muda na resposta.
- **Arquivos:** `backend/plano.py`, testes em `backend/tests/`
- **Branch:** `feat/api-minutos-semana`
- **Depende de:** tarefa 21

Pronto quando:

- [x] Sem registros, `semana_min` é `0`, em todos os estados (inclusive `sem_materias`).
- [x] Com registros de hoje, de segunda desta semana e do domingo passado, só os dois primeiros somam.
- [x] Os registros de outra conta não somam.
- [x] Os testes que já existiam continuam passando.

#### 30. Visual: base, menu e tela Hoje

- **Quem:** Dev Front
- **O que fazer:**
  - Base: Tailwind CSS 4 e shadcn/ui em JavaScript, ícones `lucide-react`, Inter (`@fontsource-variable/inter`). Cores do briefing 7.2 como variáveis, claro e escuro. Componentes que as outras telas vão usar: botão, cartão, campo, janela, tela vazia (7.8) e aviso de salvo (7.9).
  - Menu (7.6): barra lateral a partir de 1024 px, com logo e "Sair" no pé; abas embaixo no celular. "Sair" no celular vai para Configurações na tarefa 34; até lá, continua acessível no celular.
  - Tela Hoje (7.7): topo com saudação, data e "Registrar estudo"; faixa de 4 indicadores; plano de hoje com barra por bloco; Tarefas da semana com caixa de marcar; Metas desta semana só com metas de tempo e porcentagem; colunas da mesma altura. Textos da 6.5, com as regras do nome, da data e da porcentagem.
  - Janela Registrar estudo pela 7.13.
  - Ajustes do Gabriel na primeira prévia (itens 1 a 13): logo da 7.6, menu com pé da barra (Privacidade, pessoa logada, Configurações, Sair), sem rodapé dentro do app; o texto "StudyFlow é um projeto criado para fins de estudo." e, no celular, "Sair" e "Privacidade" vão para o fim de Configurações (6.11).
  - As outras telas continuam funcionando com o CSS antigo.
- **Dados da tela Hoje, sem mudar a API:** indicadores e cartões vêm de `GET /api/hoje` (sequência, `semana_min`, `livre_hoje`, `hoje`) e `GET /api/metas` (metas concluídas, metas de tempo, tarefas). A barra de cada bloco usa `GET /api/registros`: feito = soma dos registros com `dia` igual ao `hoje` da API e a mesma `materia_id`; tempo = feito + `minutos` do bloco. Marcar tarefa usa `PATCH /api/metas/{id}/concluida`.
- **Arquivos:** `frontend/package.json`, `frontend/vite.config.js`, `frontend/components.json`, `frontend/src/` (base, `Menu.jsx`, `AreaApp.jsx`, `Hoje.jsx`, `RegistrarEstudo.jsx`, novos componentes)
- **Branch:** `feat/visual-base-hoje`
- **Depende de:** tarefas 22 e 29
- **Antes do merge:** o CTO manda o link da prévia ao Marketing, que leva ao Gabriel. Merge só com a aprovação dele e do QA.

Pronto quando:

- [x] Em 360 × 640: abas embaixo sem texto cortado, e o plano de hoje e o botão "Registrar estudo" visíveis sem rolar.
- [x] Em 1280 px: barra lateral com logo, item aberto em roxo claro e pé da barra (7.6); faixa de 4 indicadores e duas colunas da mesma altura (7.7). Janela Registrar estudo sem rolar em 1366 × 768 e 1280 × 720.
- [x] Modo escuro do sistema muda as cores para as da 7.2, com contraste de 4,5:1 e foco visível.
- [x] Registrar um estudo atualiza na hora barras, indicadores e metas, e mostra o aviso de salvo. Marcar e desmarcar tarefa funciona.
- [x] Saudação: "ANA PAULA" vira "Oi, Ana!". Textos iguais ao briefing 6.5.

#### 31. Visual: tela Metas

- **Quem:** Dev Front
- **O que fazer:** Tela Metas no visual da base: cartões, barras verdes que enchem ao abrir, tela vazia (7.8), aviso de salvo. Botão de repetir metas e janelas de confirmação com os componentes da base.
- **Arquivos:** `frontend/src/paginas/Metas.jsx`
- **Branch:** `feat/visual-metas`
- **Depende de:** tarefa 30

Pronto quando:

- [x] Criar, mudar, marcar, apagar e repetir metas funcionam como antes.
- [x] Sem metas, aparece a tela vazia da 7.8 com o texto e o botão da 6.
- [x] Itens comuns do QA para tarefas visuais (abaixo).

#### 32. Visual: tela Matérias

- **Quem:** Dev Front
- **O que fazer:** Tela Matérias no visual da base, com a cor da matéria em bolinha ou faixa (7.2), tela vazia e aviso de salvo.
- **Arquivos:** `frontend/src/paginas/Materias.jsx`, `frontend/src/componentes/CorMateria.jsx`
- **Branch:** `feat/visual-materias`
- **Depende de:** tarefa 30

Pronto quando:

- [x] Criar, mudar e apagar matérias funcionam como antes.
- [x] Escolha de cor usável pelo teclado e com o nome da cor para leitor de tela.
- [x] Itens comuns do QA para tarefas visuais.

#### 33. Visual: tela Progresso

- **Quem:** Dev Front
- **O que fazer:** Tela Progresso no visual da base: metas com barra ou anel verde, sequência com fogo laranja, lista de registros em cartão.
- **Arquivos:** `frontend/src/paginas/Progresso.jsx`
- **Branch:** `feat/visual-progresso`
- **Depende de:** tarefa 30

Pronto quando:

- [x] Apagar registro funciona como antes, com confirmação.
- [x] Barras e anéis enchem ao abrir, menos com `prefers-reduced-motion`.
- [x] Itens comuns do QA para tarefas visuais.

#### 34. Visual: tela Configurações

- **Quem:** Dev Front
- **O que fazer:** Configurações no visual da base: cartões de tempo livre e de apagar a conta. "Sair", "Privacidade" e o texto do fim (6.11) já entram na tarefa 30.
- **Arquivos:** `frontend/src/paginas/Configuracoes.jsx`, `frontend/src/componentes/TempoLivre.jsx`, `frontend/src/componentes/ApagarConta.jsx`, `frontend/src/componentes/Menu.jsx`
- **Branch:** `feat/visual-configuracoes`
- **Depende de:** tarefa 30

Pronto quando:

- [x] Salvar tempo livre mostra o aviso de salvo; apagar a conta funciona como antes.
- [x] No celular, "Sair" e "Privacidade" continuam em Configurações e funcionam.
- [x] Itens comuns do QA para tarefas visuais.

#### 35. Visual: telas Criar conta e Entrar

- **Quem:** Dev Front
- **O que fazer:** As duas telas em tela dividida pela 7.11: formulário num cartão de um lado; do outro, fundo roxo com logo, slogan, frase e a imagem do app (a mesma da tarefa 36). No celular, só logo e formulário.
- **Arquivos:** `frontend/src/paginas/CriarConta.jsx`, `frontend/src/paginas/Entrar.jsx`
- **Branch:** `feat/visual-acesso`
- **Depende de:** tarefas 30 e 36 (imagem do app)

Pronto quando:

- [x] Criar conta, entrar, erros dos campos e o aviso de sessão terminada funcionam como antes.
- [x] Itens comuns do QA para tarefas visuais.

#### 36. Visual: página inicial com prévia do app

- **Quem:** Dev Front
- **O que fazer:** Página inicial pela 7.10: menu no topo com o logo da 7.6, destaque com a imagem do app à direita do título (desenho em código, com os dados de exemplo exatos da 7.10 e a descrição para leitor de tela), benefícios, como funciona, chamada final e rodapé.
- **Arquivos:** `frontend/src/paginas/Inicio.jsx`, `frontend/src/componentes/Topo.jsx`, `Beneficios.jsx`, `ComoFunciona.jsx`, `Rodape.jsx`, um componente novo da prévia
- **Branch:** `feat/visual-inicio`
- **Depende de:** tarefa 30

Pronto quando:

- [x] Os dados de exemplo da prévia são exatamente os da 7.10, e o leitor de tela lê "Prévia da tela Hoje do StudyFlow".
- [x] Com sessão aberta, a página continua levando ao app como antes.
- [x] Itens comuns do QA para tarefas visuais.

#### 37. Visual: Privacidade, página não encontrada e saída do CSS antigo

- **Quem:** Dev Front
- **O que fazer:** Privacidade pela 7.12 (menu do topo, botão "Voltar" para /hoje com sessão ou / sem sessão, texto em cartão, com o formulário de exclusão da lista de espera) e a página não encontrada no visual da base. Depois, o `estilo.css` antigo sai, porque nenhuma tela usa mais.
- **Arquivos:** `frontend/src/paginas/Privacidade.jsx`, `frontend/src/paginas/NaoEncontrada.jsx`, `frontend/src/componentes/ApagarDados.jsx`, `frontend/src/estilo.css`
- **Branch:** `feat/visual-fim`
- **Depende de:** tarefas 31 a 36

Pronto quando:

- [x] A exclusão da lista de espera responde como antes (200 com a mesma mensagem; 422 para e-mail inválido).
- [x] Nenhuma tela perde estilo depois que o `estilo.css` sai.
- [x] Itens comuns do QA para tarefas visuais.

Testes do QA em toda tarefa visual (31 a 37), além dos itens dela: 360 px e computador (1280 px), modos claro e escuro, contraste de 4,5:1, foco do teclado visível em todo item clicável, `prefers-reduced-motion` sem animação, textos iguais ao briefing e as funções da tela iguais às de antes. Teste na prévia da Vercel do PR.
