import { Mistral } from '@mistralai/mistralai';

// Récupérer les clés API depuis les variables d'environnement
const mistralApiKeysString = process.env.MISTRAL_API_KEYS || process.env.MISTRAL_API_KEY;

if (!mistralApiKeysString) {
  console.error('⚠️ MISTRAL_API_KEYS non trouvée dans les variables d\'environnement');
}

// Séparer les clés par virgule
const mistralApiKeys = mistralApiKeysString ? mistralApiKeysString.split(',').map(k => k.trim()) : [];

console.log(`🔑 ${mistralApiKeys.length} clé(s) Mistral API configurée(s)`);

// Compteur pour la rotation des clés
let currentKeyIndex = 0;
const keyUsageCount = new Array(mistralApiKeys.length).fill(0);

// Fonction pour obtenir la prochaine clé (rotation)
function getNextMistralKey() {
  if (mistralApiKeys.length === 0) {
    throw new Error('Aucune clé API Mistral configurée');
  }
  
  const key = mistralApiKeys[currentKeyIndex];
  const keyNumber = currentKeyIndex + 1;
  const usageCount = keyUsageCount[currentKeyIndex];
  
  console.log(`🔑 Utilisation de la clé Mistral #${keyNumber} (${usageCount} requêtes)`);
  
  // Incrémenter le compteur d'utilisation
  keyUsageCount[currentKeyIndex]++;
  
  // Passer à la clé suivante pour la prochaine requête
  currentKeyIndex = (currentKeyIndex + 1) % mistralApiKeys.length;
  
  return key;
}

// Fonction pour appeler Mistral avec rotation automatique des clés
async function callMistralWithRotation(prompt, options = {}) {
  const apiKey = getNextMistralKey();
  
  const mistralClient = new Mistral({ apiKey });
  
  const {
    model = 'open-mixtral-8x7b',
    temperature = 0.7,
    maxTokens = 8000
  } = options;
  
  try {
    const chatResponse = await mistralClient.chat.complete({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature,
      maxTokens
    });
    
    let jsonContent = chatResponse.choices[0].message.content.trim();
    
    // Nettoyer les balises markdown si présentes
    if (jsonContent.startsWith('```json')) {
      jsonContent = jsonContent.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (jsonContent.startsWith('```')) {
      jsonContent = jsonContent.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    // Parser le JSON
    const result = JSON.parse(jsonContent);
    return result;
  } catch (error) {
    console.error('❌ Erreur Mistral:', error.message);
    throw error;
  }
}

// Créer un client par défaut avec la première clé (pour compatibilité)
const mistralClient = new Mistral({
  apiKey: mistralApiKeys[0] || 'no-key'
});

export { mistralClient, callMistralWithRotation, getNextMistralKey };
