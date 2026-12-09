# Histórico de versões

Todas as mudanças importantes do **Saudador para Gmail** ficam registradas aqui.

## [2.00.1] — 2026-12-09

### Novidades
- **Palavras de despedida editáveis** (nova aba **Assinatura**): a lista de palavras que vêm antes do nome na assinatura (Att, Atenciosamente…) pode ser ampliada, editada e reduzida. Ela já vem com as palavras que a versão anterior reconhecia, mais `respeitosamente`, `cordiais saudacoes`, `agradeco`, `agradecemos` e `sem mais`.
- Botão **✎** para editar um item direto na lista, nas abas Assinatura e Ignorados.
- O `saudador.xml` passa a levar também as palavras de despedida (`<despedidas>`). Arquivos da 2.00.0 continuam sendo aceitos.

### Mudanças
- As abas da janela do ícone ficaram com largura proporcional ao nome, para caber a aba nova.

## [2.00.0] — 2026-12-09

Primeira versão pública, com o nome **Saudador para Gmail**.

### Novidades
- O botão muda de cor conforme a origem do nome:
  - **azul**: nome do remetente do e-mail;
  - **verde**: nome encontrado na assinatura da mensagem;
  - **roxo**: nenhum nome encontrado, a resposta sai só com a saudação.
- O nome é procurado nesta ordem: remetente do e-mail → assinatura → só a saudação.
- Botão ✏️ (só no verde e no roxo) para corrigir ou informar o nome da mensagem aberta.
- Lista de **termos ignorados**: nomes com esses termos nunca são usados na saudação. A lista inicial inclui `clinica`, `administrativo` e `faturamento`, entre outros.
- Na janela do ✏️, o botão **🚫 Nunca usar como nome** inclui o termo na lista de ignorados.
- Nova janela do ícone com:
  - botão para responder na aba atual;
  - edição da lista de ignorados (incluir, excluir, procurar e restaurar a lista padrão);
  - exportação e importação de tudo em **saudador.xml**, escolhendo entre juntar ou substituir;
  - aba **Sobre** com versão, autor, link do projeto e licença.
- **Saudações por horário editáveis** (aba Saudação): texto e horário de cada saudação, incluir e excluir períodos, períodos que passam da meia-noite e conferência de que o dia inteiro está coberto, sem sobra e sem sobreposição. Padrão: Bom dia 00:00–11:59, Boa tarde 12:00–17:59, Boa noite 18:00–23:59.
- **Frases da resposta editáveis** (aba Frases): incluir, alterar, excluir e reordenar. As frases são usadas uma por vez, na ordem, e a lista recomeça depois da última. Padrão: “Sua produção foi recebida.”, “Recebemos sua produção.” e “Confirmamos o recebimento da sua produção.”
- A dica do botão no Gmail mostra a prévia da resposta, com a frase da vez.
- O `saudador.xml` leva **todas** as configurações (saudações, frases e ignorados). Na importação você marca o que quer trazer.
- Novo ícone 👋.

### Mudanças
- Depois das 18h, a saudação padrão passa a ser “Boa noite” (antes era “Olá”).
- O nome informado no ✏️ vale só para a mensagem aberta. Em e-mails institucionais, a próxima mensagem do mesmo endereço pode vir de outra pessoa.
- O cadastro fixo de nome por endereço de e-mail, das versões de teste, foi substituído pela detecção na assinatura.
- A extensão passa a ser carregada pelo próprio Chrome em toda aba do Gmail (`content_scripts`), o que acaba com o erro de script injetado duas vezes.
- A permissão `tabs` deixou de ser necessária.

### Correções
- Sem mais o erro `Identifier ... has already been declared` ao trocar de marcador no Gmail.
- O aviso “Esta extensão só funciona no Gmail” não aparecia; a nova janela do ícone mostra o estado da aba atual.

## Versões de teste (uso interno, antes do nome Saudador)

- **1.1** — saudação com o primeiro nome do remetente, filtro de nomes de empresas e setores, sugestão pela assinatura e cadastro de nomes por e-mail.
- **1.0** — botão “Responder com Recebido” com saudação de acordo com o horário.
