<p align="center">
  <img src="icons/icon128.png" alt="Saudador para Gmail" width="96">
</p>

<h1 align="center">Saudador para Gmail</h1>

<p align="center">
  Extensão para o Google Chrome que prepara, com um clique, respostas como<br>
  <b>“Bom dia, Alice: Sua produção foi recebida.”</b> no Gmail.
</p>

<p align="center">
  Versão 2.00.1 · Licença <a href="LICENSE">GNU GPL v3</a> · Autor: Thiago Rodrigues (thiagusr)
</p>

---

## O que a extensão faz

Ao abrir uma mensagem no Gmail, aparece um botão no final do texto. Ao clicar nele, a extensão:

1. abre a resposta da mensagem;
2. escreve no início a saudação do horário — por padrão **Bom dia** (00:00–11:59), **Boa tarde** (12:00–17:59) e **Boa noite** (18:00–23:59) — seguida do primeiro nome de quem enviou, quando ele é encontrado;
3. escreve uma das frases de resposta. As frases são usadas **uma por vez, na ordem**, e depois da última a lista recomeça;
4. mantém a sua assinatura do Gmail logo abaixo.

Saudações, horários e frases podem ser alterados na janela do ícone.

**A resposta não é enviada sozinha.** Você confere o texto e clica em Enviar.

Exemplo de resposta:

```
Bom dia, Alice:

Sua produção foi recebida.

--
Sua assinatura
```

Frases que vêm configuradas, usadas nesta ordem:

1. Sua produção foi recebida.
2. Recebemos sua produção.
3. Confirmamos o recebimento da sua produção.

## As três cores do botão

A cor mostra de onde veio o nome, antes mesmo de você clicar:

| Cor | Quando aparece | Botão ✏️ |
|---|---|---|
| 🔵 **Azul** | O nome veio do remetente do e-mail (ex.: `Alice <alice@dominio.com>`). | Não aparece |
| 🟢 **Verde** | O remetente não tem nome de pessoa (ex.: `Empresa X <empresa@dominio.com>`), mas um nome foi encontrado na assinatura da mensagem (ex.: `Att, Alice`). | Aparece, para corrigir |
| 🟣 **Roxo** | Nenhum nome foi encontrado. A resposta sai só com a saudação (`Bom dia:`). | Aparece, para informar um nome |

A extensão procura o nome nesta ordem: **1)** remetente do e-mail → **2)** assinatura → **3)** só a saudação.

O verde existe porque e-mails institucionais costumam ser enviados por pessoas diferentes. Nesses casos, quem assina a mensagem é a melhor pista de quem escreveu.

## Compatibilidade

### Contas de e-mail

| Onde o e-mail é aberto | Funciona? |
|---|---|
| **Gmail** (`mail.google.com`) com conta `@gmail.com` | ✅ Sim |
| **Gmail** com conta institucional ou de empresa no Google Workspace (ex.: `voce@empresa.com.br` aberto no `mail.google.com`) | ✅ Sim |
| Outlook / Hotmail / Microsoft 365, Yahoo, Zimbra, Roundcube e outros webmails | ❌ Não |
| Programas instalados no computador (Outlook, Thunderbird etc.) | ❌ Não |

A regra é simples: **se o e-mail abre no endereço `mail.google.com`, funciona**, qualquer que seja o domínio da conta.

Os outros webmails ficaram de fora de propósito. Cada um monta a página de um jeito diferente: o remetente, o corpo da mensagem, o botão Responder e o campo de texto ficam em lugares distintos e mudam sem aviso. Suportá-los exigiria um módulo separado para cada serviço, testado com contas reais.

### Navegadores

| Navegador | Funciona? | Endereço da página de extensões |
|---|---|---|
| **Google Chrome** | ✅ Sim (navegador em que o projeto é testado) | `chrome://extensions` |
| **Microsoft Edge** | ✅ Sim (mesmo motor do Chrome) | `edge://extensions` |
| **Brave** | ✅ Sim (mesmo motor do Chrome) | `brave://extensions` |
| **Opera** | ✅ Sim (mesmo motor do Chrome) | `opera://extensions` |
| **Vivaldi** | ✅ Sim (mesmo motor do Chrome) | `vivaldi://extensions` |
| Mozilla Firefox | ❌ Não | — |
| Safari | ❌ Não | — |

