// Envia o contato para o painel da Vertente. Devolve true só quando o banco confirmou o recebimento.
async function enviarContato(contato) {
  const { url, chave } = window.VERTENTE_CONFIG || {};
  if (!url) return false;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/registrar_lead`, {
      method: 'POST', headers: { apikey: chave, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p: contato }), signal: AbortSignal.timeout(10000)
    });
    return r.ok;
  } catch (e) { return false; }
}
