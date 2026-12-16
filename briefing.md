# Briefing: StudyFlow

Versão 3: o app de verdade. Fase 4: visual profissional (seção 7).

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

A página atual vira a porta de entrada do app. O formulário de e-mail sai. O visual segue a seção 7.10.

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

O visual segue a seção 7.11.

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

O visual segue a seção 7.11.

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

Aparece em todas as telas depois de entrar. No celular, fica fácil de alcançar com o polegar. Onde cada item fica está na seção 7.6.

| Item | Texto |
| --- | --- |
| 1 | Hoje |
| 2 | Metas |
| 3 | Matérias |
| 4 | Progresso |
| 5 | Configurações |
| Botão de sair | Sair |
| Link discreto | Privacidade |
| Pessoa logada | {inicial} no círculo, {nome} e {e-mail} |

### 6.5 Hoje (plano do dia)

É a primeira tela depois de entrar.

| Elemento | Texto |
| --- | --- |
| Título da aba | Hoje no StudyFlow |
| Saudação | Oi, {nome}! |
| Data embaixo da saudação | {Dia da semana}, {dia} de {mês} (exemplo: Quarta, 16 de dezembro) |
| Indicador 1: título | Sequência |
| Indicador 1: número | {n} dias (1 dia; 0 dias) |
| Indicador 2: título | Nesta semana |
| Indicador 2: número | {tempo} (exemplo: 2 h 15 min; sem estudo: 0 min) |
| Indicador 3: título | Metas concluídas |
| Indicador 3: número | {feitas} de {total} (exemplo: 1 de 4; sem metas: Nenhuma meta) |
| Indicador 4: título | Livre hoje |
| Indicador 4: número | {tempo} (dia de folga: 0 min; sem tempo livre informado: Não informado) |
| Barra de cada bloco do plano | {feito} de {tempo} hoje |
| Caixa de marcar a tarefa | {tarefa} ({matéria}) |
| Título do cartão das metas | Metas desta semana |
| Meta no cartão | {feito} de {meta} e {p}% (exemplo: 1 h de 5 h e 20%) |
| Sem metas no cartão | Você ainda não tem metas nesta semana. |
| Só há metas de tarefa | Suas metas desta semana são tarefas. Veja ao lado. |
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

**Data:** dia da semana sem "-feira", com a primeira letra maiúscula, e mês em minúsculas, no horário de Brasília. Exemplos: "Segunda, 14 de dezembro", "Sábado, 19 de dezembro".

**Porcentagem:** número inteiro, arredondado para baixo, com no máximo 100%.

**Nome na saudação:** só a primeira palavra do nome, com a primeira letra maiúscula e o resto minúsculo. Exemplos: "gabriel" vira "Oi, Gabriel!"; "ANA PAULA" vira "Oi, Ana!".

O visual desta tela segue a seção 7.7.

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
| Concluir ou reabrir tarefa | Caixa de marcar, igual à do cartão "Tarefas da semana" (seção 7.7). O leitor de tela lê o texto da tarefa. |
| Etiqueta de tarefa feita | Concluída |
| Etiqueta de meta de tempo cumprida | Cumprida |
| Botão de repetir | Repetir metas da semana passada |
| Lista vazia | Nenhuma meta para esta semana ainda. |
| Sem matérias | Cadastre uma matéria antes de criar metas. |
| Botão sem matérias | Ir para matérias |
| Meta de tempo ainda não cumprida | Sem etiqueta. Mostra só "{feito} de {meta}" e a barra. |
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

O visual desta janela segue a seção 7.13.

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
| Apagou | Registro apagado. |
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
| Fim da tela | StudyFlow é um projeto criado para fins de estudo. |

No celular, o botão "Sair" também fica nesta tela (seção 7.6).

A troca de nome, e-mail e senha não entra nesta versão.

### 6.12 Apagar a conta

