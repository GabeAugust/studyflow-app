# Briefing: StudyFlow

Versão 3: o app de verdade.

O StudyFlow deixa de ser só uma lista de espera. Agora o estudante cria uma conta e organiza os estudos no próprio app.

Os textos marcados como "texto exato" devem aparecer sem mudanças. Trechos entre chaves, como `{n}`, são trocados pelo valor real.

## 1. Produto

- **Nome:** StudyFlow
- **Slogan (texto exato):** Menos caos. Mais código.
- **O que é:** um app que organiza os estudos de estudantes de TI e mostra o que estudar hoje.

**Como funciona, em uma frase:** a pessoa cadastra o que estuda, define metas para a semana e diz quanto tempo livre tem. O app monta o plano do dia e mostra o progresso.

## 2. Público-alvo

- **Quem é:** estudantes de TI no Brasil, de faculdade, curso técnico, bootcamp ou por conta própria.
- **Problema:** estudam muitos assuntos ao mesmo tempo. O material fica espalhado em abas, vídeos e anotações.
- **Consequência:** não sabem o que estudar a seguir, perdem o ritmo e abandonam cursos no meio.
- **O que querem:** clareza sobre o próximo passo e a sensação de que estão avançando.

## 3. Benefícios

Título e frase de cada benefício são texto exato. Os ícones atuais continuam.

| # | Título | Frase |
| --- | --- | --- |
| 1 | Tudo em um só lugar | Reúna matérias, cursos e projetos sem se perder em dezenas de abas. |
| 2 | Saiba o que estudar hoje | Diga quanto tempo você tem, e o app mostra o próximo passo. |
| 3 | Veja seu progresso | Acompanhe suas metas da semana e mantenha o ritmo até o fim. |

## 4. Escopo da versão 1

### O que entra

1. **Conta:** criar conta, entrar e sair, com e-mail e senha.
2. **Matérias e cursos:** cadastrar, editar e apagar.
3. **Metas da semana:** ligadas a uma matéria ou curso.
4. **Tempo livre:** minutos para estudar em cada dia da semana.
5. **Plano de hoje:** o que estudar hoje, com o tempo livre dividido entre as metas mais atrasadas.
6. **Registrar estudo:** quanto tempo estudou e em quê. Isso atualiza as metas.
7. **Progresso:** quanto de cada meta já foi feito e a sequência de dias seguidos com estudo.
8. **Privacidade:** página curta e botão para apagar a conta com todos os dados.

### O que para

- A lista de espera sai da página inicial. Não entram mais e-mails nela.
- Convites, pergunta opcional e painel da lista de espera não recebem nada novo.

### O que fica como está

- O que já está na `main` continua lá.
- Os e-mails já inscritos na lista de espera não são apagados.
- A exclusão de dados da lista de espera continua funcionando, porque prometemos isso aos inscritos.
- A decisão técnica sobre as rotas antigas é do CTO. Links antigos, como `/?origem=linkedin` e `/?convite=...`, devem abrir a página inicial sem erro.

### O que não entra

Recuperar senha por e-mail, login com Google, aplicativo de celular, lembretes, recursos pagos, grupos, trilhas e parcerias. Estes itens estão no `roadmap.md`.

## 5. Regras do produto

### 5.1 Conta

- Campos para criar conta: nome, e-mail e senha.
- O nome é como o app chama a pessoa. Pode ser só o primeiro nome.
- A senha tem pelo menos 10 caracteres.
- O e-mail é único. Maiúsculas e espaços nas pontas não contam.
- Depois de criar a conta, a pessoa já entra no app.
- Cada pessoa só vê e só muda os próprios dados.
- Erro no login não diz se o e-mail existe.
- Muitas tentativas erradas bloqueiam o login por um tempo.
- **Sem recuperação de senha nesta versão.** A tela de entrar avisa isso.

### 5.2 Semana e dias

- A semana vai de segunda a domingo.
- O dia segue o horário de Brasília.

### 5.3 Matérias e cursos

