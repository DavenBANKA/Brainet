import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

async function testCertificateGeneration() {
  try {
    console.log('ðŸ§ª Test de gÉ©nÉ©ration de certificat dynamique\n');

    // D'abord, vÉ©rifier la structure de la table
    console.log('ðŸ” VÉ©rification de la structure de la table...\n');

    // CrÉ©er un enrollment de test si nÉ©cessaire
    const { data: student } = await supabase
      .from('students')
      .select('id, name')
      .limit(1)
      .single();

    const { data: course } = await supabase
      .from('courses')
      .select('id, title')
      .limit(1)
      .single();

    if (!student || !course) {
      console.log('š ï¸  Aucun É©tudiant ou cours trouvÉ© dans la base de donnÉ©es.');
      console.log('Veuillez d\'abord crÉ©er un compte et un cours.\n');
      return;
    }

    // CrÉ©er un enrollment de test
    const { data: enrollment, error: enrollError } = await supabase
      .from('enrollments')
      .insert({
        student_id: student.id,
        course_id: course.id,
        status: 'active'
      })
      .select()
      .single();

    if (enrollError && enrollError.code !== '23505') { // Ignorer si dÉ©jÉ  existe
      console.error('Œ Erreur crÉ©ation enrollment:', enrollError.message);
      return;
    }

    const enrollmentId = enrollment?.id || (await supabase
      .from('enrollments')
      .select('id')
      .eq('student_id', student.id)
      .eq('course_id', course.id)
      .single()).data.id;

    // DonnÉ©es de test
    const testData = {
      enrollment_id: enrollmentId,
      student_name: student.name,
      course_name: course.title,
      course_title: course.title, // Pour compatibilitÉ© si la colonne existe
      final_grade: 85.50,
      exam_score: 88.00,
      evaluations_average: 82.00,
      certificate_number: `Brainet-${new Date().getFullYear()}-${Math.floor(Math.random() * 99999).toString().padStart(5, '0')}`,
      issued_at: new Date().toISOString(),
      created_at: new Date().toISOString()
    };

    console.log('ðŸ“‹ DonnÉ©es du certificat:');
    console.log(`   - É‰tudiant: ${testData.student_name}`);
    console.log(`   - Cours: ${testData.course_name}`);
    console.log(`   - Note finale: ${testData.final_grade}%`);
    console.log(`   - Note examen: ${testData.exam_score}%`);
    console.log(`   - Moyenne É©valuations: ${testData.evaluations_average}%`);
    console.log(`   - NumÉ©ro: ${testData.certificate_number}`);
    console.log(`   - Date: ${new Date(testData.issued_at).toLocaleDateString('fr-FR')}\n`);

    // InsÉ©rer le certificat de test
    const { data: certificate, error } = await supabase
      .from('certificates')
      .insert(testData)
      .select()
      .single();

    if (error) {
      console.error('Œ Erreur lors de l\'insertion:', error.message);
      
      // Si l'erreur est due É  des colonnes manquantes, afficher les dÉ©tails
      if (error.code === '42703') {
        console.log('\nš ï¸  COLONNES MANQUANTES DÉ‰TECTÉ‰ES!');
        console.log('Veuillez exÉ©cuter la migration SQL dans Supabase:\n');
        console.log('ðŸ”— https://supabase.com/dashboard/project/gmhvkdxpwsqkzmngecgd/sql/new\n');
        console.log('Voir le fichier: backend/migration_add_certificate_fields.sql');
      } else if (error.code === '23502') {
        console.log('\nš ï¸  COLONNE NOT NULL MANQUANTE!');
        console.log('DÉ©tails:', error.message);
        console.log('\nLa table certificates a probablement une colonne "course_title" au lieu de "course_name".');
        console.log('Veuillez exÉ©cuter la migration pour ajouter les bonnes colonnes.\n');
      }
      return;
    }

    console.log('œ… Certificat gÉ©nÉ©rÉ© avec succÉ¨s!');
    console.log(`   ID: ${certificate.id}`);
    console.log(`   Enrollment ID: ${certificate.enrollment_id}`);
    console.log(`   NumÉ©ro: ${certificate.certificate_number}\n`);

    // Tester la rÉ©cupÉ©ration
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
    console.log('ðŸ“„ DonnÉ©es complÉ¨tes:');
    console.log(JSON.stringify(retrieved, null, 2));

    console.log('\nðŸŽ“ Test terminÉ© avec succÉ¨s!');
    console.log(`\nðŸ”— Voir le certificat: http://localhost:3001/certificate/${certificate.enrollment_id}`);

  } catch (error) {
    console.error('Œ Erreur:', error.message);
  }
}

testCertificateGeneration();

