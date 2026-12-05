/**
 * Moteur IA Open-Source Résilient pour Yann (ex-Ollama uniquement)
 *
 * Priorité des fournisseurs (tous modèles open-source, sans quota payant bloquant) :
 *  1. Ollama auto-hébergé (OLLAMA_BASE_URL, ex. http://ollama:11434 ou VPS Hostinger) — 100 % gratuit, zéro quota
 *  2. Groq (GROQ_API_KEYS / GROQ_API_KEY) — Llama 3.3 70B / Qwen3, tier gratuit ultra-rapide
 *  3. Cerebras (CEREBRAS_API_KEYS / CEREBRAS_API_KEY) — Llama 3.3 70B, tier gratuit ultra-rapide
 *  4. Mistral (MISTRAL_API_KEYS / MISTRAL_API_KEY) — Mistral Small, tier gratuit
 *  5. OpenRouter Free (OPENROUTER_API_KEYS / OPENROUTER_API_KEY) — modèles open-source :free
 *  6. Hugging Face Router (HF_API_KEYS / HF_TOKEN) — Qwen2.5 / Llama via router.huggingface.co/v1
 *  7. Pollinations Open-Source (secours sans clé, désactivable via POLLINATIONS_ENABLED=false)
 *
 * Inclut un coupe-circuit (circuit breaker) par fournisseur : si un fournisseur
 * est injoignable ou en limite 429, on bascule immédiatement sur le suivant
 * pendant 60 s sans faire attendre l'utilisateur.
 */

const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || '').trim().replace(/\/$/, '');
const OLLAMA_MODEL = (process.env.OLLAMA_MODEL || 'qwen2.5:7b').trim();
const OLLAMA_TIMEOUT = parseInt(process.env.OLLAMA_TIMEOUT || '25000', 10);
const CIRCUIT_COOLDOWN_MS = 60_000;

/** Clés séparées par virgule pour rotation automatique multi-clés. */
function parseKeys(...envNames) {
  const out = [];
  for (const name of envNames) {
    const raw = process.env[name];
    if (!raw) continue;
    for (const part of String(raw).split(',')) {
      const k = part.trim();
      if (k && !out.includes(k)) out.push(k);
    }
  }
  return out;
}

const keyCursor = new Map();
function nextKey(providerId, keys) {
  if (!keys.length) return '';
  const idx = (keyCursor.get(providerId) || 0) % keys.length;
  keyCursor.set(providerId, idx + 1);
  return keys[idx];
}

/** Coupe-circuit par fournisseur (timestamp de fin de pause). */
const circuitUntil = new Map();
function isTripped(id) {
  const until = circuitUntil.get(id) || 0;
  if (until > Date.now()) return true;
  if (until) circuitUntil.delete(id);
  return false;
}
function trip(id, ms = CIRCUIT_COOLDOWN_MS) {
  circuitUntil.set(id, Date.now() + ms);
}
export function resetAiCircuitBreaker() {
  circuitUntil.clear();
  keyCursor.clear();
}

/** Liste ordonnée des fournisseurs IA open-source configurés. */
export function getConfiguredProviders() {
  const providers = [];

  if (OLLAMA_BASE_URL) {
    providers.push({
      id: 'ollama',
      type: 'ollama',
      baseUrl: OLLAMA_BASE_URL,
      model: OLLAMA_MODEL,
      keys: [],
      timeout: OLLAMA_TIMEOUT,
    });
  }

  const groqKeys = parseKeys('GROQ_API_KEYS', 'GROQ_API_KEY');
  if (groqKeys.length) {
    providers.push({
      id: 'groq',
      type: 'openai',
      baseUrl: 'https://api.groq.com/openai/v1',
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      keys: groqKeys,
      timeout: 20_000,
    });
  }

  const cerebrasKeys = parseKeys('CEREBRAS_API_KEYS', 'CEREBRAS_API_KEY');
  if (cerebrasKeys.length) {
    providers.push({
      id: 'cerebras',
      type: 'openai',
      baseUrl: 'https://api.cerebras.ai/v1',
      model: process.env.CEREBRAS_MODEL || 'llama-3.3-70b',
      keys: cerebrasKeys,
      timeout: 20_000,
    });
  }

  const mistralKeys = parseKeys('MISTRAL_API_KEYS', 'MISTRAL_API_KEY');
  if (mistralKeys.length) {
    providers.push({
      id: 'mistral',
      type: 'openai',
      baseUrl: 'https://api.mistral.ai/v1',
      model: process.env.MISTRAL_MODEL || 'mistral-small-latest',
      keys: mistralKeys,
      timeout: 20_000,
    });
  }

  const openRouterKeys = parseKeys('OPENROUTER_API_KEYS', 'OPENROUTER_API_KEY');
  if (openRouterKeys.length) {
    providers.push({
      id: 'openrouter',
      type: 'openai',
      baseUrl: 'https://openrouter.ai/api/v1',
      model: process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free',
      keys: openRouterKeys,
      timeout: 25_000,
      extraHeaders: {
        'HTTP-Referer': process.env.PUBLIC_SITE_URL || 'https://yann.horyzonshq.tech',
        'X-Title': 'Yann Social',
      },
    });
  }

  const hfKeys = parseKeys('HF_API_KEYS', 'HF_TOKEN', 'HUGGINGFACE_API_KEY');
  if (hfKeys.length) {
    providers.push({
      id: 'huggingface',
      type: 'openai',
      baseUrl: 'https://router.huggingface.co/v1',
      model: process.env.HF_MODEL || 'Qwen/Qwen2.5-72B-Instruct',
      keys: hfKeys,
      timeout: 25_000,
    });
  }

  // Secours open-source sans clé (permet un fonctionnement immédiat en dev/staging
  // avant le déploiement d'Ollama sur le serveur Hostinger).
  if (process.env.POLLINATIONS_ENABLED !== 'false') {
    providers.push({
      id: 'pollinations',
      type: 'openai',
      baseUrl: 'https://text.pollinations.ai/openai',
      model: process.env.POLLINATIONS_MODEL || 'openai',
      keys: [],
      timeout: 20_000,
    });
  }

  return providers;
}

