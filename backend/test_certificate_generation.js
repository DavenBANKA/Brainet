import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

async function testCertificateGeneration() {
  try {
    console.log('🧪 Test de génération de certificat dynamique\n');

    // D'abord, vérifier la structure de la table
    console.log('🔍 Vérification de la structure de la table...\n');

    // Créer un enrollment de test si nécessaire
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
      console.log('⚠️  Aucun étudiant ou cours trouvé dans la base de données.');
      console.log('Veuillez d\'abord créer un compte et un cours.\n');
      return;
    }

    // Créer un enrollment de test
    const { data: enrollment, error: enrollError } = await supabase
      .from('enrollments')
      .insert({
        student_id: student.id,
        course_id: course.id,
        status: 'active'
      })
      .select()
      .single();

    if (enrollError && enrollError.code !== '23505') { // Ignorer si déjà existe
      console.error('❌ Erreur création enrollment:', enrollError.message);
      return;
    }

    const enrollmentId = enrollment?.id || (await supabase
      .from('enrollments')
      .select('id')
      .eq('student_id', student.id)
      .eq('course_id', course.id)
      .single()).data.id;

    // Données de test
    const testData = {
      enrollment_id: enrollmentId,
      student_name: student.name,
      course_name: course.title,
      course_title: course.title, // Pour compatibilité si la colonne existe
      final_grade: 85.50,
      exam_score: 88.00,
      evaluations_average: 82.00,
      certificate_number: `INTELLI-${new Date().getFullYear()}-${Math.floor(Math.random() * 99999).toString().padStart(5, '0')}`,
      issued_at: new Date().toISOString(),
      created_at: new Date().toISOString()
    };

    console.log('📋 Données du certificat:');
    console.log(`   - Étudiant: ${testData.student_name}`);
    console.log(`   - Cours: ${testData.course_name}`);
    console.log(`   - Note finale: ${testData.final_grade}%`);
    console.log(`   - Note examen: ${testData.exam_score}%`);
    console.log(`   - Moyenne évaluations: ${testData.evaluations_average}%`);
    console.log(`   - Numéro: ${testData.certificate_number}`);
    console.log(`   - Date: ${new Date(testData.issued_at).toLocaleDateString('fr-FR')}\n`);

    // Insérer le certificat de test
    const { data: certificate, error } = await supabase
      .from('certificates')
      .insert(testData)
      .select()
      .single();

    if (error) {
      console.error('❌ Erreur lors de l\'insertion:', error.message);
      
      // Si l'erreur est due à des colonnes manquantes, afficher les détails
      if (error.code === '42703') {
        console.log('\n⚠️  COLONNES MANQUANTES DÉTECTÉES!');
        console.log('Veuillez exécuter la migration SQL dans Supabase:\n');
        console.log('🔗 https://supabase.com/dashboard/project/gmhvkdxpwsqkzmngecgd/sql/new\n');
        console.log('Voir le fichier: backend/migration_add_certificate_fields.sql');
      } else if (error.code === '23502') {
        console.log('\n⚠️  COLONNE NOT NULL MANQUANTE!');
        console.log('Détails:', error.message);
        console.log('\nLa table certificates a probablement une colonne "course_title" au lieu de "course_name".');
        console.log('Veuillez exécuter la migration pour ajouter les bonnes colonnes.\n');
      }
      return;
    }

    console.log('✅ Certificat généré avec succès!');
    console.log(`   ID: ${certificate.id}`);
    console.log(`   Enrollment ID: ${certificate.enrollment_id}`);
    console.log(`   Numéro: ${certificate.certificate_number}\n`);

    // Tester la récupération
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
    console.log('📄 Données complètes:');
    console.log(JSON.stringify(retrieved, null, 2));

    console.log('\n🎓 Test terminé avec succès!');
    console.log(`\n🔗 Voir le certificat: http://localhost:3001/certificate/${certificate.enrollment_id}`);

  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

testCertificateGeneration();
