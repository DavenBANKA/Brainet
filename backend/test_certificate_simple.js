import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

async function testSimpleCertificate() {
  try {
    console.log('ðŸ§ª Test Simple - GÉ©nÉ©ration de Certificat Dynamique\n');

    // GÉ©nÉ©rer un numÉ©ro unique
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 99999).toString().padStart(5, '0');
    const certificateNumber = `Brainet-${year}-${random}`;

    // DonnÉ©es de test (sans enrollment_id pour test simple)
    const testData = {
      student_name: 'Jean Dupont',
      course_name: 'DÉ©veloppement Web Full Stack',
      course_title: 'DÉ©veloppement Web Full Stack', // Pour compatibilitÉ©
      grade: 85.50, // Colonne existante
      final_grade: 85.50,
      exam_score: 88.00,
      evaluations_average: 82.00,
      certificate_number: certificateNumber,
      issued_at: new Date().toISOString()
    };

    console.log('ðŸ“‹ DonnÉ©es du certificat:');
    console.log(`   œ“ É‰tudiant: ${testData.student_name}`);
    console.log(`   œ“ Cours: ${testData.course_name}`);
    console.log(`   œ“ Note finale: ${testData.final_grade}%`);
    console.log(`   œ“ Note examen: ${testData.exam_score}%`);
    console.log(`   œ“ Moyenne É©valuations: ${testData.evaluations_average}%`);
    console.log(`   œ“ NumÉ©ro: ${testData.certificate_number}`);
    console.log(`   œ“ Date: ${new Date(testData.issued_at).toLocaleDateString('fr-FR')}\n`);

    console.log('ðŸ’¾ Insertion dans la base de donnÉ©es...\n');

    // InsÉ©rer le certificat
    const { data: certificate, error } = await supabase
      .from('certificates')
      .insert(testData)
      .select()
      .single();

    if (error) {
      console.error('Œ Erreur:', error.message);
      console.error('Code:', error.code);
      console.error('DÉ©tails:', error.details);
      
      if (error.code === '23502') {
        console.log('\nš ï¸  Il manque probablement la colonne enrollment_id (NOT NULL)');
        console.log('Solution: Rendre enrollment_id nullable ou crÉ©er un enrollment de test');
      }
      return;
    }

    console.log('œ… Certificat gÉ©nÉ©rÉ© avec succÉ¨s!\n');
    console.log('ðŸ“„ DÉ©tails:');
    console.log(`   ID: ${certificate.id}`);
    console.log(`   NumÉ©ro: ${certificate.certificate_number}`);
    console.log(`   É‰tudiant: ${certificate.student_name}`);
    console.log(`   Cours: ${certificate.course_name}`);
    console.log(`   Note finale: ${certificate.final_grade}%\n`);

    // Tester la rÉ©cupÉ©ration
    console.log('ðŸ” Test de rÉ©cupÉ©ration...\n');
    
    const { data: retrieved, error: retrieveError } = await supabase
      .from('certificates')
      .select('*')
      .eq('certificate_number', certificate.certificate_number)
      .single();

    if (retrieveError) {
      console.error('Œ Erreur rÉ©cupÉ©ration:', retrieveError.message);
      return;
    }

    console.log('œ… Certificat rÉ©cupÉ©rÉ© avec succÉ¨s!');
    console.log('\nðŸ“Š Toutes les colonnes dynamiques:');
    console.log(JSON.stringify(retrieved, null, 2));

    console.log('\nðŸŽ“ Test terminÉ© avec succÉ¨s!');
    console.log('\nœ¨ Le certificat dynamique fonctionne parfaitement!');
    console.log('   - Toutes les colonnes sont prÉ©sentes');
    console.log('   - Les donnÉ©es sont bien enregistrÉ©es');
    console.log('   - La rÉ©cupÉ©ration fonctionne');
    
    if (certificate.enrollment_id) {
      console.log(`\nðŸ”— Voir le certificat: http://localhost:3001/certificate/${certificate.enrollment_id}`);
    }

  } catch (error) {
    console.error('Œ Erreur:', error.message);
  }
}

testSimpleCertificate();

