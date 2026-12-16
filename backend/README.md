# StudyFlow: API (back-end)

API do StudyFlow, em Python 3, FastAPI e SQLite.

## Instalar (dentro de `backend/`)

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

## Rodar

```bash
.venv/bin/uvicorn main:app --port 8000
```

O banco `studyflow.db` (SQLite) é criado ao lado do `main.py` na primeira vez. O código dele fica em `banco.py`.

## Banco: SQLite ou Postgres (Neon)

- Sem a variável `DATABASE_URL`, a API usa o SQLite local (`studyflow.db`).
- Com `DATABASE_URL`, a API usa o Postgres desse endereço (o banco do app). Exemplo falso, só para mostrar o formato:

```bash
DATABASE_URL="postgresql://usuario:senha@servidor.exemplo.com/banco" .venv/bin/uvicorn main:app --port 8000
```

Nunca coloque o endereço real do banco no código nem no GitHub.

## Rotas

- `POST /api/conta`: cria a conta (nome, e-mail, senha) e já entra (cookie `sessao`).
- `GET /api/conta`: nome e e-mail de quem está logado (`401 sem_sessao` sem sessão).
- `DELETE /api/sessao`: sai (`204`, também sem sessão).
- `POST /api/conta/apagar` (`{senha}`): apaga a conta e tudo dela (204 e cookie apagado). Senha errada: 403 `senha_incorreta`. Com 5 erros em 15 min: 429 `muitas_tentativas`. Não mexe em `inscritos`.
- `GET /api/progresso`: `{metas, sequencia, registros}`. `metas` e `registros` são as mesmas listas de `GET /api/metas` e `GET /api/registros`. `sequencia` são os dias seguidos com registro (dia de folga sem registro não quebra), olhando todo o histórico. A conta fica em `plano.py` (`calcular_sequencia`).
- `GET /api/hoje`: plano de hoje `{nome, hoje, estado, livre_dia, livre_hoje, blocos, tarefas, sequencia, semana_min}`. Estados: `sem_materias`, `sem_metas`, `sem_tempo_livre`, `todas_cumpridas`, `folga`, `tempo_usado`, `plano`. A conta fica em `plano.py` (`montar_blocos`) e é refeita a cada pedido.
- `GET` e `PUT /api/tempo-livre`: minutos livres de segunda a domingo (`{dias: [7 inteiros de 0 a 720]}`; `{dias: null}` se nunca salvou).
- `GET /api/registros`: estudos de hoje e dos 6 dias anteriores, do mais novo ao mais antigo (`{id, materia_id, materia_nome, materia_cor, minutos, dia}`).
- `POST /api/registros` (`{materia_id, minutos, dia, concluir_meta_id?}`): registra um estudo (5 a 720 min, de hoje até 6 dias atrás). Com `concluir_meta_id`, marca na mesma gravação uma meta de tarefa da mesma matéria nesta semana. Responde 201.
- `DELETE /api/registros/{id}`: apaga o registro (204). Não desmarca tarefa concluída.
- Nas metas de tempo, `feito_min` é a soma dos registros da matéria na semana (segunda a domingo) e `concluida` vale quando `feito_min >= alvo_min`.
- `POST /api/exclusao`: apaga um e-mail da lista de espera do teste.

Qualquer outra rota de `/api/*` responde `404`. `POST`, `PUT` e `PATCH` sem `Content-Type: application/json`, ou com JSON quebrado, respondem `422 dados_invalidos`. Toda resposta de `/api/*` leva `Cache-Control: no-store`, e todo erro tem o formato `{"erro": "...", "mensagem": "..."}`.

## Lista de espera (LISTA_DATABASE_URL)

- Com a variável `LISTA_DATABASE_URL`, a exclusão apaga no banco da lista (Postgres, ou o caminho de um arquivo SQLite, só para testes). A API não cria tabela nesse banco e não mexe no banco do app.
- Sem ela, a exclusão usa a tabela `inscritos` do banco do app.

## Conta e sessão

A senha é guardada com Argon2id (nunca em texto). O cookie `sessao` tem um valor sorteado; o banco guarda só o SHA-256 dele. A sessão dura 30 dias. O cookie é `HttpOnly` e `SameSite=Lax`, e ganha `Secure` quando a variável `VERCEL` existe. O código fica em `conta.py`; as outras rotas com login usam `conta.sessao_atual(request)`.

## Exemplo com curl

Criar conta, ver a conta e sair (o `-c`/`-b` guarda e manda o cookie num arquivo temporário):

```bash
curl -i -c cookies.txt -X POST http://127.0.0.1:8000/api/conta \
  -H "Content-Type: application/json" \
  -d '{"nome": "Ana", "email": "ana@exemplo.com", "senha": "uma-senha-de-teste"}'
curl -i -b cookies.txt http://127.0.0.1:8000/api/conta
curl -i -b cookies.txt -X DELETE http://127.0.0.1:8000/api/sessao
rm cookies.txt
```

Apagar um e-mail (200 com a mesma mensagem, exista ou não; 422 para e-mail inválido):

```bash
curl -i -X POST http://127.0.0.1:8000/api/exclusao \
  -H "Content-Type: application/json" \
  -d '{"email": "ana@exemplo.com"}'
```

## Zerar o banco local

Pare a API e apague o arquivo. Ele volta vazio, com o formato novo, na próxima vez que a API iniciar.

```bash
rm studyflow.db
```

## Testes automáticos

```bash
.venv/bin/python -m unittest discover -s tests
```

Rodam no SQLite, num banco temporário (não mexem no `studyflow.db`), com contas `@exemplo.com` e senha sorteada na hora.