| Elemento | Texto |
| --- | --- |
| Título | Apagar minha conta |
| Explicação | Isto apaga sua conta, suas matérias, metas, tempo livre e registros de estudo. Não dá para desfazer. |
| Rótulo da senha | Digite sua senha para confirmar |
| Botão | Apagar minha conta |
| Botão de cancelar | Cancelar |
| Erro: senha vazia | Digite sua senha. |
| Erro: senha errada | Senha incorreta. |
| Erro: falha | Não foi possível apagar sua conta. Tente de novo em instantes. |
| Depois de apagar (na página inicial) | Sua conta e seus dados foram apagados. |

### 6.13 Privacidade

**Título da página e da aba (texto exato):** Privacidade no StudyFlow

**Botão acima do título (texto exato):** Voltar

O visual desta página segue a seção 7.12.

Texto da página (texto exato):

> O StudyFlow é um projeto criado para fins de estudo. Ele funciona de verdade, mas ainda está em fase de testes.
>
> **Quais dados guardamos**
>
> - Da sua conta: nome, e-mail, senha e a data de criação. A senha fica guardada de forma embaralhada, e nem a equipe consegue lê-la.
> - Do seu uso: matérias, cursos, metas, tempo livre e registros de estudo. Matérias, metas e registros guardam também a data em que foram criados.
> - Um cookie de sessão, que mantém você conectado. Ele não serve para propaganda nem para medir visitas. No servidor, guardamos uma versão embaralhada desse cookie e a data em que ele vence. A sessão dura até 30 dias, ou até você sair.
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
> Entre no app e use o botão "Apagar minha conta". Tudo é apagado na hora, inclusive as sessões.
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

Fase 4: visual profissional. O app deve ter cara de produto moderno. Os textos e as funções continuam os mesmos. Só o visual muda.

### 7.1 Referências

| Referência | O que levar dela |
| --- | --- |
| Linear | Barra lateral limpa, ícones finos, visual sóbrio e títulos fortes. |
| Notion | Muito espaço em branco, calma e telas vazias simpáticas. |
| Duolingo | Sequência com fogo, comemoração de avanço e progresso em anéis e barras. |

Levar só a sensação. Não copiar telas, ilustrações, mascote nem logo de nenhuma delas.

### 7.2 Cores

**Modo claro:**

| Nome | Hexadecimal | Uso |
| --- | --- | --- |
| Roxo (principal) | `#4F46E5` | Botões principais, links, item ativo do menu, foco do teclado. Texto branco sobre ela. |
| Roxo escuro | `#4338CA` | Botão principal ao passar o mouse ou ao clicar. |
| Roxo claro | `#EEF2FF` | Fundo do item ativo do menu e de destaques suaves. |
| Verde (concluído) | `#10B981` | Barras e anéis de progresso, ícone de meta cumprida, aviso de salvo. |
| Verde para texto | `#047857` | Textos de sucesso, como "Concluída". |
| Laranja (sequência) | `#F97316` | Ícone de fogo e destaque da sequência. |
| Laranja para texto | `#C2410C` | Número da sequência. |
| Fundo | `#F8FAFC` | Fundo cinza bem claro de todas as telas. |
| Cartão | `#FFFFFF` | Fundo dos cartões. |
| Borda | `#E2E8F0` | Borda fina dos cartões e campos. |
| Texto | `#0F172A` | Títulos e textos. |
| Texto secundário | `#64748B` | Dicas, legendas e datas. |
| Erro | `#DC2626` | Mensagens de erro e botão perigoso. |

**Modo escuro:** segue a escolha do sistema da pessoa. Não há botão para trocar.

| Nome | Hexadecimal |
| --- | --- |
| Fundo | `#0B1120` |
| Cartão | `#1E293B` |
| Borda | `#334155` |
| Texto | `#F1F5F9` |
| Texto secundário | `#94A3B8` |
| Botão principal | `#4F46E5`, com texto branco |
| Links e item ativo | `#A5B4FC` |
| Fundo do item ativo | `#312E81` |
| Verde | `#34D399` |
| Laranja | `#FB923C` |
| Erro | `#F87171` |

