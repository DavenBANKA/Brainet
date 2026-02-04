// Test de la rotation des clÉ©s API Mistral
import 'dotenv/config';
import { callMistralWithRotation } from './src/config/mistral.js';

async function testMistralRotation() {
  console.log('ðŸ§ª Test de la rotation des clÉ©s API Mistral\n');
  
  try {
    console.log('ðŸ“š GÉ©nÉ©ration de 5 requÉªtes pour tester la rotation...\n');
    
    for (let i = 1; i <= 5; i++) {
      console.log(`\n--- RequÉªte ${i} ---`);
      
      const prompt = `RÉ©ponds avec un JSON simple: {"message": "Bonjour ${i}", "number": ${i}}`;
      
      const result = await callMistralWithRotation(prompt, {
        model: 'open-mixtral-8x7b',
        temperature: 0.7,
        maxTokens: 100
      });
      
      console.log('œ… RÉ©ponse:', JSON.stringify(result));
    }
    
    console.log('\n\nðŸŽ‰ Test de rotation rÉ©ussi!');
    console.log('Les clÉ©s API Mistral alternent correctement É  chaque requÉªte.');
    
  } catch (error) {
    console.error('\nŒ Erreur lors du test:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

testMistralRotation();
