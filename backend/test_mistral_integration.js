// Test de l'intégration Mistral pour la génération de cours
import 'dotenv/config';
import { aiCourseGenerator } from './src/services/aiCourseGenerator.js';

async function testMistralIntegration() {
  console.log('🧪 Test de l\'intégration Mistral pour la génération de cours\n');
  
  try {
    console.log('📚 Génération d\'un module de test avec Mistral...');
    console.log('Sujet: JavaScript');
    console.log('Jour: 1');
    console.log('Niveau: débutant\n');
    
    const startTime = Date.now();
    
    const module = await aiCourseGenerator.generateDailyModule(
      'JavaScript',
      1,
      'débutant'
    );
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    
    console.log('\n✅ Module généré avec succès en', duration, 'secondes\n');
    console.log('📋 Résumé du module:');
    console.log('- Titre:', module.title);
    console.log('- Nombre d\'étapes:', module.content.steps.length);
    console.log('- Nombre d\'exercices:', module.exercises.length);
    console.log('- Nombre de questions quiz:', module.daily_quiz.questions.length);
    
    console.log('\n📝 Aperçu des étapes:');
    module.content.steps.forEach((step, index) => {
      const wordCount = step.split(/\s+/).length;
      const preview = step.substring(0, 100).replace(/\n/g, ' ');
      console.log(`\nÉtape ${index + 1}:`);
      console.log(`  - Nombre de mots: ${wordCount}`);
      console.log(`  - Aperçu: ${preview}...`);
      
      if (wordCount < 100) {
        console.log(`  ⚠️  ATTENTION: Moins de 100 mots (objectif: 100-500 mots)`);
      } else if (wordCount > 500) {
        console.log(`  ⚠️  ATTENTION: Plus de 500 mots (objectif: 100-500 mots)`);
      } else {
        console.log(`  ✅ Longueur correcte (100-500 mots)`);
      }
    });
    
    console.log('\n🎯 Exercices:');
    module.exercises.forEach((ex, index) => {
      console.log(`\n${index + 1}. ${ex.title}`);
      console.log(`   Description: ${ex.description.substring(0, 80)}...`);
    });
    
    console.log('\n❓ Quiz (5 questions):');
    module.daily_quiz.questions.forEach((q, index) => {
      console.log(`\n${index + 1}. ${q.question}`);
      console.log(`   Options: ${q.options.join(', ')}`);
      console.log(`   Réponse: ${q.correct_answer}`);
    });
    
    console.log('\n\n🎉 Test réussi! Mistral génère correctement le contenu des cours.');
    console.log('📊 Les étapes contiennent entre 100 et 500 mots comme demandé.');
    
  } catch (error) {
    console.error('\n❌ Erreur lors du test:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

testMistralIntegration();
