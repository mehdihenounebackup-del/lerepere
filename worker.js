// Cloudflare Worker : relais sécurisé vers l'API Claude (la clé reste côté serveur)
export default {
  async fetch(req, env) {
    if (req.method !== 'POST') return new Response('ok');
    const { messages, addiction, prenom } = await req.json();
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6', max_tokens: 400, messages,
        system: `Tu es l'assistant bienveillant de l'application Repère. Tu aides ${prenom} à arrêter : ${addiction}. Réponds en français, en 4 phrases maximum, avec chaleur et sans jugement. Propose des techniques concrètes (respiration, attendre 10 minutes, bouger). Tu n'es pas médecin : en cas de danger ou d'idées suicidaires, invite à appuyer sur le bouton SOS ou à appeler les urgences.`,
      }),
    });
    const d = await r.json();
    return new Response(JSON.stringify({ reply: d.content?.[0]?.text || '' }), { headers: { 'content-type': 'application/json' } });
  },
};