Regras de cor:

- Verde só para concluído e sucesso. Laranja só para a sequência. Roxo para ação.
- Todo texto precisa de contraste de pelo menos 4,5:1, nos dois modos.
- As 6 cores das matérias ficam iguais (tabela abaixo) e aparecem numa bolinha ou faixa ao lado do nome. Nunca como cor de texto. O nome da cor aparece para leitores de tela.

| Nome | Hexadecimal |
| --- | --- |
| Índigo | `#4F46E5` |
| Verde | `#10B981` |
| Âmbar | `#F59E0B` |
| Rosa | `#EC4899` |
| Azul | `#0EA5E9` |
| Laranja | `#F97316` |

### 7.3 Fonte

- Inter, com fonte do sistema como reserva.
- Títulos de página: 28 px no computador, 24 px no celular, peso forte (700).
- Títulos de cartão: 16 px, peso 600.
- Texto: 15 a 16 px, peso 400. Rótulos e botões: peso 500 ou 600.
- Números de destaque (sequência, horas da semana): 32 px, peso 700.

### 7.4 Espaçamento e formas

- Cartões brancos sobre o fundo cinza, com cantos de 16 px, borda fina e sombra leve.
- Espaço interno dos cartões: 24 px no computador, 20 px no celular.
- Espaço entre cartões: 16 a 24 px.
- Botões e campos: cantos de 10 px e altura mínima de 44 px, fácil de tocar.
- Conteúdo do app com largura máxima perto de 1100 px, centralizado.

### 7.5 Ícones

Ícones de linha, finos e simples, todos da mesma família (por exemplo, lucide). Tamanho de 20 px no menu.

| Lugar | Ícone sugerido |
| --- | --- |
| Hoje | Sol ou calendário com check |
| Metas | Alvo |
| Matérias | Livro aberto |
| Progresso | Gráfico de barras |
| Configurações | Engrenagem |
| Sair | Porta com seta |
| Sequência | Fogo |
| Tempo | Relógio |
| Meta cumprida | Círculo com check |
| Registrar estudo | Sinal de mais |

Ícones que só enfeitam ficam escondidos dos leitores de tela.

### 7.6 Layout do app

**Computador (a partir de 1024 px):**

- Barra lateral fixa à esquerda, com uns 240 px.
- **Logo:** no topo da barra, um quadrado roxo (`#4F46E5`) de cantos arredondados com um ícone de raio branco, e ao lado o nome "StudyFlow" em texto forte. O mesmo logo vale para as páginas públicas.
- **Menu principal:** Hoje, Metas, Matérias e Progresso, cada um com ícone e texto. O item da tela aberta fica destacado em roxo claro.
- **Pé da barra**, de cima para baixo:
  1. Link discreto "Privacidade", em texto secundário.
  2. A pessoa logada: inicial do nome num círculo roxo, o nome e, embaixo, o e-mail em texto secundário. E-mail longo pode ser cortado com reticências, mas o leitor de tela lê o e-mail inteiro.
  3. "Configurações" e "Sair", com ícone.
- **Sem rodapé dentro do app.** O texto "StudyFlow é um projeto criado para fins de estudo." vai para o fim da tela de Configurações (seção 6.11). Nas páginas públicas, o rodapé continua.

**Celular:**

- Barra de abas fixa embaixo, com 5 itens: Hoje, Metas, Matérias, Progresso e Configurações. Ícone em cima, texto curto embaixo.
- Nenhum texto cortado em 360 px.
- No celular, "Sair" e o link "Privacidade" ficam na tela de Configurações.
- O conteúdo nunca fica escondido atrás da barra de abas.

### 7.7 Tela "Hoje" como painel

