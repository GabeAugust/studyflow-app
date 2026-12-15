# Briefing: StudyFlow

Versão 2: visual novo em React, publicação e crescimento.

Os textos marcados como "texto exato" devem aparecer sem mudanças. Trechos entre chaves, como `{n}`, são trocados pelo valor real.

**Etapas**

| Etapa | O que entra | Textos |
| --- | --- | --- |
| A | Front-end em React, com visual moderno | Seções 1 a 5 |
| B | Publicação na Vercel | Nenhum texto novo |
| C | Crescimento: indicação, pergunta, origem, painel com senha, compartilhamento e privacidade | Seção 6 |

A etapa A não muda nenhum texto da primeira versão. Os próximos passos do app estão no `roadmap.md` e não devem ser construídos agora.

## 1. Produto

- **Nome:** StudyFlow
- **Slogan (texto exato):** Menos caos. Mais código.
- **O que é:** um app que organiza os estudos de estudantes de TI em um só lugar.

O app ainda não existe. A equipe cria só o site de lançamento: landing page com lista de espera, API e painel.

## 2. Público-alvo

- **Quem é:** estudantes de TI no Brasil, de faculdade, curso técnico, bootcamp ou por conta própria.
- **Problema:** estudam muitos assuntos ao mesmo tempo. O material fica espalhado em abas, vídeos e anotações.
- **Consequência:** não sabem o que estudar a seguir, perdem o ritmo e abandonam cursos no meio.
- **O que querem:** clareza sobre o próximo passo e a sensação de que estão avançando.

## 3. Benefícios

Título e frase de cada benefício são texto exato.

| # | Título | Frase | Ideia do ícone |
| --- | --- | --- | --- |
| 1 | Tudo em um só lugar | Reúna matérias, cursos e anotações sem se perder em dezenas de abas. | Camadas ou pasta |
| 2 | Saiba o que estudar hoje | Abra o app e veja o próximo passo, sem perder tempo decidindo. | Calendário ou alvo |
| 3 | Veja seu progresso | Acompanhe o que você já estudou e mantenha o ritmo até o fim. | Gráfico subindo |

## 4. Textos da landing page

### Textos principais (texto exato)

| Elemento | Texto |
| --- | --- |
| Título | Seus estudos de TI, finalmente organizados |
| Subtítulo | O StudyFlow reúne o que você precisa estudar e mostra o próximo passo. Entre na lista de espera e saiba primeiro quando o app chegar. |
| Texto do botão | Quero entrar na lista |
| Mensagem de sucesso | Pronto, você está na lista! Vamos avisar por e-mail quando o StudyFlow chegar. |

### Textos de apoio (texto exato)

| Elemento | Texto |
| --- | --- |
| Título da aba do navegador | StudyFlow: seus estudos de TI organizados |
| Título da seção de benefícios | Estude com mais foco e menos bagunça |
| Rótulo do campo | Seu e-mail |
| Exemplo dentro do campo | voce@exemplo.com |
| Aviso perto do botão | Usaremos seu e-mail só para avisar sobre o lançamento. |
| Botão durante o envio | Enviando... |
| Erro: e-mail vazio ou inválido | Confira o e-mail. O formato certo é voce@exemplo.com. |
| Erro: e-mail repetido | Este e-mail já está na lista. Agora é só esperar! |
| Erro: falha no envio | Não foi possível fazer sua inscrição. Tente de novo em instantes. |
| Rodapé | StudyFlow é um projeto fictício, criado para fins de estudo. |

### Textos do painel (texto exato)

| Elemento | Texto |
| --- | --- |
| Título da página e da aba | Painel da lista de espera |
| Rótulo do número | Total de inscritos |
| Lista sem inscritos | Ainda não há inscritos. |
| Erro ao carregar | Não foi possível carregar o total. Tente de novo. |

## 5. Identidade visual

| Cor | Hexadecimal | Uso |
| --- | --- | --- |
| Índigo | `#4F46E5` | Cor principal: botão, links e destaques. Texto branco sobre ela. |
| Azul-noite | `#0F172A` | Textos e fundos escuros. |
| Verde | `#10B981` | Detalhes e sinal de sucesso. Não usar em texto pequeno sobre fundo branco. |

