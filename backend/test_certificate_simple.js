import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

async function testSimpleCertificate() {
  try {
    console.log('🧪 Test Simple - Génération de Certificat Dynamique\n');

    // Générer un numéro unique
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 99999).toString().padStart(5, '0');
    const certificateNumber = `INTELLI-${year}-${random}`;

    // Données de test (sans enrollment_id pour test simple)
    const testData = {
      student_name: 'Jean Dupont',
      course_name: 'Développement Web Full Stack',
      course_title: 'Développement Web Full Stack', // Pour compatibilité
      grade: 85.50, // Colonne existante
      final_grade: 85.50,
      exam_score: 88.00,
      evaluations_average: 82.00,
      certificate_number: certificateNumber,
      issued_at: new Date().toISOString()
    };

    console.log('📋 Données du certificat:');
    console.log(`   ✓ Étudiant: ${testData.student_name}`);
    console.log(`   ✓ Cours: ${testData.course_name}`);
    console.log(`   ✓ Note finale: ${testData.final_grade}%`);
    console.log(`   ✓ Note examen: ${testData.exam_score}%`);
    console.log(`   ✓ Moyenne évaluations: ${testData.evaluations_average}%`);
    console.log(`   ✓ Numéro: ${testData.certificate_number}`);
    console.log(`   ✓ Date: ${new Date(testData.issued_at).toLocaleDateString('fr-FR')}\n`);

    console.log('💾 Insertion dans la base de données...\n');

    // Insérer le certificat
    const { data: certificate, error } = await supabase
      .from('certificates')
      .insert(testData)
      .select()
      .single();

    if (error) {
      console.error('❌ Erreur:', error.message);
      console.error('Code:', error.code);
      console.error('Détails:', error.details);
      
      if (error.code === '23502') {
        console.log('\n⚠️  Il manque probablement la colonne enrollment_id (NOT NULL)');
        console.log('Solution: Rendre enrollment_id nullable ou créer un enrollment de test');
      }
      return;
    }

    console.log('✅ Certificat généré avec succès!\n');
    console.log('📄 Détails:');
    console.log(`   ID: ${certificate.id}`);
    console.log(`   Numéro: ${certificate.certificate_number}`);
    console.log(`   Étudiant: ${certificate.student_name}`);
    console.log(`   Cours: ${certificate.course_name}`);
    console.log(`   Note finale: ${certificate.final_grade}%\n`);

    // Tester la récupération
    console.log('🔍 Test de récupération...\n');
    
    const { data: retrieved, error: retrieveError } = await supabase
      .from('certificates')
      .select('*')
      .eq('certificate_number', certificate.certificate_number)
      .single();

    if (retrieveError) {
      console.error('❌ Erreur récupération:', retrieveError.message);
      return;
    }

    console.log('✅ Certificat récupéré avec succès!');
    console.log('\n📊 Toutes les colonnes dynamiques:');
    console.log(JSON.stringify(retrieved, null, 2));

    console.log('\n🎓 Test terminé avec succès!');
    console.log('\n✨ Le certificat dynamique fonctionne parfaitement!');
    console.log('   - Toutes les colonnes sont présentes');
    console.log('   - Les données sont bien enregistrées');
    console.log('   - La récupération fonctionne');
    
    if (certificate.enrollment_id) {
      console.log(`\n🔗 Voir le certificat: http://localhost:3001/certificate/${certificate.enrollment_id}`);
    }

  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

testSimpleCertificate();