async function fetchWithTimeout(url, init, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`Timeout (${timeoutMs}ms) dépassé`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function callSingleProvider(provider, messages, options = {}) {
  const { temperature = 0.7, max_tokens = 1024 } = options;

  if (provider.type === 'ollama') {
    const res = await fetchWithTimeout(
      `${provider.baseUrl}/api/chat`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: provider.model,
          messages,
          stream: false,
          options: { temperature, num_predict: max_tokens },
        }),
      },
      provider.timeout
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      const e = new Error(`Ollama HTTP ${res.status}: ${errText.slice(0, 200)}`);
      e.status = res.status;
      throw e;
    }
    const data = await res.json();
    return String(data.message?.content || data.response || '').trim();
  }

  // Fournisseur compatible OpenAI (/chat/completions)
  const key = nextKey(provider.id, provider.keys);
  const headers = {
    'Content-Type': 'application/json',
    ...(provider.extraHeaders || {}),
  };
  if (key) headers.Authorization = `Bearer ${key}`;

  const endpoint = provider.baseUrl.endsWith('/chat/completions')
    ? provider.baseUrl
    : `${provider.baseUrl}/chat/completions`;

  const res = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: provider.model,
        messages,
        temperature,
        max_tokens,
        stream: false,
      }),
    },
    provider.timeout
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const e = new Error(`${provider.id} HTTP ${res.status}: ${errText.slice(0, 200)}`);
    e.status = res.status;
    throw e;
  }

  const data = await res.json();
  return String(data.choices?.[0]?.message?.content || '').trim();
}

let lastActiveProvider = null;

/**
 * Appel chat (messages style OpenAI) avec bascule automatique sur les fournisseurs sains.
 * @param {Array<{role: string, content: string}>} messages
 * @param {object} options
 * @returns {Promise<string>}
 */
async function callOllamaChat(messages, options = {}) {
  const providers = getConfiguredProviders();
  if (!providers.length) {
    throw new Error('Aucun fournisseur IA configuré (définissez OLLAMA_BASE_URL ou GROQ_API_KEY).');
  }

  const errors = [];
  for (const provider of providers) {
    if (isTripped(provider.id)) continue;
    const attempts = Math.max(1, Math.min(provider.keys.length, 3));
    for (let i = 0; i < attempts; i++) {
      try {
        const text = await callSingleProvider(provider, messages, options);
        if (!text) throw new Error('réponse vide');
        lastActiveProvider = { id: provider.id, model: provider.model };
        return text;
      } catch (err) {
        errors.push(`${provider.id}: ${err.message}`);
        const isQuotaOrAuth = err.status === 401 || err.status === 403 || err.status === 429;
        // Si ce n'est pas un problème de clé (ou si toutes les clés ont échoué), on coupe ce provider 60s.
        if (!isQuotaOrAuth || i === attempts - 1) {
          trip(provider.id, err.status === 429 ? 30_000 : CIRCUIT_COOLDOWN_MS);
          break;
        }
      }
    }
  }

  throw new Error(`Tous les fournisseurs IA sont indisponibles (${errors.join(' | ')})`);
}

/**
 * Appel de base (prompt simple + system optionnel) — rétrocompatible avec tout le backend.
 * @param {string} prompt
 * @param {object} options { temperature, max_tokens, system }
 * @returns {Promise<string>}
 */
async function callOllama(prompt, options = {}) {
  const messages = [];
  if (options.system) messages.push({ role: 'system', content: String(options.system) });
  messages.push({ role: 'user', content: String(prompt) });
  return callOllamaChat(messages, options);
}

/**
 * Vérifie l'état de santé de l'ensemble du moteur IA.
 * @returns {Promise<boolean>}
 */
async function checkOllamaHealth() {
  const status = await getAiHealthDetails();
  return status.ok;
}

export async function getAiHealthDetails() {
  const providers = getConfiguredProviders();
  let ollamaReachable = false;

  if (OLLAMA_BASE_URL) {
    try {
      const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, { signal: AbortSignal.timeout(4000) });
      ollamaReachable = res.ok;
    } catch {
      ollamaReachable = false;
    }
  }

  const healthyCount = providers.filter((p) => (p.id === 'ollama' ? ollamaReachable : !isTripped(p.id))).length;
  return {
    ok: healthyCount > 0,
    activeProvider: lastActiveProvider || (providers[0] ? { id: providers[0].id, model: providers[0].model } : null),
    ollamaConfigured: Boolean(OLLAMA_BASE_URL),
    ollamaReachable,
    providers: providers.map((p) => ({
      id: p.id,
      model: p.model,
      keysCount: p.keys.length,
      tripped: isTripped(p.id),
    })),
  };
}

export { callOllama, callOllamaChat, checkOllamaHealth, OLLAMA_BASE_URL, OLLAMA_MODEL };