Branco é o fundo neutro. Transparências e degradês dessas cores são permitidos.

**Visual novo:**

- Mais espaço entre as partes e título grande.
- Benefícios em cartões, com um ícone simples em cada um. Os três ícones seguem o mesmo estilo.
- Formulário em destaque na primeira tela, também no celular.
- Animações leves e curtas. Quem pede menos movimento no aparelho não vê animação.
- Nenhuma tela falsa do app, porque ele ainda não existe.

**Tom:** direto, leve e próximo, como um colega de turma que já se organizou. Frases curtas, tratamento por "você", sem jargão e sem promessas exageradas.

**Evitar:** números de usuários, depoimentos, parcerias, preços, prêmios por indicação ou data de lançamento. Nada disso existe.

## 6. Crescimento

### 6.1 Indicação

**O que a pessoa faz:** depois da inscrição, ela recebe um link próprio, copia e envia aos amigos. Ela vê quantos entraram pelo link e consegue voltar depois para ver de novo.

**Regras:**

- Só conta quem concluiu a inscrição pelo link. Visita não conta.
- A pessoa vê só a quantidade, nunca o nome ou o e-mail dos amigos.
- O link não pode mostrar o e-mail de quem convida.
- Digitar um e-mail que já está na lista não mostra o link nem os números dessa pessoa.
- Não há prêmio nem lugar melhor na fila.
- O aviso "Você recebeu um convite para o StudyFlow." aparece só quando o código do convite existe. Código inexistente: sem aviso, e a inscrição conta como Direto.

| Elemento | Texto exato |
| --- | --- |
| Título | Convide quem estuda com você |
| Explicação | Este é o seu link. Envie para amigos que também estudam TI. |
| Botão de copiar | Copiar link |
| Depois de copiar | Link copiado! |
| Erro ao copiar | Não foi possível copiar. Selecione o link e copie. |
| Contagem: nenhum | Ninguém entrou pelo seu link ainda. |
| Contagem: um | 1 pessoa entrou pelo seu link. |
| Contagem: mais de um | {n} pessoas entraram pelo seu link. |
| Como voltar | Guarde esta página para ver seus convites depois. |
| Link para voltar | Ver meus convites |
| Título da página e da aba | Seus convites |
| Convite não encontrado | Não encontramos este convite. Confira o link. |
| Erro ao carregar | Não foi possível carregar seus convites. Tente de novo. |
| Aviso para quem chega por um convite | Você recebeu um convite para o StudyFlow. |

### 6.2 Pergunta opcional

Aparece depois da inscrição já salva. Pular não muda nada na inscrição. A resposta é uma só.

| Elemento | Texto exato |
| --- | --- |
| Pergunta | O que você estuda? |
| Apoio | A resposta é opcional e ajuda a planejar o app. |
| Opções | Faculdade / Curso técnico / Bootcamp / Por conta própria |
| Botão de enviar | Enviar resposta |
| Botão de pular | Pular |
| Depois de responder | Obrigado! Sua resposta foi salva. |
| Erro | Não foi possível salvar sua resposta. Tente de novo. |

### 6.3 Origem

Registrar de onde veio cada inscrição. São 4 valores: **LinkedIn**, **Instagram**, **Indicação** e **Direto**.

- Quem chega por um convite conta como Indicação, mesmo que o convite tenha sido postado em uma rede.
- Origem desconhecida conta como Direto.
- O visitante não vê nenhum texto sobre isso na landing page. A página de privacidade explica.
- O Gabriel precisa receber um link pronto para postar no LinkedIn e outro para o Instagram.

### 6.4 Painel com senha

Mostra total, inscritos por dia, origem, indicações e o resumo da pergunta opcional. Nunca mostra e-mails. Sem a senha, nenhum número aparece, nem pela API. Os textos do painel da seção 4 continuam valendo.

