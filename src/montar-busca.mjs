// Monta o corpo da busca no CRM: aceita só campos conhecidos e limita o resultado.
// O build copia esta função para a expressão de cada ferramenta do agente.
export const montarBusca = (pedido) => {
  const p = pedido && typeof pedido === 'object' && !Array.isArray(pedido) ? pedido : {};
  const n = Math.trunc(Number(p.limit));
  const corpo = { limit: n >= 1 ? Math.min(n, 50) : 20 };
  if (Array.isArray(p.filterGroups)) corpo.filterGroups = p.filterGroups.slice(0, 5);
  if (Array.isArray(p.properties)) corpo.properties = p.properties.slice(0, 20);
  if (Array.isArray(p.sorts)) corpo.sorts = p.sorts.slice(0, 1);
  return JSON.stringify(corpo);
};