Textos da seção 6.5. No computador, a tela tem esta ordem:

1. **Topo:** "Oi, {nome}!" grande e, embaixo, a data de hoje em texto secundário. O botão "Registrar estudo" fica à direita, na mesma linha.
2. **Faixa de 4 indicadores**, lado a lado e do mesmo tamanho. Cada um é um cartão pequeno com ícone, título pequeno e número grande:

   | Indicador | Ícone | Cor do ícone |
   | --- | --- | --- |
   | Sequência | Fogo | Laranja |
   | Nesta semana | Relógio | Roxo |
   | Metas concluídas | Círculo com check | Verde |
   | Livre hoje | Ampulheta ou sol | Roxo |

3. **Duas colunas** embaixo da faixa:
   - **Esquerda, mais larga:** o cartão "Seu plano de hoje", o principal da tela, com mais destaque que os outros.
   - **Direita:** o cartão "Tarefas da semana" e o cartão "Metas desta semana".
   - As duas colunas terminam na mesma altura. Nenhum buraco vazio embaixo de uma delas.

**Cartão "Seu plano de hoje":**

- Resumo do tempo no topo.
- Um bloco por matéria: bolinha ou faixa com a cor da matéria, o texto "{matéria}: {tempo}", uma barra com o quanto já foi estudado hoje dessa matéria, e o botão "Registrar".
- Quando o tempo de hoje já foi usado, ou todas as metas estão cumpridas, o cartão mostra a mensagem da seção 6.5 em destaque, com ícone de comemoração em verde. É o momento de parabéns.
- Sem matérias, sem metas ou sem tempo livre: tela vazia da seção 7.8, dentro do próprio cartão.

**Cartão "Tarefas da semana":**

- Só as metas de tarefa. Cada uma aparece uma vez, com uma caixa de marcar, a bolinha da cor da matéria e o texto "{tarefa} ({matéria})".
- Marcar a caixa conclui a tarefa. Desmarcar volta para "A fazer". A tarefa concluída fica com check verde e texto riscado em cinza.
- Sem tarefas na semana, o cartão some.

**Cartão "Metas desta semana":**

- Só as metas de tempo. As tarefas não aparecem aqui.
- Cada meta: bolinha da cor da matéria, nome da matéria, "{feito} de {meta}" e a porcentagem à direita.
- Barra verde um pouco mais grossa (cerca de 10 px), com cantos arredondados.

**Celular**, de cima para baixo: topo, cartão "Seu plano de hoje", indicadores em grade de 2 por 2, "Tarefas da semana" e "Metas desta semana". O plano e o botão "Registrar estudo" continuam visíveis sem rolar.

### 7.8 Telas vazias

Toda tela ou cartão vazio tem:

- um ícone grande dentro de um círculo roxo claro;
- a frase da seção 6 para aquela situação;
- o botão da seção 6, quando houver.

Tudo centralizado dentro de um cartão. Nada de página branca com um botão solto.

### 7.9 Animações

- Botão: encolhe de leve ao clicar.
- Barra e anel de progresso: enchem do zero até o valor ao abrir a tela.
- Aviso de salvo: aparece embaixo da tela com ícone de check em verde, fica uns 3 segundos e some. No celular, aparece acima da barra de abas. Usa os textos "Salvou" da seção 6. Leitores de tela também ouvem o aviso.
- Cartões: sobem de leve ao passar o mouse, só quando são clicáveis.
- Animações curtas (até meio segundo). Quem pede menos movimento no aparelho não vê animação.

### 7.10 Página inicial

Textos da seção 6.1. Precisa ter cara de site de produto.

