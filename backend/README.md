# StudyFlow: API (back-end)

API da lista de espera, em Python 3, FastAPI e SQLite.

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
- Com `DATABASE_URL`, a API usa o Postgres desse endereço. Exemplo falso, só para mostrar o formato:

```bash
DATABASE_URL="postgresql://usuario:senha@servidor.exemplo.com/banco" .venv/bin/uvicorn main:app --port 8000
```

Nunca coloque o endereço real do banco no código nem no GitHub.

## Exemplos com curl

Criar inscrição (201, 422 ou 409):

```bash
curl -i -X POST http://127.0.0.1:8000/api/inscritos \
  -H "Content-Type: application/json" \
  -d '{"email": "ana@exemplo.com"}'
```

Ver os números do painel (200 com o cookie da sessão, 401 sem ele). Primeiro entre, guardando o cookie num arquivo temporário. A senha vem da variável `PAINEL_SENHA`, que você define no seu terminal (nunca escreva a senha em arquivos):

```bash
curl -c cookies.txt -X POST http://127.0.0.1:8000/api/painel/entrar \
  -H "Content-Type: application/json" \
  -d "{\"senha\": \"$PAINEL_SENHA\"}"
curl -b cookies.txt http://127.0.0.1:8000/api/painel
rm cookies.txt
```

## Atenção: banco local da versão 1

A tabela `inscritos` mudou na versão 2. Se você já rodou a API da versão 1, o arquivo `backend/studyflow.db` tem o formato antigo e a API não vai conseguir salvar. Ele só tinha dados de teste: pare a API e apague só esse arquivo, dentro da sua pasta `backend/`.

```bash
rm studyflow.db
```

## Zerar o banco local

Pare a API e apague o arquivo. Ele volta vazio, com o formato novo, na próxima vez que a API iniciar.

```bash
rm studyflow.db
```