| Campo | Regra |
| --- | --- |
| Nome | Obrigatório, até 60 caracteres. |
| Tipo | Um de três: Matéria da faculdade, Curso online ou Projeto. |
| Cor | Uma de 6 cores prontas. Ver seção 7. |

- Apagar uma matéria apaga as metas e os registros dela. A tela avisa antes.

### 5.4 Metas da semana

Há dois tipos de meta:

| Tipo | Exemplo | Como avança |
| --- | --- | --- |
| Tempo | 5 horas de Banco de Dados | Soma o tempo registrado na matéria durante a semana. |
| Tarefa | Terminar o módulo 3 | A pessoa marca como concluída. |

- Cada meta é ligada a uma matéria ou curso.
- Meta de tempo: entre 15 minutos e 40 horas, em horas e minutos.
- Meta de tarefa: descrição de até 80 caracteres.
- As metas valem só para a semana atual.
- Na segunda-feira, a semana começa sem metas. O botão "Repetir metas da semana passada" copia as metas da semana anterior, zeradas.
- A meta pode ser editada e apagada. Apagar a meta não apaga os registros de estudo.

### 5.5 Tempo livre

- A pessoa informa quantos minutos tem em cada dia, de segunda a domingo.
- Cada dia vai de 0 a 720 minutos. Zero quer dizer dia de folga.
- O tempo livre vale para todas as semanas, até a pessoa mudar.

### 5.6 Plano de hoje

**Ideia:** dividir o tempo livre de hoje entre as metas de tempo que estão mais atrasadas.

**Meta atrasada:** a meta que mais falta para estar em dia, considerando quanto da semana já passou. Exemplo: com 5 horas na semana, na quarta à noite a pessoa deveria ter feito cerca de 3 horas. Se fez 1 hora, faltam 2 horas para estar em dia.

**Regras:**

1. Só entram metas de tempo que ainda não foram cumpridas.
2. A meta mais atrasada recebe tempo primeiro.
3. Nenhuma meta recebe mais do que falta para cumpri-la.
4. Cada bloco tem pelo menos 15 minutos. O plano não mostra blocos menores.
5. O tempo já estudado hoje sai do tempo livre de hoje.
6. Metas de tarefa ainda abertas aparecem numa lista à parte, sem tempo.
7. O plano muda sozinho quando a pessoa registra estudo.

A fórmula exata é decisão do CTO, desde que siga estas regras. O QA testa com exemplos.

### 5.7 Registrar estudo

- Campos: matéria ou curso, tempo e dia.
- Tempo entre 5 minutos e 12 horas.
- O dia é hoje ou um dos 6 dias anteriores. Não aceita dia futuro.
- Os registros podem ser apagados. Ao apagar, as metas voltam atrás.
- Ao registrar, a pessoa pode marcar como concluída uma meta de tarefa da mesma matéria.

### 5.8 Progresso

- Cada meta mostra quanto já foi feito na semana, em barra e em número.
- **Sequência:** quantos dias seguidos tiveram pelo menos um registro de estudo.
- Se hoje ainda não teve estudo, a sequência conta até ontem. Ela só zera quando um dia inteiro passa sem estudo.
- Dia com 0 minutos de tempo livre não quebra a sequência.

### 5.9 Apagar a conta

- Botão na página de privacidade e nas configurações.
- Pede a senha para confirmar.
- Apaga a conta, as matérias, as metas, o tempo livre e os registros, na hora.
- Não apaga o e-mail da lista de espera, se a pessoa também estiver lá. A exclusão da lista de espera continua na página de privacidade.

## 6. Telas e textos

Todos os textos desta seção são texto exato.

### 6.1 Página inicial

A página atual vira a porta de entrada do app. Mantém o visual, as cores, os cartões e as animações. O formulário de e-mail sai.

