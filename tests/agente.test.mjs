import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { montarBusca } from '../src/montar-busca.mjs';

const fluxo = JSON.parse(readFileSync(new URL('../workflows/agente-crm.json', import.meta.url), 'utf8'));
const ferramentas = fluxo.nodes.filter((n) => n.type === 'n8n-nodes-base.httpRequestTool');
const limite = (limit) => JSON.parse(montarBusca({ limit })).limit;

test('o limite fica sempre entre 1 e 50', () => {
  assert.deepEqual([1, 20, 50, 51, 9999].map(limite), [1, 20, 50, 50, 50]);
  assert.deepEqual([0, -5, 'abc', null, undefined, NaN].map(limite), [20, 20, 20, 20, 20, 20]);
  assert.equal(limite(Infinity), 50);
});

test('descarta campos desconhecidos, inclusive o cursor de paginação', () => {
  const corpo = JSON.parse(montarBusca({ after: '200', inputs: [{}], properties: ['dealname'] }));
  assert.deepEqual(corpo, { limit: 20, properties: ['dealname'] });
});

test('entrada inválida vira uma busca pequena', () => {
  for (const pedido of [null, undefined, [], 'texto', 7]) assert.equal(montarBusca(pedido), '{"limit":20}');
});

test('há uma ferramenta por objeto, e todas só acessam a rota de busca', () => {
  assert.equal(ferramentas.length, 5);
  assert.equal(new Set(ferramentas.map((f) => f.parameters.url)).size, 5);
  for (const f of ferramentas) {
    assert.match(f.parameters.url, /^https:\/\/api\.hubapi\.com\/crm\/v3\/objects\/[a-z]+\/search$/);
    assert.equal(f.credentials, undefined);
  }
});

test('a expressão gravada em cada ferramenta aplica o limite', () => {
  for (const f of ferramentas) {
    const codigo = f.parameters.jsonBody.slice(3, -2);
    assert.ok(!codigo.includes('}}'), 'a expressão não pode terminar antes da hora');
    const saida = new Function('$fromAI', `return ${codigo}`)(() => ({ limit: 5000, after: '1' }));
    assert.deepEqual(JSON.parse(saida), { limit: 50 });
  }
});