Edge, Brave, Opera e Vivaldi usam o mesmo motor do Chrome (Chromium) e aceitam a extensão sem nenhuma mudança. A instalação é a mesma descrita abaixo: abra a página de extensões do navegador, ligue o modo de desenvolvedor e carregue a pasta descompactada. Os nomes dos botões variam um pouco de um navegador para outro. Os testes do projeto são feitos no Chrome; se notar diferença em outro navegador, relate nas [Issues](https://github.com/thiagusr/saudador/issues).

Por que não no Firefox e no Safari:
- **Firefox:** só instala extensões de forma permanente se elas forem assinadas pela Mozilla, mesmo as de uso interno. Carregada sem assinatura, a extensão some toda vez que o navegador fecha. Além disso, o manifesto e as permissões precisariam de ajustes.
- **Safari:** exige converter a extensão com o Xcode, num Mac, e distribuí-la por um programa de desenvolvedor da Apple.

## Instalação

A extensão é instalada a partir de uma pasta no seu computador. Leva uns 2 minutos.

### 1. Baixe os arquivos

- Na página do projeto, em **[Releases](https://github.com/thiagusr/saudador/releases)**, baixe o arquivo `.zip` da versão mais recente.
- Se não houver release, use o botão verde **Code → Download ZIP** em <https://github.com/thiagusr/saudador>.

### 2. Extraia para uma pasta fixa

Clique com o botão direito no `.zip` → **Extrair tudo**. Escolha um lugar onde a pasta possa ficar para sempre, por exemplo `C:\Extensoes\Saudador`.

> ⚠️ **Não apague nem mova essa pasta depois.** O Chrome usa a extensão direto dela. Se a pasta sumir, a extensão para de funcionar.

A pasta certa é a que tem o arquivo `manifest.json` dentro.

### 3. Carregue no Chrome

1. Digite `chrome://extensions` na barra de endereço e tecle Enter.
2. No canto superior direito, ligue o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação**.
4. Selecione a pasta do passo 2 (a que contém o `manifest.json`) e confirme.
5. O **Saudador para Gmail** aparece na lista, com o ícone da mãozinha 👋.

### 4. Fixe o ícone (opcional, recomendado)

Clique no ícone de quebra-cabeça 🧩 ao lado da barra de endereço e no alfinete 📌 ao lado de **Saudador para Gmail**.

### 5. Abra o Gmail

Se o Gmail já estava aberto, recarregue a página (**F5**). Abra uma mensagem: o botão aparece no final do texto.

> Em Edge, Brave, Opera ou Vivaldi, o caminho é o mesmo: use o endereço de extensões do navegador (veja a tabela em [Compatibilidade](#navegadores)), ligue o modo de desenvolvedor e carregue a pasta descompactada.

## Como usar

### No dia a dia

1. Abra a mensagem no Gmail.
2. Confira a cor e o nome no botão, por exemplo **✅ Responder com Recebido (Alice)**. Parando o mouse sobre o botão, aparece a prévia da resposta, com a frase que será usada.
3. Clique no botão. A resposta é preenchida.
4. Revise e clique em **Enviar** no Gmail.

### Corrigir ou informar o nome (✏️)

Nos botões **verde** e **roxo** há um ✏️ ao lado. Ele abre uma janela onde você pode:

- **digitar outro nome** e teclar **Enter**. Vale só para a mensagem aberta, porque a próxima mensagem do mesmo endereço pode ser de outra pessoa;
- **deixar o campo vazio** e teclar Enter, para responder só com a saudação;
- clicar em **🚫 Nunca usar “…” como nome**, para mandar a palavra do campo para a lista de ignorados (veja abaixo).

<p align="center"><img src="docs/imagens/editar-nome.png" alt="Janela para corrigir o nome" width="560"></p>

### Janela do ícone

Clique no ícone 👋 na barra do navegador. A janela tem:

- **✅ Responder com Recebido na aba atual**: faz o mesmo que o botão da mensagem;
- **Saudação**: o texto de cada saudação e o horário em que ela vale;
- **Frases**: as frases da resposta e a ordem em que são usadas;
- **Assinatura**: as palavras de despedida (Att, Atenciosamente…) que indicam onde está o nome na assinatura;
- **Ignorados**: a lista de termos que nunca são usados como nome;
- **XML**: exportar e importar todas as configurações no arquivo `saudador.xml`;
- **Sobre**: versão, autor, link do projeto e licença.

<p align="center">
  <img src="docs/imagens/popup-saudacao.png" alt="Aba Saudação" width="320">
  <img src="docs/imagens/popup-frases.png" alt="Aba Frases" width="320">
</p>

## Saudações e horários

Na aba **Saudação** você define o texto e o horário de cada saudação.

| Saudação | Das | Até |
|---|---|---|
| Bom dia | 00:00 | 11:59 |
| Boa tarde | 12:00 | 17:59 |
| Boa noite | 18:00 | 23:59 |

- **Texto:** pode ser trocado à vontade, por exemplo “Olá” no lugar de “Boa noite”, ou “Prezada” para o dia todo.
- **Horário:** digite no formato `HH:MM`. Ao digitar `0600`, o campo vira `06:00` sozinho.
- **Passar da meia-noite:** se o início for maior que o fim, o período atravessa a meia-noite. Exemplo: “Boa noite” das `18:00` até `05:59`.
- **Incluir e excluir:** use **+ Adicionar saudação** e o ✕ de cada linha.
- **Conferência:** o dia inteiro precisa estar coberto, sem horário sobrando e sem duas saudações ao mesmo tempo. Se algo não fechar, a janela mostra o horário com problema, como “Sem saudação em: 00:00–05:59”, e o **Salvar** fica desligado até corrigir.
- Abaixo aparece a prévia de como a resposta começaria agora.

## Frases da resposta

Na aba **Frases** você inclui, altera, exclui e reordena as frases.

- Cada resposta usa **a próxima frase da lista**. Depois da última, volta para a primeira. Com uma frase só, todas as respostas usam a mesma.
- A frase que será usada na próxima resposta fica destacada como **▶ próxima a ser usada**.
- **↑ ↓** mudam a ordem e **✕** exclui.
- Uma frase pode ter mais de uma linha: tecle Enter dentro do campo.
- Clique em **Salvar** para aplicar as mudanças.
- **Recomeçar da 1ª** faz a próxima resposta voltar à primeira frase.
- A posição da sequência é guardada em cada computador.

## Palavras de despedida (assinatura)

Quando o remetente não tem nome de pessoa, a extensão procura o nome na assinatura, logo depois de uma **palavra de despedida**:

```
Atenciosamente,        ← palavra de despedida
Alice                  ← nome usado na saudação
Faturamento - Empresa X
```

O nome também é encontrado na mesma linha, como em `Att, Alice` ou `Respeitosamente, Alice`. Assinaturas criadas nas configurações do Gmail são lidas direto, sem precisar dessas palavras.

Na aba **Assinatura** fica a lista dessas palavras. Ela já vem com as mais comuns, e você vai ajustando conforme o que aparece nos e-mails que recebe:

`--`, `abraco`, `abracos`, `abs`, `agradecemos`, `agradeco`, `at.te`, `atenciosamente`, `att`, `atte`, `cordiais saudacoes`, `cordialmente`, `cumprimentos`, `grande abraco`, `grata`, `gratas`, `grato`, `gratos`, `obrigada`, `obrigadas`, `obrigado`, `obrigados`, `respeitosamente`, `saudacoes`, `sds`, `sem mais`, `um abraco`

- **Incluir:** digite a palavra ou expressão (ex.: `Fico à disposição`) e clique em **Adicionar**.
- **Editar:** clique no ✎ ao lado da palavra, altere e tecle **Enter**. **Esc** cancela.
- **Excluir:** clique no ✕.
- **Procurar:** o mesmo campo de incluir filtra a lista enquanto você digita.
- **Restaurar lista padrão:** volta para a lista acima. Pede um segundo clique para confirmar.
- A comparação ignora acentos, maiúsculas e a pontuação do fim: `Att.`, `ATT,` e `att` são a mesma palavra.
- A palavra precisa estar **no começo da linha** e ser inteira: `abs` não confunde com `Absoluto`.

<p align="center"><img src="docs/imagens/popup-assinatura.png" alt="Aba Assinatura com as palavras de despedida" width="320"></p>

## Lista de ignorados

Se um nome tiver algum termo da lista, ele **nunca** é usado na saudação. É isso que impede respostas como “Bom dia, Clínica:” ou “Boa tarde, Faturamento:”.

- A lista já vem com termos comuns, como `clinica`, `administrativo`, `faturamento`, `hospital`, `laboratorio`, `secretaria` e `noreply`.
- A comparação ignora acentos e maiúsculas: `Clínica`, `CLINICA` e `clinica` são o mesmo termo.
- O termo precisa ser uma palavra inteira: `centro` não bloqueia `Centrolândia`. Termos com espaço, como `recepcao central`, são procurados como expressão.
- **Adicionar:** pelo botão 🚫 na janela do ✏️, ou digitando na aba **Ignorados** e clicando em **Adicionar**.
- **Editar:** clique no ✎ ao lado do termo, altere e tecle **Enter**.
- **Excluir:** clique no ✕ ao lado do termo, na aba **Ignorados**.
- **Restaurar lista padrão:** desfaz todas as mudanças. Pede um segundo clique para confirmar.
- A lista, assim como as saudações, as frases e as palavras de despedida, fica no seu perfil do Chrome e acompanha você nos computadores conectados à mesma conta Google, se a sincronização do Chrome estiver ligada.

## Exportar e importar tudo (saudador.xml)

O arquivo `saudador.xml` leva **todas as configurações**: saudações e horários, frases, palavras de despedida e lista de ignorados. Serve para guardar uma cópia ou para passar a configuração a colegas.

1. Na aba **XML**, clique em **⬇️ Exportar saudador.xml**. O arquivo vai para a pasta de Downloads.
2. Envie o `saudador.xml` para a outra pessoa.
3. Ela clica em **⬆️ Importar saudador.xml**, escolhe o arquivo, marca o que quer importar (saudações, frases, palavras de despedida e/ou ignorados) e decide:
   - **Juntar às minhas**: acrescenta as frases e as palavras que ela ainda não tem;
   - **Substituir as minhas**: troca as frases e as listas pelas do arquivo (pede um segundo clique).

As **saudações e horários** do arquivo sempre substituem os atuais. Se no arquivo eles não cobrirem o dia inteiro, essa parte não é importada e a janela explica o motivo.

Formato do arquivo:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<saudador versao="2.00.1" exportado="2026-12-09T12:00:00.000Z">
  <saudacoes>
    <saudacao inicio="00:00" fim="11:59">Bom dia</saudacao>
    <saudacao inicio="12:00" fim="17:59">Boa tarde</saudacao>
    <saudacao inicio="18:00" fim="23:59">Boa noite</saudacao>
  </saudacoes>
  <frases>
    <frase>Sua produção foi recebida.</frase>
    <frase>Recebemos sua produção.</frase>
    <frase>Confirmamos o recebimento da sua produção.</frase>
  </frases>
  <despedidas>
    <despedida>atenciosamente</despedida>
    <despedida>att</despedida>
    <despedida>respeitosamente</despedida>
  </despedidas>
  <ignorar>
    <termo>administrativo</termo>
    <termo>clinica</termo>
    <termo>faturamento</termo>
  </ignorar>
</saudador>
```

Qualquer uma das quatro partes pode faltar: o arquivo importa só o que tiver. Arquivos da versão 2.00.0, sem `<despedidas>`, continuam sendo aceitos.

## Atualizar para uma versão nova

1. Baixe e extraia a versão nova **por cima da mesma pasta**, substituindo os arquivos.
2. Em `chrome://extensions`, clique no ícone de recarregar ↻ do cartão **Saudador para Gmail**.
3. Recarregue o Gmail (**F5**).

Suas saudações, frases e lista de ignorados são mantidas.

## Empacotar e distribuir

Esta seção é para quem vai preparar a extensão para outras pessoas, como colegas de equipe, ou publicá-la.

### Antes de empacotar

1. **Atualize a versão** nos quatro lugares indicados em [docs/PUBLICACAO.md](docs/PUBLICACAO.md#3-versões-seguintes): `version` e `version_name` no `manifest.json`, `VERSAO` no `padroes.js` e uma seção nova no `CHANGELOG.md`. A versão aparece em `chrome://extensions` e na aba **Sobre**, e é por ela que cada pessoa sabe qual versão tem.
2. **Teste** recarregando a extensão e o Gmail. Confira as três cores do botão, a sequência das frases e a exportação e importação do `saudador.xml`.
3. **Faça uma cópia limpa** da pasta `saudador`, só com os arquivos da extensão. Deixe de fora:
   - a pasta `.git`, se você usa git;
   - qualquer `saudador.xml` seu;
   - arquivos `.pem` e `.crx` (veja abaixo).

   A pasta `docs` pode ir ou não: a extensão funciona sem ela.

### Pacote para instalar pela pasta (para colegas)

É o formato usado na [Instalação](#instalação), com a pasta dentro do zip.

1. Clique com o botão direito na pasta `saudador` → **Enviar para → Pasta compactada (zipada)**. No Windows 11, a opção é **Compactar para arquivo ZIP**.
2. Renomeie o arquivo com a versão, por exemplo `Saudador-para-Gmail-v2.00.1.zip`.
3. Abra o zip e confira se dentro dele está a pasta `saudador` com o `manifest.json`.
4. Envie o zip junto com o link deste README, que explica a instalação.

Para os colegas começarem com as mesmas saudações, frases, palavras de despedida e termos ignorados, exporte o seu `saudador.xml` e mande junto. Eles importam pela aba **XML**.

### Pacote para a Chrome Web Store

A loja pede o `manifest.json` **na raiz do zip**, sem a pasta por fora: abra a pasta `saudador`, selecione todos os arquivos (Ctrl+A) e use **Enviar para → Pasta compactada**. O passo a passo da publicação está em [docs/PUBLICACAO.md](docs/PUBLICACAO.md#4-chrome-web-store-opcional).

### E o botão “Compactar extensão” (.crx)?

Em `chrome://extensions`, o botão **Compactar extensão** gera um arquivo `.crx` e um `.pem`. Para distribuir entre colegas, ele não ajuda: o Chrome no Windows e no Mac não instala `.crx` de fora da Chrome Web Store, a não ser por política configurada pela TI.

Se a TI pedir esse formato:
- o `.pem` é a **chave privada** da extensão. Quem tiver o arquivo pode gerar versões que o Chrome trata como suas;
- **nunca publique nem envie o `.pem`**. Guarde uma cópia em lugar seguro;
- se o `.pem` for perdido, não é possível atualizar a mesma extensão: o identificador muda e todos precisam reinstalar.

### Cuidados ao publicar e distribuir

- **Sem dados reais.** Não publique o seu `saudador.xml`, que pode ter frases e termos de uso interno, nem capturas de tela com e-mails reais, nomes de pacientes ou de estabelecimentos.
- **Nada de chaves.** Arquivos `.pem` nunca vão para o GitHub. O `.gitignore` do projeto já bloqueia `.pem`, `.crx`, `.zip` e `saudador.xml`, mas confira se for enviar arquivos arrastando pelo site.
- **Seu e-mail nos commits.** Cada commit do git grava o e-mail configurado no computador. Para não expor o seu, ative **Keep my email addresses private** em GitHub → Settings → Emails e use o endereço `@users.noreply.github.com` que aparece ali.
- **Uma fonte só.** Oriente os colegas a baixar apenas do repositório oficial (<https://github.com/thiagusr/saudador>) ou do zip enviado por você. Uma extensão com acesso ao Gmail pode ler mensagens, então cópias de origem desconhecida não devem ser instaladas.
- **Licença.** Quem redistribuir a extensão, modificada ou não, deve manter o arquivo `LICENSE` e os avisos de autoria. Quem distribuir uma versão modificada deve disponibilizar o código-fonte sob a mesma GNU GPL v3.
- **Regras da instituição.** Em computadores institucionais, confirme com a TI se é permitido instalar extensões pelo modo do desenvolvedor.

## Problemas comuns

**O botão não aparece.**
Recarregue o Gmail (F5). Confira em `chrome://extensions` se a extensão está ligada. O botão só aparece com uma mensagem aberta, não na lista da caixa de entrada.

**Apareceram dois botões.**
Isso acontece logo depois de atualizar a extensão sem recarregar o Gmail. Tecle F5.

**O nome saiu errado.**
- Botão **verde** ou **roxo**: corrija pelo ✏️. Se a palavra errada for de setor ou empresa, use **🚫 Nunca usar como nome**.
- Botão **roxo** mas a assinatura tem o nome: veja que palavra vem antes dele (ex.: “Fico à disposição”) e inclua-a na aba **Assinatura**.
- Botão **azul**: o nome veio do remetente do e-mail. Se for uma palavra de setor ou empresa, inclua o termo na lista de ignorados pela janela do ícone.

**A janela do ícone fecha quando escolho o arquivo para importar.**
Em alguns computadores o Chrome fecha a janela do ícone ao abrir o seletor de arquivos. Na aba **XML**, use o link **abrir em uma aba** e importe por lá.

**O botão Salvar das saudações não liga.**
Algum horário ficou sem saudação ou com duas ao mesmo tempo. A mensagem em vermelho mostra qual. Lembre que `23:59` é o último minuto do dia.

**O Chrome avisa sobre extensões em modo do desenvolvedor.**
É um aviso padrão do Chrome para extensões instaladas a partir de uma pasta. Pode ser fechado.

**Funciona no Outlook, Hotmail ou no e-mail da minha instituição?**
Funciona se o e-mail abrir no `mail.google.com`, como as contas institucionais do Google Workspace. Outros webmails não são suportados. Veja [Compatibilidade](#compatibilidade).

**Não consigo ligar o Modo do desenvolvedor.**
Em computadores com política da instituição, essa opção pode estar bloqueada. Fale com a equipe de TI.

## Privacidade

- A extensão funciona **somente** em `https://mail.google.com`.
- Ela lê a mensagem aberta (remetente e assinatura) **apenas no seu navegador**, para montar a saudação.
- **Nenhum dado é enviado para servidores** do autor ou de terceiros. A extensão não faz nenhuma conexão de rede.
- Ficam guardadas apenas as suas configurações (saudações, frases, palavras de despedida, lista de ignorados e a posição da próxima frase), no armazenamento do próprio Chrome.

Detalhes em [PRIVACIDADE.md](PRIVACIDADE.md).

### Permissões pedidas

| Permissão | Para quê |
|---|---|
| Acesso a `mail.google.com` | Colocar o botão e preencher a resposta no Gmail. |
| `storage` | Guardar saudações, frases, palavras de despedida e lista de termos ignorados. |
| `scripting` | Ativar a extensão nas abas do Gmail que já estavam abertas na instalação e acionar o botão pela janela do ícone. |

## Estrutura do projeto

```
saudador/
├── manifest.json        # configuração da extensão (Manifest V3)
├── padroes.js           # versão, padrões (saudações, frases, despedidas, ignorados) e funções comuns
├── content.js           # roda no Gmail: botão, detecção do nome, resposta
├── background.js        # prepara abas do Gmail já abertas na instalação
├── popup/
│   ├── popup.html       # janela do ícone
│   ├── popup.css
│   └── popup.js         # saudações, frases, assinatura, ignorados, XML, sobre
├── icons/               # ícones (16, 32, 48, 128 px e .ico original)
├── docs/
│   ├── imagens/         # imagens deste README
│   └── PUBLICACAO.md    # guia para publicar novas versões
├── CHANGELOG.md
├── PRIVACIDADE.md
├── LICENSE              # GNU GPL v3
└── README.md
```

Os valores que vêm configurados (saudações, frases, palavras de despedida e lista de ignorados) ficam no início do `padroes.js`.

## Contribuir

Sugestões e correções são bem-vindas pelas [Issues](https://github.com/thiagusr/saudador/issues) do GitHub. Ao relatar um nome detectado errado, descreva como estavam o remetente e a assinatura, **sem dados pessoais reais**.

## Licença

Este programa é software livre: você pode redistribuí-lo e/ou modificá-lo sob os termos da **Licença Pública Geral GNU, versão 3** (GNU GPL v3), publicada pela Free Software Foundation.

Ele é distribuído na esperança de ser útil, mas **sem nenhuma garantia**. Veja o arquivo [LICENSE](LICENSE) ou <https://www.gnu.org/licenses/gpl-3.0.html>.
