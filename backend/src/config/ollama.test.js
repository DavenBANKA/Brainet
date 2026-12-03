import test from 'node:test';
import assert from 'node:assert/strict';

test('moteur IA open-source : bascule automatique et coupe-circuit', async () => {
  const prevGroq = process.env.GROQ_API_KEY;
  const prevPoll = process.env.POLLINATIONS_ENABLED;
  const prevFetch = globalThis.fetch;

  process.env.GROQ_API_KEY = 'gsk_test_1';
  process.env.POLLINATIONS_ENABLED = 'true';

  const { callOllama, getConfiguredProviders, resetAiCircuitBreaker } = await import('./ollama.js');
  resetAiCircuitBreaker();

  const providers = getConfiguredProviders();
  assert.ok(providers.some((p) => p.id === 'groq'), 'Groq doit être détecté quand GROQ_API_KEY est défini');
  assert.ok(providers.some((p) => p.id === 'pollinations'), 'Pollinations doit être disponible en secours');

  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (String(url).includes('api.groq.com')) {
      return { ok: false, status: 429, text: async () => 'rate limit' };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: 'Texte amélioré avec succès.' } }] }),
    };
  };

  try {
    const out1 = await callOllama('Améliore ce texte');
    assert.equal(out1, 'Texte amélioré avec succès.');
    assert.equal(calls.length, 2, 'Doit tenter Groq puis basculer sur le fournisseur suivant');

    // Deuxième appel : Groq est en coupe-circuit, on va directement au fournisseur sain sans délai.
    const out2 = await callOllama('Deuxième appel');
    assert.equal(out2, 'Texte amélioré avec succès.');
    assert.equal(calls.length, 3, 'Groq doit être court-circuité pendant le cooldown');
  } finally {
    globalThis.fetch = prevFetch;
    resetAiCircuitBreaker();
    if (prevGroq === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = prevGroq;
    if (prevPoll === undefined) delete process.env.POLLINATIONS_ENABLED;
    else process.env.POLLINATIONS_ENABLED = prevPoll;
  }
});
