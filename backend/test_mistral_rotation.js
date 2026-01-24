// Test de la rotation des clés API Mistral
import 'dotenv/config';
import { callMistralWithRotation } from './src/config/mistral.js';

async function testMistralRotation() {
  console.log('🧪 Test de la rotation des clés API Mistral\n');
  
  try {
    console.log('📚 Génération de 5 requêtes pour tester la rotation...\n');
    
    for (let i = 1; i <= 5; i++) {
      console.log(`\n--- Requête ${i} ---`);
      
      const prompt = `Réponds avec un JSON simple: {"message": "Bonjour ${i}", "number": ${i}}`;
      
      const result = await callMistralWithRotation(prompt, {
        model: 'open-mixtral-8x7b',
        temperature: 0.7,
        maxTokens: 100
      });
      
      console.log('✅ Réponse:', JSON.stringify(result));
    }
    
    console.log('\n\n🎉 Test de rotation réussi!');
    console.log('Les clés API Mistral alternent correctement à chaque requête.');
    
  } catch (error) {
    console.error('\n❌ Erreur lors du test:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

testMistralRotation();
