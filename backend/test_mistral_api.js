import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

const apiKeys = process.env.MISTRAL_API_KEYS.split(',');

async function testMistralKey(apiKey, index) {
  try {
    console.log(`\n🔑 Test de la clé ${index + 1}/${apiKeys.length}...`);
    console.log(`   Clé: ${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 5)}`);
    
    const response = await axios.post(
      'https://api.mistral.ai/v1/chat/completions',
      {
        model: 'mistral-small-latest',
        messages: [
          {
            role: 'user',
            content: 'Dis juste "OK" si tu fonctionnes'
          }
        ],
        max_tokens: 10
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        timeout: 10000
      }
    );

    console.log(`   ✅ Clé ${index + 1} FONCTIONNE !`);
    console.log(`   Réponse: ${response.data.choices[0].message.content}`);
    console.log(`   Tokens utilisés: ${response.data.usage.total_tokens}`);
    return { success: true, key: index + 1 };
    
  } catch (error) {
    if (error.response) {
      console.log(`   ❌ Clé ${index + 1} ERREUR: ${error.response.status} - ${error.response.data.message || error.response.statusText}`);
      
      if (error.response.status === 401) {
        console.log(`   💡 La clé est invalide ou expirée`);
      } else if (error.response.status === 429) {
        console.log(`   💡 Limite de requêtes atteinte (quota épuisé)`);
      }
    } else {
      console.log(`   ❌ Clé ${index + 1} ERREUR: ${error.message}`);
    }
    return { success: false, key: index + 1, error: error.message };
  }
}

async function testAllKeys() {
  console.log('🚀 Test des clés API Mistral...\n');
  console.log(`📊 Nombre de clés à tester: ${apiKeys.length}`);
  
  const results = [];
  
  for (let i = 0; i < apiKeys.length; i++) {
    const result = await testMistralKey(apiKeys[i].trim(), i);
    results.push(result);
    
    // Pause entre les requêtes pour éviter le rate limiting
    if (i < apiKeys.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  console.log('\n\n📈 RÉSUMÉ:');
  console.log('═══════════════════════════════════════');
  
  const working = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);
  
  console.log(`✅ Clés fonctionnelles: ${working.length}/${apiKeys.length}`);
  console.log(`❌ Clés non fonctionnelles: ${failed.length}/${apiKeys.length}`);
  
  if (working.length > 0) {
    console.log(`\n✨ Clés actives: ${working.map(r => r.key).join(', ')}`);
  }
  
  if (failed.length > 0) {
    console.log(`\n⚠️  Clés à remplacer: ${failed.map(r => r.key).join(', ')}`);
  }
  
  if (working.length === 0) {
    console.log('\n🚨 ATTENTION: Aucune clé ne fonctionne ! Il faut en ajouter de nouvelles.');
  } else if (working.length < apiKeys.length) {
    console.log('\n💡 Conseil: Remplace les clés non fonctionnelles pour optimiser la rotation.');
  } else {
    console.log('\n🎉 Toutes les clés fonctionnent parfaitement !');
  }
}

testAllKeys();
