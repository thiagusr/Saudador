# Política de privacidade — Saudador para Gmail

Última atualização: 9 de dezembro de 2026 (versão 2.00.1).

O **Saudador para Gmail** é uma extensão para o Google Chrome que prepara uma resposta padrão no Gmail. Este documento explica quais dados ela usa.

## Dados lidos

Somente na página `https://mail.google.com`, e somente no seu navegador, a extensão lê:

- o nome e o endereço de quem enviou a mensagem aberta;
- o texto da mensagem aberta, para encontrar o nome na assinatura;
- o endereço da sua própria conta, que aparece no título da aba, para não confundir mensagens enviadas por você com as recebidas.

Essas informações servem apenas para montar a saudação no momento do clique. Elas **não são guardadas nem enviadas** a lugar nenhum.

## Dados guardados

A extensão guarda **apenas as suas configurações**, no armazenamento do próprio Chrome:

- saudações e horários, frases da resposta, palavras de despedida e lista de termos ignorados (palavras como “clinica” ou “faturamento”), em `chrome.storage.sync`. Se a sincronização do Chrome estiver ligada, o Google sincroniza esses dados entre os seus computadores, como faz com outras configurações do navegador;
- a posição da próxima frase a ser usada, em `chrome.storage.local`, somente neste computador.

Nenhum dado das mensagens fica guardado.

O nome que você digita no ✏️ fica só na memória da página e some ao trocar de mensagem ou recarregar o Gmail.

## Dados enviados

**Nenhum.** A extensão não faz conexões de rede e não usa servidores do autor nem de terceiros. Não há rastreamento, estatísticas de uso nem publicidade.

## Arquivo saudador.xml

A exportação cria o arquivo `saudador.xml` no seu computador, com saudações, frases, palavras de despedida e lista de termos ignorados. O que acontece com esse arquivo depois depende de você.

## Contato

Dúvidas e sugestões: <https://github.com/thiagusr/saudador/issues>