| Elemento | Texto |
| --- | --- |
| Título da aba | StudyFlow: seus estudos de TI organizados |
| Título | Seus estudos de TI, finalmente organizados |
| Subtítulo | Cadastre o que você estuda, defina metas para a semana e veja o que estudar hoje. |
| Botão principal | Criar conta |
| Botão secundário | Entrar |
| Título da seção de benefícios | Estude com mais foco e menos bagunça |
| Título da seção de passos | Como funciona |
| Passo 1 | Cadastre suas matérias, cursos e projetos. |
| Passo 2 | Defina metas para a semana e diga quanto tempo você tem. |
| Passo 3 | Abra o app e veja o que estudar hoje. |
| Chamada final | Comece hoje. Leva menos de um minuto. |
| Rodapé | StudyFlow é um projeto criado para fins de estudo. |
| Link no rodapé | Privacidade |

Quem já entrou e abre a página inicial vai direto para o Plano de hoje.

### 6.2 Criar conta

| Elemento | Texto |
| --- | --- |
| Título da página e da aba | Criar conta |
| Rótulo: nome | Como podemos te chamar? |
| Rótulo: e-mail | Seu e-mail |
| Exemplo no e-mail | voce@exemplo.com |
| Rótulo: senha | Crie uma senha |
| Dica da senha | Use pelo menos 10 caracteres. |
| Botão | Criar conta |
| Botão durante o envio | Criando conta... |
| Link para entrar | Já tem conta? Entrar |
| Aviso de privacidade | Ao criar a conta, você concorda com a nossa página de Privacidade. |
| Erro: nome vazio | Digite como podemos te chamar. |
| Erro: e-mail inválido | Confira o e-mail. O formato certo é voce@exemplo.com. |
| Erro: senha curta | A senha precisa ter pelo menos 10 caracteres. |
| Erro: e-mail já usado | Já existe uma conta com este e-mail. Entre com sua senha. |
| Erro: falha | Não foi possível criar sua conta. Tente de novo em instantes. |

### 6.3 Entrar

| Elemento | Texto |
| --- | --- |
| Título da página e da aba | Entrar |
| Rótulo: e-mail | Seu e-mail |
| Rótulo: senha | Sua senha |
| Botão | Entrar |
| Botão durante o envio | Entrando... |
| Link para criar conta | Ainda não tem conta? Criar conta |
| Aviso sobre a senha | Esqueceu a senha? Por enquanto, não é possível recuperar. Crie uma conta nova com outro e-mail. |
| Erro: dados errados | E-mail ou senha incorretos. |
| Erro: muitas tentativas | Muitas tentativas. Espere alguns minutos e tente de novo. |
| Erro: falha | Não foi possível entrar. Tente de novo em instantes. |
| Sessão terminou | Sua sessão terminou. Entre de novo. |

### 6.4 Menu do app

Aparece em todas as telas depois de entrar. No celular, fica fácil de alcançar com o polegar.

| Item | Texto |
| --- | --- |
| 1 | Hoje |
| 2 | Metas |
| 3 | Matérias |
| 4 | Progresso |
| 5 | Configurações |
| Botão de sair | Sair |

### 6.5 Hoje (plano do dia)

É a primeira tela depois de entrar.

| Elemento | Texto |
| --- | --- |
| Título da aba | Hoje no StudyFlow |
| Saudação | Oi, {nome}! |
| Título | Seu plano de hoje |
| Resumo do tempo | Você tem {tempo} livres hoje. |
| Bloco do plano | {matéria}: {tempo} |
| Botão em cada bloco | Registrar |
| Título das tarefas | Tarefas da semana |
| Sequência | {n} dias seguidos estudando |
| Sequência de 1 dia | 1 dia seguido estudando |
| Sequência zerada | Estude hoje para começar uma sequência. |
| Botão geral | Registrar estudo |

**Estados vazios e especiais:**

| Situação | Texto | Botão |
| --- | --- | --- |
| Sem matérias | Comece cadastrando o que você estuda. | Cadastrar matéria |
| Sem metas na semana | Defina suas metas da semana para montar o plano. | Criar meta |
| Sem tempo livre informado | Diga quanto tempo você tem para estudar em cada dia. | Informar tempo livre |
| Dia de folga | Hoje é dia de folga. Descanse, ou registre um estudo extra. | Registrar estudo |
| Tempo de hoje já usado | Você já usou o tempo de hoje. Bom trabalho! | — |
| Todas as metas cumpridas | Todas as metas da semana estão cumpridas. Mandou bem! | — |
| Erro ao carregar | Não foi possível carregar seu plano. Tente de novo. | Tentar de novo |