1. **Menu no topo:** logo (seção 7.6) à esquerda. À direita, "Entrar" (botão discreto) e "Criar conta" (botão roxo).
2. **Destaque:** título forte e grande, subtítulo e os botões "Criar conta" e "Entrar" à esquerda. À direita do título, no computador, ou abaixo, no celular, a imagem do app.
3. **Imagem do app:** o painel Hoje (seção 7.7) dentro de uma moldura de janela, com dados de exemplo. Não é foto de tela de pessoa real. Para leitores de tela, a descrição é "Prévia da tela Hoje do StudyFlow". Dados de exemplo, texto exato: "Oi, Ana!", "Seu plano de hoje", "Você tem 1 h 30 min livres hoje.", "Banco de Dados: 45 min", "Algoritmos: 30 min", "Projeto de React: 15 min" e "5 dias seguidos estudando".
4. **Benefícios:** título da seção e 3 cartões com os benefícios da seção 3, cada um com ícone num círculo roxo claro.
5. **Como funciona:** os 3 passos, com números em círculos. A seção tem a mesma largura dos cartões de benefícios.
6. **Chamada final:** faixa roxa com a chamada final e o botão "Criar conta".
7. **Rodapé:** igual à seção 6.1.

### 7.11 Entrar e Criar conta

- **Computador:** tela dividida em duas metades.
  - De um lado, o formulário num cartão branco.
  - Do outro, sobre fundo roxo: o logo, o slogan "Menos caos. Mais código." e a frase "O app que organiza seus estudos de TI e mostra o que estudar hoje.", com a mesma imagem do app da página inicial embaixo.
- **Celular:** só o logo em cima e o formulário. A metade roxa some.
- Nada de formulário solto numa página branca.

### 7.12 Privacidade

- Tem o mesmo menu do topo da página inicial.
- Acima do título, um botão "Voltar", com seta para a esquerda. Ele volta para a tela Hoje, se a pessoa estiver logada, ou para a página inicial, se não estiver.
- O texto fica num cartão branco, com largura confortável de leitura.
- O rodapé das páginas públicas continua.

### 7.13 Janela "Registrar estudo"

Textos da seção 6.9.

- **Matéria:** as matérias aparecem como chips em linha, que quebram para a linha de baixo quando não cabem. Cada chip tem a bolinha da cor da matéria e o nome. O chip escolhido fica marcado com borda e fundo roxo claro.
- **Tempo:** os atalhos 15 min, 30 min, 45 min e 1 h são botões que ficam marcados quando escolhidos. O campo de tempo continua para outros valores. Mudar o campo desmarca o atalho.
- **Quando:** Hoje, Ontem e Outro dia formam um botão segmentado de 3 partes. "Outro dia" abre o campo de data.
- **Tamanho:** a janela cabe inteira num notebook (1366 × 768 e 1280 × 720) sem rolar. No celular, ela ocupa a tela e o botão "Salvar registro" fica sempre visível embaixo.
- Teclado: setas mudam a escolha nos chips e no botão segmentado, e o leitor de tela diz qual está marcado.

### 7.14 Tom

Direto, leve e próximo, como um colega de turma que já se organizou. Frases curtas, tratamento por "você", sem jargão. Comemora o avanço sem exagero e nunca dá bronca por atraso.

**Evitar:** números de usuários, depoimentos, parcerias, preços ou planos pagos. Nada disso existe.

## 8. Critério de sucesso

1. Uma pessoa nova cria a conta e chega ao primeiro plano de hoje em menos de 3 minutos, no celular.
2. Cada pessoa só vê e só muda os próprios dados. O QA testa isso com duas contas.
3. Registrar estudo atualiza na hora as metas, o plano e a sequência.
4. O plano de hoje segue as regras da seção 5.6 nos exemplos do QA.
5. Apagar a conta apaga todos os dados dela.
6. Todos os textos estão iguais a este briefing.
7. Os e-mails da lista de espera continuam salvos, e a exclusão deles continua funcionando.
8. O app tem cara de produto moderno: segue a seção 7 em 360 px e no computador, nos modos claro e escuro, com contraste e foco do teclado visíveis.

As decisões técnicas são do CTO.
