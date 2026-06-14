/**
 * Configuration centralisée Ollama
 * Modèle : qwen3:8b
 * URL publique HTTPS : https://ollama.conseiluxlanguage.org
 */

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'https://ollama.conseiluxlanguage.org';
const OLLAMA_MODEL    = process.env.OLLAMA_MODEL    || 'qwen3:8b';
const OLLAMA_TIMEOUT  = parseInt(process.env.OLLAMA_TIMEOUT || '30000', 10); // 30s par défaut

/**
 * Appel de base à Ollama — retourne la réponse texte complète (non-streaming)
 * @param {string} prompt
 * @param {object} options  { temperature, max_tokens, system }
 * @returns {Promise<string>}
 */
async function callOllama(prompt, options = {}) {
  const {
    temperature = 0.7,
    max_tokens  = 1024,
    system      = null,
  } = options;

  const body = {
    model:  OLLAMA_MODEL,
    prompt,
    stream: false,
    options: {
      temperature,
      num_predict: max_tokens,
    },
  };

  if (system) body.system = system;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT);

  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
      signal:  controller.signal,
    });

    clearTimeout(timer);

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Ollama HTTP ${res.status}: ${errText}`);
    }

    const data = await res.json();
    return (data.response || '').trim();
  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      throw new Error(`Ollama timeout (${OLLAMA_TIMEOUT}ms) dépassé`);
    }
    throw err;
  }
}

/**
 * Appel chat (messages style OpenAI) via /api/chat
 * @param {Array<{role: string, content: string}>} messages
 * @param {object} options
 * @returns {Promise<string>}
 */
async function callOllamaChat(messages, options = {}) {
  const {
    temperature = 0.7,
    max_tokens  = 1024,
  } = options;

  const body = {
    model:    OLLAMA_MODEL,
    messages,
    stream:   false,
    options: {
      temperature,
      num_predict: max_tokens,
    },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT);

  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
      signal:  controller.signal,
    });

    clearTimeout(timer);

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Ollama HTTP ${res.status}: ${errText}`);
    }

    const data = await res.json();
    return (data.message?.content || '').trim();
  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      throw new Error(`Ollama timeout (${OLLAMA_TIMEOUT}ms) dépassé`);
    }
    throw err;
  }
}

/**
 * Vérifie si Ollama est disponible
 * @returns {Promise<boolean>}
 */
async function checkOllamaHealth() {
  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export { callOllama, callOllamaChat, checkOllamaHealth, OLLAMA_BASE_URL, OLLAMA_MODEL };