**Formato do tempo:** "45 min", "1 h" ou "1 h 30 min".

### 6.6 Matérias

| Elemento | Texto |
| --- | --- |
| Título da página e da aba | Suas matérias e cursos |
| Botão de adicionar | Nova matéria |
| Título do formulário (novo) | Nova matéria ou curso |
| Título do formulário (editar) | Editar matéria ou curso |
| Rótulo: nome | Nome |
| Exemplo no nome | Banco de Dados |
| Rótulo: tipo | Tipo |
| Tipos | Matéria da faculdade / Curso online / Projeto |
| Rótulo: cor | Cor |
| Botão de salvar | Salvar |
| Botão de cancelar | Cancelar |
| Botão de editar | Editar |
| Botão de apagar | Apagar |
| Confirmação de apagar | Apagar {nome}? As metas e os registros desta matéria também serão apagados. |
| Botões da confirmação | Sim, apagar / Cancelar |
| Lista vazia | Você ainda não cadastrou nenhuma matéria. |
| Salvou | Matéria salva. |
| Apagou | Matéria apagada. |
| Erro: nome vazio | Digite o nome da matéria. |
| Erro: nome longo | Use até 60 caracteres. |
| Erro: falha | Não foi possível salvar. Tente de novo. |

### 6.7 Metas da semana

| Elemento | Texto |
| --- | --- |
| Título da página e da aba | Metas da semana |
| Período | Semana de {dd/mm} a {dd/mm} |
| Botão de adicionar | Nova meta |
| Título do formulário (nova) | Nova meta |
| Título do formulário (editar) | Editar meta |
| Rótulo: matéria | Matéria ou curso |
| Rótulo: tipo | Tipo de meta |
| Tipos | Tempo de estudo / Tarefa |
| Rótulo: tempo | Quanto tempo na semana? |
| Rótulos de horas e minutos | Horas / Minutos |
| Rótulo: tarefa | O que você quer concluir? |
| Exemplo na tarefa | Terminar o módulo 3 |
| Meta de tempo na lista | {tempo} de {matéria} |
| Meta de tarefa na lista | {tarefa} ({matéria}) |
| Botão: concluir tarefa | Marcar como concluída |
| Botão: reabrir tarefa | Desmarcar |
| Etiqueta de tarefa feita | Concluída |
| Etiqueta de meta de tempo cumprida | Cumprida |
| Botão de repetir | Repetir metas da semana passada |
| Lista vazia | Nenhuma meta para esta semana ainda. |
| Sem matérias | Cadastre uma matéria antes de criar metas. |
| Confirmação de apagar | Apagar esta meta? Seus registros de estudo continuam salvos. |
| Botões da confirmação | Sim, apagar / Cancelar |
| Salvou | Meta salva. |
| Repetiu | Metas da semana passada copiadas. |
| Nada para repetir | A semana passada não tem metas para copiar. |
| Erro: tempo fora do limite | Escolha entre 15 minutos e 40 horas. |
| Erro: tarefa vazia | Descreva a tarefa. |
| Erro: tarefa longa | Use até 80 caracteres. |
| Erro: falha | Não foi possível salvar. Tente de novo. |

Os botões Salvar, Cancelar, Editar e Apagar usam os mesmos textos da seção 6.6.

### 6.8 Tempo livre

Fica em Configurações e também abre pelo Plano de hoje.

| Elemento | Texto |
| --- | --- |
| Título | Seu tempo livre |
| Explicação | Quantos minutos você tem para estudar em cada dia? Use 0 para dia de folga. |
| Dias | Segunda / Terça / Quarta / Quinta / Sexta / Sábado / Domingo |
| Unidade | min |
| Total da semana | Total na semana: {tempo} |
| Botão | Salvar tempo livre |
| Salvou | Tempo livre salvo. |
| Erro: fora do limite | Use de 0 a 720 minutos por dia. |
| Erro: falha | Não foi possível salvar. Tente de novo. |

