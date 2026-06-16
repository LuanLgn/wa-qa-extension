# WhatsApp QA Tool - Extensão para Automação e Testes

Esta extensão foi desenvolvida para otimizar o fluxo de trabalho de QA Engineers que atuam com testes de chatbots e automações no WhatsApp Web. Ela permite disparar fluxos de mensagens pré-configurados e monitorar a comunicação em tempo real via Webhook.

## Principais Funcionalidades

- **Gerenciamento de Fluxos (Templates):** Configuração de botões rápidos para envio de mensagens frequentes em cenários de teste.
- **Integração com Webhook:** Encaminhamento automático de mensagens enviadas e recebidas para uma URL externa (ex: Webhook.site), facilitando a validação de fluxos assíncronos.
- **Logs em Tempo Real:** Visualização consolidada das interações diretamente na interface da extensão.
- **Navegação Inteligente:** Abre automaticamente o chat do número configurado caso ele não esteja ativo no momento do envio.

## Tecnologias Utilizadas

- **JavaScript (ES6+):** Lógica de manipulação de DOM e interceptação de mensagens.
- **Chrome Extension API (Manifest V3):** Comunicação entre scripts de conteúdo e background.
- **CSS3:** Interface limpa e funcional para produtividade.

## Instalação e Configuração

1. Clone este repositório ou baixe o código fonte.
2. Acesse `chrome://extensions/` no seu navegador Chrome.
3. Ative o "Modo do desenvolvedor".
4. Clique em "Carregar sem compactação" e selecione a pasta do projeto.

### Configuração Inicial

1. Após instalar, clique no ícone da extensão.
2. Na aba **Configurações**, insira:
   - **URL do Webhook:** Endereço que receberá os logs via POST.
   - **Número Alvo:** Número de telefone (com DDI e DDD) para os testes de navegação.
3. Salve as alterações.

## Estrutura do Projeto

- `content.js`: Script responsável pela observação do chat e interação com o WhatsApp Web.
- `inject.js`: Script injetado na página para acesso a recursos de nível de sistema (quando necessário).
- `popup.html/js`: Interface de controle e logs da extensão.
- `manifest.json`: Configurações e permissões da extensão.

## Uso em Testes de Chatbot

Esta ferramenta é ideal para validar se o bot está respondendo corretamente a comandos específicos. Ao configurar um Webhook, você pode automatizar a validação do retorno do bot sem precisar olhar constantemente para a tela do WhatsApp.

---
**Observação:** Esta ferramenta é destinada exclusivamente para fins de testes e produtividade em ambientes de QA.
