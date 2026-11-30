// Gera o workflow importável: uma ferramenta de busca, com URL fixa, para cada objeto do CRM.
import { readFileSync, writeFileSync } from 'node:fs';
import { montarBusca } from '../src/montar-busca.mjs';

const raiz = new URL('../', import.meta.url);
const prompt = readFileSync(new URL('prompts/agente.md', raiz), 'utf8');
const OBJETOS = [
  ['buscar_negocios', 'deals', 'negócios'],
  ['buscar_contatos', 'contacts', 'contatos'],
  ['buscar_notas', 'notes', 'notas'],
  ['buscar_reunioes', 'meetings', 'reuniões'],
  ['buscar_tarefas', 'tasks', 'tarefas'],
];

const no = (id, name, type, typeVersion, position, parameters, extra = {}) => ({
  id, name, type, typeVersion, position, parameters, ...extra,
});
const ligar = (type) => ({ [type]: [[{ node: 'Agente de CRM', type, index: 0 }]] });
// "}}" encerraria a expressão do n8n antes da hora.
const funcao = montarBusca.toString().replace(/\}(?=\})/g, '} ');
const jsonBody = `={{ (${funcao})($fromAI('busca', 'JSON com filterGroups, properties, sorts e limit (máximo 50)', 'json')) }}`;

const ferramentas = OBJETOS.map(([nome, objeto, rotulo], i) =>
  no(`t${i + 1}`, nome, 'n8n-nodes-base.httpRequestTool', 4.2, [420 + i * 180, 260], {
    toolDescription: `Consulta ${rotulo} no CRM. Não cria nem altera registros. Use filtros e peça só as propriedades necessárias.`,
    method: 'POST',
    url: `https://api.hubapi.com/crm/v3/objects/${objeto}/search`,
    authentication: 'predefinedCredentialType',
    nodeCredentialType: 'hubspotAppToken',
    sendBody: true,
    specifyBody: 'json',
    jsonBody,
    options: { timeout: 15000 },
  }));

const fluxo = {
  name: 'demo-agente-crm-leitura',
  nodes: [
    no('n1', 'Chat', '@n8n/n8n-nodes-langchain.chatTrigger', 1.1, [0, 0], { options: {} }, { webhookId: 'agente-crm-leitura-demo' }),
    no('n2', 'Agente de CRM', '@n8n/n8n-nodes-langchain.agent', 1.7, [460, 0], {
      options: { systemMessage: prompt, maxIterations: 10 },
    }),
    no('n3', 'Modelo de IA', '@n8n/n8n-nodes-langchain.lmChatOpenAi', 1.2, [60, 260], {
      model: { __rl: true, mode: 'id', value: 'gpt-4o-mini' }, options: {},
    }),
    no('n4', 'Memória curta', '@n8n/n8n-nodes-langchain.memoryBufferWindow', 1.3, [240, 260], { contextWindowLength: 6 }),
    ...ferramentas,
  ],
  connections: {
    Chat: { main: [[{ node: 'Agente de CRM', type: 'main', index: 0 }]] },
    'Modelo de IA': ligar('ai_languageModel'),
    'Memória curta': ligar('ai_memory'),
    ...Object.fromEntries(OBJETOS.map(([nome]) => [nome, ligar('ai_tool')])),
  },
  settings: { executionOrder: 'v1', saveDataSuccessExecution: 'none' },
};
writeFileSync(new URL('workflows/agente-crm.json', raiz), `${JSON.stringify(fluxo, null, 2)}\n`);
