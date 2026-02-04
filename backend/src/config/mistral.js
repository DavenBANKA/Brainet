import { Mistral } from '@mistralai/mistralai';

// RÉ©cupÉ©rer les clÉ©s API depuis les variables d'environnement
const mistralApiKeysString = process.env.MISTRAL_API_KEYS || process.env.MISTRAL_API_KEY;

if (!mistralApiKeysString) {
  console.error('š ï¸ MISTRAL_API_KEYS non trouvÉ©e dans les variables d\'environnement');
}

// SÉ©parer les clÉ©s par virgule
const mistralApiKeys = mistralApiKeysString ? mistralApiKeysString.split(',').map(k => k.trim()) : [];

console.log(`ðŸ”‘ ${mistralApiKeys.length} clÉ©(s) Mistral API configurÉ©e(s)`);

// Compteur pour la rotation des clÉ©s
let currentKeyIndex = 0;
const keyUsageCount = new Array(mistralApiKeys.length).fill(0);

// Fonction pour obtenir la prochaine clÉ© (rotation)
function getNextMistralKey() {
  if (mistralApiKeys.length === 0) {
    throw new Error('Aucune clÉ© API Mistral configurÉ©e');
  }
  
  const key = mistralApiKeys[currentKeyIndex];
  const keyNumber = currentKeyIndex + 1;
  const usageCount = keyUsageCount[currentKeyIndex];
  
  console.log(`ðŸ”‘ Utilisation de la clÉ© Mistral #${keyNumber} (${usageCount} requÉªtes)`);
  
  // IncrÉ©menter le compteur d'utilisation
  keyUsageCount[currentKeyIndex]++;
  
  // Passer É  la clÉ© suivante pour la prochaine requÉªte
  currentKeyIndex = (currentKeyIndex + 1) % mistralApiKeys.length;
  
  return key;
}

// Fonction pour appeler Mistral avec rotation automatique des clÉ©s
async function callMistralWithRotation(prompt, options = {}) {
  const apiKey = getNextMistralKey();
  
  const mistralClient = new Mistral({ apiKey });
  
  const {
    model = 'open-mixtral-8x7b',
    temperature = 0.7,
    maxTokens = 8000
  } = options;
  
  let chatResponse;
  let jsonContent;
  
  try {
    chatResponse = await mistralClient.chat.complete({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature,
      maxTokens
    });
    
    jsonContent = chatResponse.choices[0].message.content.trim();
    
    console.log(`ðŸ“„ RÉ©ponse Mistral (${jsonContent.length} caractÉ¨res)`);
    
    // Nettoyer les balises markdown si prÉ©sentes
    if (jsonContent.startsWith('```json')) {
      jsonContent = jsonContent.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (jsonContent.startsWith('```')) {
      jsonContent = jsonContent.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    // Nettoyer les caractÉ¨res problÉ©matiques de maniÉ¨re plus sÉ»re
    jsonContent = jsonContent
      .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Supprimer les caractÉ¨res de contrÉ´le
      .replace(/\t/g, '  ') // Remplacer les tabs par des espaces
      .replace(/\r\n/g, '\n') // Normaliser les retours É  la ligne
      .replace(/\r/g, '\n'); // Normaliser les retours É  la ligne
    
    // Parser le JSON
    const result = JSON.parse(jsonContent);
    console.log(`œ… JSON parsÉ© avec succÉ¨s`);
    return result;
  } catch (error) {
    console.error('Œ Erreur Mistral:', error.message);
    if (error instanceof SyntaxError && jsonContent) {
      console.error('Œ Erreur de parsing JSON. Contenu reÉ§u (premiers 500 caractÉ¨res):');
      console.error(jsonContent.substring(0, 500));
      console.error('Œ Derniers 500 caractÉ¨res:');
      console.error(jsonContent.substring(Math.max(0, jsonContent.length - 500)));
      
      // Essayer de rÉ©parer le JSON
      try {
        // Supprimer les virgules en trop avant les accolades/crochets fermants
        let fixedJson = jsonContent
          .replace(/,(\s*[}\]])/g, '$1')
          .replace(/([}\]])(\s*)([}\]])/g, '$1,$2$3');
        
        const result = JSON.parse(fixedJson);
        console.log('œ… JSON rÉ©parÉ© et parsÉ© avec succÉ¨s');
        return result;
      } catch (repairError) {
        console.error('Œ Impossible de rÉ©parer le JSON');
      }
    }
    throw error;
  }
}

// CrÉ©er un client par dÉ©faut avec la premiÉ¨re clÉ© (pour compatibilitÉ©)
const mistralClient = new Mistral({
  apiKey: mistralApiKeys[0] || 'no-key'
});

// Obtenir les statistiques d'utilisation des clÉ©s
export function getKeyStats() {
  return {
    totalKeys: mistralApiKeys.length,
    currentKeyIndex: currentKeyIndex,
    keyUsage: keyUsageCount.map((count, index) => ({
      keyNumber: index + 1,
      requestCount: count
    }))
  };
}

// RÉ©initialiser la rotation des clÉ©s
export function resetKeyRotation() {
  currentKeyIndex = 0;
  keyUsageCount.fill(0);
  console.log('ðŸ”„ Rotation des clÉ©s Mistral rÉ©initialisÉ©e');
}

export { mistralClient, callMistralWithRotation, getNextMistralKey };
