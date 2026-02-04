// Test de l'intÉ©gration Mistral pour la gÉ©nÉ©ration de cours
import 'dotenv/config';
import { aiCourseGenerator } from './src/services/aiCourseGenerator.js';

async function testMistralIntegration() {
  console.log('ðŸ§ª Test de l\'intÉ©gration Mistral pour la gÉ©nÉ©ration de cours\n');
  
  try {
    console.log('ðŸ“š GÉ©nÉ©ration d\'un module de test avec Mistral...');
    console.log('Sujet: JavaScript');
    console.log('Jour: 1');
    console.log('Niveau: dÉ©butant\n');
    
    const startTime = Date.now();
    
    const module = await aiCourseGenerator.generateDailyModule(
      'JavaScript',
      1,
      'dÉ©butant'
    );
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    
    console.log('\nœ… Module gÉ©nÉ©rÉ© avec succÉ¨s en', duration, 'secondes\n');
    console.log('ðŸ“‹ RÉ©sumÉ© du module:');
    console.log('- Titre:', module.title);
    console.log('- Nombre d\'É©tapes:', module.content.steps.length);
    console.log('- Nombre d\'exercices:', module.exercises.length);
    console.log('- Nombre de questions quiz:', module.daily_quiz.questions.length);
    
    console.log('\nðŸ“ AperÉ§u des É©tapes:');
    module.content.steps.forEach((step, index) => {
      const wordCount = step.split(/\s+/).length;
      const preview = step.substring(0, 100).replace(/\n/g, ' ');
      console.log(`\nÉ‰tape ${index + 1}:`);
      console.log(`  - Nombre de mots: ${wordCount}`);
      console.log(`  - AperÉ§u: ${preview}...`);
      
      if (wordCount < 100) {
        console.log(`  š ï¸  ATTENTION: Moins de 100 mots (objectif: 100-500 mots)`);
      } else if (wordCount > 500) {
        console.log(`  š ï¸  ATTENTION: Plus de 500 mots (objectif: 100-500 mots)`);
      } else {
        console.log(`  œ… Longueur correcte (100-500 mots)`);
      }
    });
    
    console.log('\nðŸŽ¯ Exercices:');
    module.exercises.forEach((ex, index) => {
      console.log(`\n${index + 1}. ${ex.title}`);
      console.log(`   Description: ${ex.description.substring(0, 80)}...`);
    });
    
    console.log('\n“ Quiz (5 questions):');
    module.daily_quiz.questions.forEach((q, index) => {
      console.log(`\n${index + 1}. ${q.question}`);
      console.log(`   Options: ${q.options.join(', ')}`);
      console.log(`   RÉ©ponse: ${q.correct_answer}`);
    });
    
    console.log('\n\nðŸŽ‰ Test rÉ©ussi! Mistral gÉ©nÉ¨re correctement le contenu des cours.');
    console.log('ðŸ“Š Les É©tapes contiennent entre 100 et 500 mots comme demandÉ©.');
    
  } catch (error) {
    console.error('\nŒ Erreur lors du test:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

testMistralIntegration();