### 6.9 Registrar estudo

Abre como janela ou tela própria, a partir de "Registrar" ou "Registrar estudo".

| Elemento | Texto |
| --- | --- |
| Título | Registrar estudo |
| Rótulo: matéria | Em que você estudou? |
| Rótulo: tempo | Quanto tempo? |
| Atalhos de tempo | 15 min / 30 min / 45 min / 1 h |
| Rótulo: dia | Quando? |
| Opções de dia | Hoje / Ontem / Outro dia |
| Rótulo: tarefa | Concluiu alguma tarefa desta matéria? |
| Opção sem tarefa | Nenhuma |
| Botão | Salvar registro |
| Botão durante o envio | Salvando... |
| Salvou | Estudo registrado. Boa! |
| Erro: tempo fora do limite | Use de 5 minutos a 12 horas. |
| Erro: dia inválido | Escolha hoje ou um dos últimos 6 dias. |
| Erro: falha | Não foi possível registrar. Tente de novo. |

Quando a pessoa abre pelo botão "Registrar" de um bloco do plano, a matéria e o tempo do bloco já vêm preenchidos.

### 6.10 Progresso

| Elemento | Texto |
| --- | --- |
| Título da página e da aba | Seu progresso |
| Título: metas | Metas desta semana |
| Meta de tempo | {feito} de {meta} |
| Meta de tarefa aberta | A fazer |
| Meta de tarefa feita | Concluída |
| Título: sequência | Sequência |
| Sequência | Os mesmos textos da seção 6.5 |
| Título: registros | Estudos dos últimos 7 dias |
| Registro na lista | {dia}: {tempo} de {matéria} |
| Botão de apagar registro | Apagar |
| Confirmação | Apagar este registro? O progresso das metas volta atrás. |
| Botões da confirmação | Sim, apagar / Cancelar |
| Sem metas | Você ainda não tem metas nesta semana. |
| Sem registros | Nenhum estudo registrado nos últimos 7 dias. |
| Erro ao carregar | Não foi possível carregar seu progresso. Tente de novo. |

### 6.11 Configurações

| Elemento | Texto |
| --- | --- |
| Título da página e da aba | Configurações |
| Seção 1 | Seu tempo livre (ver seção 6.8) |
| Seção 2 | Sua conta |
| Dados da conta | Nome: {nome} / E-mail: {e-mail} |
| Link | Privacidade |
| Botão perigoso | Apagar minha conta |

A troca de nome, e-mail e senha não entra nesta versão.

### 6.12 Apagar a conta

| Elemento | Texto |
| --- | --- |
| Título | Apagar minha conta |
| Explicação | Isto apaga sua conta, suas matérias, metas, tempo livre e registros de estudo. Não dá para desfazer. |
| Rótulo da senha | Digite sua senha para confirmar |
| Botão | Apagar minha conta |
| Botão de cancelar | Cancelar |
| Erro: senha errada | Senha incorreta. |
| Erro: falha | Não foi possível apagar sua conta. Tente de novo em instantes. |
| Depois de apagar (na página inicial) | Sua conta e seus dados foram apagados. |

### 6.13 Privacidade

**Título da página e da aba (texto exato):** Privacidade no StudyFlow

Texto da página (texto exato):

