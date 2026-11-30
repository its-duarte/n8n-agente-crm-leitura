# Agente de CRM só leitura no n8n

Um agente de IA que analisa o risco de um negócio e prepara reuniões comerciais. Ele consulta o **HubSpot** pelo **n8n** com ferramentas só de busca e um limite de resultados em cada uma.

## O problema

Com acesso livre ao CRM, um agente pode alterar registros ou buscar dados demais e sobrecarregar o n8n. Aqui, cada ferramenta acessa uma rota fixa de busca, e o código define o limite.

## Como funciona

```mermaid
flowchart LR
    A[Chat] --> B[Agente de CRM]
    B --> C[Negócios]
    B --> D[Contatos]
    B --> E[Notas]
    B --> F[Reuniões]
    B --> G[Tarefas]
    C & D & E & F & G --> H[Código limita a busca]
    H --> I[API de busca do HubSpot]
```

## Decisões

| Decisão | Motivo |
| --- | --- |
| Uma ferramenta por objeto, com URL fixa | A IA não escolhe a rota |
| Só rotas de busca | As ferramentas não criam nem alteram registros; a API usa `POST` para buscar |
| De 1 a 50 resultados por busca, 20 por padrão | O código garante o limite, mesmo que a IA peça mais |
| Só campos conhecidos | O cursor de paginação e outros campos são descartados |
| Textos do CRM tratados como dados | O prompt orienta a IA a não seguir instruções escritas em notas |

## Como usar

1. Importe `workflows/agente-crm.json` no n8n.
2. Crie um token do HubSpot **só com permissões de leitura** para os objetos usados.
3. Selecione a credencial do HubSpot nas 5 ferramentas e a do modelo de IA. Se precisar, troque o modelo.
4. Use uma conta de teste e peça no chat: `Analise o risco do negócio 123`, trocando `123` por um ID que exista nela.

Os dados encontrados no CRM são enviados ao modelo de IA escolhido. Confira as regras de privacidade antes de usar dados reais.

## Testes

Requer Node.js 20 ou mais recente e não tem dependências para instalar.

```bash
npm test
```

As instruções ficam em `prompts/`, e a regra de busca, em `src/`. Depois de alterá-las, rode `npm run build`.

## Limites

- Os testes cobrem o limite, os campos aceitos e as rotas. Eles não chamam a IA nem o HubSpot.
- O limite vale para cada busca. O número de etapas do agente também é limitado, mas não há um teto para o total de registros da conversa.
- O arquivo passou no validador de workflows do `n8nac`, mas ainda não foi executado em uma instância do n8n.

## Origem

Versão de demonstração, recriada do zero com desenvolvimento assistido por IA, de uma técnica usada em agentes de um projeto interno. Os prompts são novos, e não há código nem dados da empresa aqui.
