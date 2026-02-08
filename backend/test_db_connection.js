import { supabase } from './src/config/supabase.js';

async function testConnection() {
  console.log('🔍 Test de connexion à Supabase...\n');
  
  // Test 1: Vérifier les tables
  console.log('📋 Vérification des tables...');
  
  const tables = ['students', 'enrollments', 'student_notifications', 'courses'];
  
  for (const table of tables) {
    try {
      const { data, error, count } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });
      
      if (error) {
        console.log(`❌ Table "${table}": ERREUR - ${error.message}`);
      } else {
        console.log(`✅ Table "${table}": OK (${count || 0} lignes)`);
      }
    } catch (err) {
      console.log(`❌ Table "${table}": EXCEPTION - ${err.message}`);
    }
  }
  
  // Test 2: Tester avec un ID Firebase spécifique
  console.log('\n🔍 Test avec l\'ID étudiant: X4JogI4cNVarTWSy5tGUZoFd2oj1');
  
  try {
    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*')
      .eq('id', 'X4JogI4cNVarTWSy5tGUZoFd2oj1')
      .single();
    
    if (studentError) {
      console.log(`❌ Étudiant: ${studentError.message}`);
    } else if (student) {
      console.log(`✅ Étudiant trouvé:`, student);
    } else {
      console.log(`⚠️  Étudiant non trouvé`);
    }
  } catch (err) {
    console.log(`❌ Exception: ${err.message}`);
  }
  
  // Test 3: Tester enrollments
  try {
    const { data: enrollments, error: enrollError } = await supabase
      .from('enrollments')
      .select('*, courses(*)')
      .eq('student_id', 'X4JogI4cNVarTWSy5tGUZoFd2oj1');
    
    if (enrollError) {
      console.log(`❌ Enrollments: ${enrollError.message}`);
    } else {
      console.log(`✅ Enrollments: ${enrollments?.length || 0} trouvé(s)`);
    }
  } catch (err) {
    console.log(`❌ Exception enrollments: ${err.message}`);
  }
  
  // Test 4: Tester notifications
  try {
    const { data: notifications, error: notifError } = await supabase
      .from('student_notifications')
      .select('*')
      .eq('student_id', 'X4JogI4cNVarTWSy5tGUZoFd2oj1');
    
    if (notifError) {
      console.log(`❌ Notifications: ${notifError.message}`);
    } else {
      console.log(`✅ Notifications: ${notifications?.length || 0} trouvée(s)`);
    }
  } catch (err) {
    console.log(`❌ Exception notifications: ${err.message}`);
  }
}

testConnection().then(() => {
  console.log('\n✅ Tests terminés');
  process.exit(0);
}).catch(err => {
  console.error('❌ Erreur:', err);
  process.exit(1);
});