> O StudyFlow é um projeto criado para fins de estudo. Ele funciona de verdade, mas ainda está em fase de testes.
>
> **Quais dados guardamos**
>
> - Da sua conta: nome, e-mail e senha. A senha fica guardada de forma embaralhada, e nem a equipe consegue lê-la.
> - Do seu uso: matérias, cursos, metas, tempo livre e registros de estudo.
> - Um cookie de sessão, que mantém você conectado. Ele não serve para propaganda nem para medir visitas.
> - Quando alguém erra a senha, guardamos por 15 minutos uma versão embaralhada do e-mail digitado. Isso serve só para bloquear quem tenta adivinhar senhas.
>
> **Para que usamos**
>
> - Para montar seu plano de estudos e mostrar seu progresso.
> - Não vendemos seus dados e não enviamos propaganda.
>
> **Onde ficam**
>
> Os dados ficam em serviços de hospedagem e de banco de dados contratados para manter o site no ar. Só você vê os dados da sua conta.
>
> A hospedagem também pode registrar dados técnicos de acesso, como o endereço IP, para manter o site seguro e funcionando.
>
> **Como apagar sua conta**
>
> Entre no app e use o botão "Apagar minha conta". Tudo é apagado na hora.
>
> **Lista de espera**
>
> Se você entrou na lista de espera antes do app existir, guardamos seu e-mail, a data, a origem, a resposta opcional e seu convite. Para apagar esses dados, digite o e-mail abaixo.

- O formulário de exclusão da lista de espera continua igual, com os textos da versão 2.
- Para quem está logado, a página mostra o botão "Apagar minha conta".
- Se o app guardar algum dado além destes, o CTO avisa o Marketing antes. O texto precisa continuar verdadeiro.

### 6.14 Erros gerais

| Situação | Texto |
| --- | --- |
| Página não encontrada | Página não encontrada. |
| Link | Voltar ao início |
| Item de outra pessoa ou apagado | Não encontramos este item. |
| Falha ao conferir se a pessoa está logada (vale para todas as telas do app) | Não foi possível abrir o StudyFlow agora. Tente de novo. |
| Botão dessa falha | Tentar de novo |

### 6.15 Compartilhamento

Título, imagem e ícone continuam iguais. Muda só a descrição (texto exato):

> Menos caos. Mais código. O app que organiza seus estudos de TI e mostra o que estudar hoje.

A descrição da página inicial no Google usa o mesmo texto.

## 7. Identidade visual

| Cor | Hexadecimal | Uso |
| --- | --- | --- |
| Índigo | `#4F46E5` | Cor principal: botões, links e destaques. Texto branco sobre ela. |
| Azul-noite | `#0F172A` | Textos e fundos escuros. |
| Verde | `#10B981` | Progresso, meta cumprida e sucesso. Não usar em texto pequeno sobre fundo branco. |

Branco é o fundo neutro. Transparências e degradês dessas cores são permitidos.

**Cores das matérias.** São 6 cores prontas, só para marcar matérias:

| Nome | Hexadecimal |
| --- | --- |
| Índigo | `#4F46E5` |
| Verde | `#10B981` |
| Âmbar | `#F59E0B` |
| Rosa | `#EC4899` |
| Azul | `#0EA5E9` |
| Laranja | `#F97316` |

- A cor aparece numa bolinha ou faixa ao lado do nome. Nunca como cor de texto.
- O nome da cor aparece para leitores de tela.

**Visual do app:**

- Mesmo estilo da página inicial: cartões, bastante espaço e ícones simples.
- Pensado primeiro para o celular. O Plano de hoje e o botão "Registrar estudo" ficam visíveis sem rolar.
- Barras de progresso em verde.
- Animações leves. Quem pede menos movimento no aparelho não vê animação.

**Tom:** direto, leve e próximo, como um colega de turma que já se organizou. Frases curtas, tratamento por "você", sem jargão. Comemora o avanço sem exagero e nunca dá bronca por atraso.

**Evitar:** números de usuários, depoimentos, parcerias, preços ou planos pagos. Nada disso existe.

## 8. Critério de sucesso

1. Uma pessoa nova cria a conta e chega ao primeiro plano de hoje em menos de 3 minutos, no celular.
2. Cada pessoa só vê e só muda os próprios dados. O QA testa isso com duas contas.
3. Registrar estudo atualiza na hora as metas, o plano e a sequência.
4. O plano de hoje segue as regras da seção 5.6 nos exemplos do QA.
5. Apagar a conta apaga todos os dados dela.
6. Todos os textos estão iguais a este briefing.
7. Os e-mails da lista de espera continuam salvos, e a exclusão deles continua funcionando.

As decisões técnicas são do CTO.