| Elemento | Texto exato |
| --- | --- |
| Rótulo da senha | Senha |
| Botão de entrar | Entrar |
| Senha errada ou vazia | Senha incorreta. Tente de novo. |
| Muitas tentativas | Muitas tentativas. Espere um pouco e tente de novo. |
| Acesso terminou | Seu acesso terminou. Entre de novo. |
| Botão de sair | Sair |
| Bloco 1 | Inscritos por dia |
| Bloco 2 | De onde vieram |
| Bloco 3 | Indicações |
| Números do bloco 3 | Inscritos por indicação / Pessoas que indicaram alguém |
| Bloco 4 | O que estudam |
| Quem pulou a pergunta | Sem resposta |

### 6.5 Compartilhamento

| Elemento | Texto exato |
| --- | --- |
| Título | StudyFlow: seus estudos de TI organizados |
| Descrição | Menos caos. Mais código. Entre na lista de espera do app que organiza seus estudos de TI. |
| Texto dentro da imagem | StudyFlow / Menos caos. Mais código. / Seus estudos de TI, finalmente organizados |
| Descrição da imagem para leitor de tela | StudyFlow. Menos caos. Mais código. |

- **Imagem:** fundo azul-noite, nome em branco, um detalhe índigo e outro verde. O texto precisa ser legível em tamanho pequeno.
- **Ícone do site:** símbolo simples em índigo e branco, legível na aba do navegador.

### 6.6 Privacidade

**Link no rodapé e perto do formulário (texto exato):** Privacidade

**Título da página e da aba (texto exato):** Privacidade no StudyFlow

Texto da página (texto exato):

> O StudyFlow é um projeto fictício, criado para fins de estudo. O app ainda não existe e não tem data de lançamento.
>
> **Quais dados guardamos**
>
> - Seu e-mail e a data da inscrição.
> - O que você estuda, se você responder.
> - De onde você veio: LinkedIn, Instagram, indicação ou direto.
> - Seu código de convite e, se for o caso, o convite que trouxe você.
>
> **Para que usamos**
>
> - O e-mail serve só para avisar sobre o lançamento.
> - Os outros dados mostram, em números, como a lista cresce.
> - Não vendemos seus dados e não enviamos propaganda.
>
> **Onde ficam**
>
> Os dados ficam em serviços de hospedagem e de banco de dados contratados para manter o site no ar. Só a equipe do projeto tem acesso à lista.
>
> A hospedagem também pode registrar dados técnicos de acesso, como o endereço IP, para manter o site seguro e funcionando. Não usamos cookies para medir visitas.
>
> **Como pedir a exclusão**
>
> Digite abaixo o e-mail que você usou na inscrição. Apagamos seus dados da lista na hora.

| Elemento do pedido de exclusão | Texto exato |
| --- | --- |
| Rótulo do campo | Seu e-mail |
| Botão | Apagar meus dados |
| Confirmação antes de apagar | Quer mesmo apagar seus dados? Não dá para desfazer. |
| Botões da confirmação | Sim, apagar / Cancelar |
| Resultado | Pronto. Se este e-mail estava na lista, os dados foram apagados. |
| Erro: e-mail inválido | Confira o e-mail. O formato certo é voce@exemplo.com. |
| Erro: falha | Não foi possível apagar seus dados. Tente de novo em instantes. |
| Link para voltar | Voltar ao início |

- O resultado é igual para e-mail que está ou não está na lista.
- Apagar uma pessoa não apaga os amigos que ela convidou.
- Se o site guardar algum dado além destes, ou usar cookies para medir visitas, o CTO avisa o Marketing antes. O texto da página precisa continuar verdadeiro.

## 7. Critério de sucesso

### Etapa A: React

1. Todos os textos das seções 1 a 5 estão iguais a este briefing.
2. O formulário e o painel funcionam como na primeira versão.
3. A página fica boa no celular e no computador.

### Etapa B: publicação

1. A landing page, a API e o painel funcionam no endereço público.
2. Os inscritos continuam salvos depois de uma nova publicação.
3. Cada merge na `main` publica o site sozinho.
4. Nenhuma senha ou chave está no código ou no GitHub.

### Etapa C: crescimento

1. Quem se inscreve recebe o link, convida alguém e vê a contagem subir.
2. Cada inscrição tem uma origem registrada.
3. O painel só abre com a senha e não mostra e-mails.
4. O link postado em uma rede mostra título, descrição e imagem.
5. A página de privacidade diz a verdade, e a exclusão funciona.

As decisões técnicas são do CTO.
