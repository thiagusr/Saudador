# Guia de publicação (para o mantenedor)

Passo a passo para publicar o **Saudador para Gmail** no GitHub e lançar versões novas.

## 1. Criar o repositório

1. Em <https://github.com/new>, crie o repositório **`saudador`** na conta `thiagusr`, como **Public**, sem README, sem .gitignore e sem licença (esses arquivos já estão no projeto).
2. Envie os arquivos. Pelo terminal, dentro da pasta do projeto:

   ```bash
   git init
   git add .
   git commit -m "Saudador para Gmail 2.00.1"
   git branch -M main
   git remote add origin https://github.com/thiagusr/saudador.git
   git push -u origin main
   ```

   Sem git, também dá para arrastar os arquivos para a página do repositório, em **Add file → Upload files**. Envie as pastas `icons`, `popup` e `docs` com o conteúdo.

3. Em **About**, a engrenagem ao lado do nome, preencha:
   - **Description:** `Extensão para Chrome, Edge e outros navegadores Chromium que coloca um botão no Gmail para preparar respostas personalizadas: saudação conforme o horário, primeiro nome de quem enviou e frases em sequência. Você confere e envia.`
   - **Topics:** `chrome-extension`, `edge-extension`, `chromium`, `gmail`, `manifest-v3`, `sia-sus`, `produtividade`

## 2. Lançar uma versão (release)

O release dá aos usuários um `.zip` pronto para baixar.

1. Gere o zip **com a pasta dentro**, para que a pessoa extraia e já tenha a pasta certa. No PowerShell, a partir da pasta **acima** da pasta do projeto:

   ```powershell
   Compress-Archive -Path .\saudador -DestinationPath .\Saudador-para-Gmail-v2.00.1.zip
   ```

   Confira se o zip não leva a pasta `.git`. Se levar, copie o projeto para outra pasta sem o `.git` e compacte essa cópia.

2. No GitHub: **Releases → Draft a new release**.
   - **Tag:** `v2.00.1`
   - **Title:** `Saudador para Gmail 2.00.1`
   - **Descrição:** copie a seção da versão do `CHANGELOG.md`.
   - Anexe o `Saudador-para-Gmail-v2.00.1.zip` e publique.

## 3. Versões seguintes

Ao mudar a versão, atualize os **quatro lugares**:

| Arquivo | Campo |
|---|---|
| `manifest.json` | `"version"`, só números, ex.: `2.0.2` |
| `manifest.json` | `"version_name"`, como aparece para o usuário, ex.: `2.00.2` |
| `padroes.js` | `const VERSAO = '2.00.2';` |
| `CHANGELOG.md` | nova seção no topo |

Pelas regras do Chrome, o campo `"version"` não aceita número diferente de zero começando com zero: `2.01.0` seria recusado. Por isso a numeração com dois dígitos (`2.01.0`, `2.10.3`...) fica no `"version_name"`, que é o texto exibido em `chrome://extensions`, e o `"version"` usa a forma sem zeros (`2.1.0`, `2.10.3`).

Antes de publicar, teste:
1. recarregue a extensão em `chrome://extensions` e o Gmail com F5;
2. abra uma mensagem com nome no remetente (azul), uma de e-mail institucional com assinatura (verde) e uma sem nome (roxo);
3. responda três mensagens seguidas e confira se as frases mudam na ordem;
4. na janela do ícone, altere uma saudação e uma frase, inclua, edite e exclua uma palavra de despedida e um termo ignorado, e faça exportação e importação do `saudador.xml`.

## 4. Chrome Web Store (opcional)

Publicar na loja dispensa o “Modo do desenvolvedor” e faz a atualização chegar sozinha aos usuários. É preciso:

- uma conta de desenvolvedor da Chrome Web Store, que cobra uma taxa única de registro;
- o zip **sem a pasta por fora**, com o `manifest.json` na raiz do zip;
- ícone 128×128 (`icons/icon128.png`), ao menos uma captura de tela de 1280×800 e uma descrição;
- uma política de privacidade com link público, que pode ser o `PRIVACIDADE.md` no GitHub;
- uma justificativa para cada permissão, que pode ser copiada da tabela “Permissões pedidas” do `README.md`.

A análise do Google pode levar alguns dias. Se a extensão for usada só dentro da instituição, é possível publicá-la como **não listada**, acessível apenas por link.
