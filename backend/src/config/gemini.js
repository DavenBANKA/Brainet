import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

// Récupérer toutes les clés API depuis .env
// Support de deux formats : GEMINI_API_KEYS="key1,key2,key3" OU GEMINI_API_KEY_1, GEMINI_API_KEY_2, etc.
let API_KEYS = [];

if (process.env.GEMINI_API_KEYS) {
  // Format avec virgules
  API_KEYS = process.env.GEMINI_API_KEYS.split(',').map(key => key.trim());
} else {
  // Format avec numéros
  for (let i = 1; i <= 10; i++) {
    const key = process.env[`GEMINI_API_KEY_${i}`];
    if (key) {
      API_KEYS.push(key.trim());
    }
  }
}

if (API_KEYS.length === 0) {
  console.warn('⚠️  Aucune clé Gemini API trouvée. Vérifiez votre fichier .env');
} else {
  console.log(`🔑 ${API_KEYS.length} clés Gemini API configurées`);
}

// État de rotation des clés
let currentKeyIndex = 0;
let keyUsageCount = new Map(); // Compteur d'utilisation par clé
let failedKeys = new Set(); // Clés qui ont échoué

// Initialiser le compteur pour chaque clé
API_KEYS.forEach((key, index) => {
  keyUsageCount.set(index, 0);
});

/**
 * Obtenir la prochaine clé API disponible avec rotation automatique
 */
function getNextApiKey() {
  if (API_KEYS.length === 0) {
    throw new Error('Aucune clé API Gemini disponible');
  }

  // Si toutes les clés ont échoué, réinitialiser
  if (failedKeys.size === API_KEYS.length) {
    console.log('🔄 Toutes les clés ont échoué, réinitialisation...');
    failedKeys.clear();
    currentKeyIndex = 0;
  }

  // Trouver la prochaine clé non échouée
  let attempts = 0;
  while (attempts < API_KEYS.length) {
    if (!failedKeys.has(currentKeyIndex)) {
      const key = API_KEYS[currentKeyIndex];
      const usage = keyUsageCount.get(currentKeyIndex);
      
      console.log(`🔑 Utilisation de la clé #${currentKeyIndex + 1} (${usage} requêtes)`);
      
      return {
        key,
        index: currentKeyIndex
      };
    }
    
    currentKeyIndex = (currentKeyIndex + 1) % API_KEYS.length;
    attempts++;
  }

  throw new Error('Aucune clé API disponible');
}

/**
 * Marquer une clé comme échouée et passer à la suivante
 */
function markKeyAsFailed(keyIndex) {
  console.log(`❌ Clé #${keyIndex + 1} marquée comme échouée`);
  failedKeys.add(keyIndex);
  
  // Passer à la clé suivante
  currentKeyIndex = (keyIndex + 1) % API_KEYS.length;
}

/**
 * Incrémenter le compteur d'utilisation d'une clé
 */
function incrementKeyUsage(keyIndex) {
  const currentCount = keyUsageCount.get(keyIndex) || 0;
  keyUsageCount.set(keyIndex, currentCount + 1);
  
  // Rotation automatique après 50 requêtes (optionnel)
  if (currentCount + 1 >= 50) {
    console.log(`🔄 Rotation automatique : clé #${keyIndex + 1} a atteint 50 requêtes`);
    currentKeyIndex = (keyIndex + 1) % API_KEYS.length;
  }
}

/**
 * Appeler l'API Gemini avec rotation automatique des clés
 */
export async function callGeminiWithRotation(prompt, options = {}) {
  const maxRetries = API_KEYS.length; // Essayer toutes les clés
  let lastError = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const { key, index } = getNextApiKey();
      
      // Créer une instance Gemini avec la clé actuelle
      const genAI = new GoogleGenerativeAI(key);
      const model = genAI.getGenerativeModel({ 
        model: options.model || "gemini-flash-lite-latest"
      });

      // Configuration de génération
      const generationConfig = {
        temperature: options.temperature || 0.7,
        topP: options.topP || 0.95,
        topK: options.topK || 40,
        maxOutputTokens: options.maxOutputTokens || 8192,
        responseMimeType: "application/json",
      };

      // Appeler l'API
      const result = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig,
      });

      const response = result.response;
      const text = response.text();

      // Succès : incrémenter le compteur et passer à la clé suivante
      incrementKeyUsage(index);
      currentKeyIndex = (index + 1) % API_KEYS.length;

      return JSON.parse(text);

    } catch (error) {
      lastError = error;
      
      // Vérifier si c'est une erreur de quota
      if (error.message?.includes('quota') || 
          error.message?.includes('429') ||
          error.message?.includes('RESOURCE_EXHAUSTED')) {
        
        console.log(`⚠️  Quota atteint pour la clé #${currentKeyIndex + 1}, rotation...`);
        markKeyAsFailed(currentKeyIndex);
        
        // Continuer avec la prochaine clé
        continue;
      }
      
      // Pour les autres erreurs, réessayer avec la même clé
      console.error(`❌ Erreur avec la clé #${currentKeyIndex + 1}:`, error.message);
      
      // Si c'est la dernière tentative, lancer l'erreur
      if (attempt === maxRetries - 1) {
        throw error;
      }
    }
  }

  throw new Error(`Échec après ${maxRetries} tentatives. Dernière erreur: ${lastError?.message}`);
}

/**
 * Obtenir les statistiques d'utilisation des clés
 */
export function getKeyStats() {
  return {
    total_keys: API_KEYS.length,
    current_key: currentKeyIndex + 1,
    failed_keys: Array.from(failedKeys).map(i => i + 1),
    usage: Array.from(keyUsageCount.entries()).map(([index, count]) => ({
      key_number: index + 1,
      requests: count,
      status: failedKeys.has(index) ? 'failed' : 'active'
    }))
  };
}

/**
 * Réinitialiser l'état des clés (utile pour les tests)
 */
export function resetKeyRotation() {
  currentKeyIndex = 0;
  failedKeys.clear();
  API_KEYS.forEach((key, index) => {
    keyUsageCount.set(index, 0);
  });
  console.log('🔄 État des clés réinitialisé');
}

/**
 * Obtenir une instance du modèle Gemini avec rotation automatique
 */
export function getGeminiModel(modelName = "gemini-flash-lite-latest") {
  if (API_KEYS.length === 0) {
    throw new Error('Aucune clé API Gemini disponible');
  }

  const { key, index } = getNextApiKey();
  const genAI = new GoogleGenerativeAI(key);
  
  // Incrémenter le compteur d'utilisation
  incrementKeyUsage(index);
  
  // Passer à la clé suivante pour la prochaine requête
  currentKeyIndex = (index + 1) % API_KEYS.length;
  
  return genAI.getGenerativeModel({ model: modelName });
}
