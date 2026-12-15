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

Por enquanto a API só tem `POST /api/exclusao` (apagar um e-mail da lista de espera do teste). Qualquer outra rota de `/api/*` responde `404`. Toda resposta de `/api/*` leva `Cache-Control: no-store`, e todo erro tem o formato `{"erro": "...", "mensagem": "..."}`.

## Lista de espera (LISTA_DATABASE_URL)

- Com a variável `LISTA_DATABASE_URL`, a exclusão apaga no banco da lista (Postgres, ou o caminho de um arquivo SQLite, só para testes). A API não cria tabela nesse banco e não mexe no banco do app.
- Sem ela, a exclusão usa a tabela `inscritos` do banco do app.

## Exemplo com curl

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
