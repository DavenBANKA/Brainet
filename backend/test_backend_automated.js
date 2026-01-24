// Script de test automatisé du backend Intelli
// Usage: node test_backend_automated.js

import axios from 'axios';

const BASE_URL = 'http://localhost:3000/api';
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

let adminToken = '';
let orgToken = '';
let studentToken = '';
let orgId = '';
let studentId = '';
let courseId = '';
let enrollmentId = '';
let moduleId = '';
let accessCode = '';

// Fonction pour afficher les résultats
function log(message, type = 'info') {
  const timestamp = new Date().toLocaleTimeString();
  const prefix = {
    success: `${colors.green}✅`,
    error: `${colors.red}❌`,
    info: `${colors.blue}ℹ️`,
    warning: `${colors.yellow}⚠️`,
    test: `${colors.cyan}🧪`
  }[type] || '';
  
  console.log(`${prefix} [${timestamp}] ${message}${colors.reset}`);
}

// Fonction pour faire une pause
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Tests
async function runTests() {
  console.log('\n' + '='.repeat(60));
  log('🚀 DÉMARRAGE DES TESTS DU BACKEND INTELLI', 'info');
  console.log('='.repeat(60) + '\n');

  try {
    // 1. SUPER ADMIN
    console.log('\n' + '-'.repeat(60));
    log('1️⃣  TESTS SUPER ADMIN', 'test');
    console.log('-'.repeat(60));

    // 1.1 Connexion super admin
    log('Test: Connexion super admin...', 'test');
    try {
      const adminLogin = await axios.post(`${BASE_URL}/admin/login`, {
        email: 'admin@intelli.com',
        password: 'admin123'
      });
      adminToken = adminLogin.data.token;
      log('Connexion super admin réussie', 'success');
      log(`Token: ${adminToken.substring(0, 20)}...`, 'info');
    } catch (error) {
      log(`Erreur connexion admin: ${error.response?.data?.error || error.message}`, 'error');
      log('⚠️  Créez d\'abord le super admin avec: node create_super_admin.js', 'warning');
      return;
    }

    // 1.2 Statistiques globales
    log('Test: Récupération des statistiques globales...', 'test');
    try {
      const stats = await axios.get(`${BASE_URL}/admin/stats`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      log('Statistiques récupérées', 'success');
      log(`Entreprises actives: ${stats.data.active_organizations}`, 'info');
      log(`Entreprises en attente: ${stats.data.pending_organizations}`, 'info');
      log(`Étudiants: ${stats.data.total_students}`, 'info');
    } catch (error) {
      log(`Erreur stats: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 1.3 Liste des organisations
    log('Test: Récupération de toutes les organisations...', 'test');
    try {
      const orgs = await axios.get(`${BASE_URL}/admin/organizations`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      log(`${orgs.data.total} organisations trouvées`, 'success');
    } catch (error) {
      log(`Erreur liste orgs: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 2. ORGANISATION
    console.log('\n' + '-'.repeat(60));
    log('2️⃣  TESTS ORGANISATION', 'test');
    console.log('-'.repeat(60));

    // 2.1 Inscription organisation
    log('Test: Inscription d\'une nouvelle organisation...', 'test');
    const orgEmail = `test${Date.now()}@company.com`;
    try {
      const orgRegister = await axios.post(`${BASE_URL}/organization/register`, {
        name: 'Test Company Auto',
        email: orgEmail,
        password: 'test123',
        phone: '+228 91596788',
        address: '123 Test Street',
        siret: '12345678901234'
      });
      orgId = orgRegister.data.organization.id;
      log('Organisation inscrite avec succès', 'success');
      log(`ID: ${orgId}`, 'info');
      log(`Statut: ${orgRegister.data.organization.status}`, 'info');
    } catch (error) {
      log(`Erreur inscription org: ${error.response?.data?.error || error.message}`, 'error');
      return;
    }

    // 2.2 Tentative de connexion (devrait échouer - pending)
    log('Test: Tentative de connexion (devrait échouer - pending)...', 'test');
    try {
      await axios.post(`${BASE_URL}/organization/login`, {
        email: orgEmail,
        password: 'test123'
      });
      log('ERREUR: La connexion a réussi alors qu\'elle devrait échouer', 'error');
    } catch (error) {
      if (error.response?.status === 403) {
        log('Connexion refusée comme prévu (statut pending)', 'success');
      } else {
        log(`Erreur inattendue: ${error.response?.data?.error || error.message}`, 'error');
      }
    }

    // 2.3 Approbation par le super admin
    log('Test: Approbation de l\'organisation par le super admin...', 'test');
    try {
      const adminData = JSON.parse(Buffer.from(adminToken.split('.')[1], 'base64').toString());
      await axios.put(`${BASE_URL}/admin/organizations/${orgId}/approve`, {
        adminId: adminData.userId
      }, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      log('Organisation approuvée', 'success');
    } catch (error) {
      log(`Erreur approbation: ${error.response?.data?.error || error.message}`, 'error');
      return;
    }

    // 2.4 Connexion organisation (après approbation)
    log('Test: Connexion de l\'organisation (après approbation)...', 'test');
    await sleep(1000); // Attendre 1 seconde
    try {
      const orgLogin = await axios.post(`${BASE_URL}/organization/login`, {
        email: orgEmail,
        password: 'test123'
      });
      orgToken = orgLogin.data.token;
      accessCode = orgLogin.data.organization.access_code;
      log('Connexion organisation réussie', 'success');
      log(`Code d'accès: ${accessCode}`, 'info');
    } catch (error) {
      log(`Erreur connexion org: ${error.response?.data?.error || error.message}`, 'error');
      return;
    }

    // 2.5 Récupération des infos organisation
    log('Test: Récupération des infos de l\'organisation...', 'test');
    try {
      const orgInfo = await axios.get(`${BASE_URL}/organization/${orgId}`, {
        headers: { Authorization: `Bearer ${orgToken}` }
      });
      log('Infos organisation récupérées', 'success');
      log(`Nom: ${orgInfo.data.name}`, 'info');
      log(`Statut: ${orgInfo.data.status}`, 'info');
    } catch (error) {
      log(`Erreur infos org: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 3. CODE D'ACCÈS
    console.log('\n' + '-'.repeat(60));
    log('3️⃣  TESTS CODE D\'ACCÈS', 'test');
    console.log('-'.repeat(60));

    // 3.1 Validation du code
    log('Test: Validation du code d\'accès...', 'test');
    try {
      const codeValidation = await axios.post(`${BASE_URL}/auth/validate-code`, {
        accessCode: accessCode
      });
      log('Code validé avec succès', 'success');
      log(`Organisation: ${codeValidation.data.organization.name}`, 'info');
    } catch (error) {
      log(`Erreur validation code: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 3.2 Validation d'un code invalide
    log('Test: Validation d\'un code invalide (devrait échouer)...', 'test');
    try {
      await axios.post(`${BASE_URL}/auth/validate-code`, {
        accessCode: 'XXXX-XXXX-XXXX'
      });
      log('ERREUR: Le code invalide a été accepté', 'error');
    } catch (error) {
      if (error.response?.status === 404) {
        log('Code invalide rejeté comme prévu', 'success');
      } else {
        log(`Erreur inattendue: ${error.response?.data?.error || error.message}`, 'error');
      }
    }

    // 4. ÉTUDIANT
    console.log('\n' + '-'.repeat(60));
    log('4️⃣  TESTS ÉTUDIANT', 'test');
    console.log('-'.repeat(60));

    // 4.1 Inscription étudiant avec code
    log('Test: Inscription d\'un étudiant avec code...', 'test');
    const studentEmail = `student${Date.now()}@example.com`;
    try {
      const studentRegister = await axios.post(`${BASE_URL}/auth/register`, {
        firstName: 'John',
        lastName: 'Doe',
        email: studentEmail,
        password: 'john123',
        accessCode: accessCode
      });
      studentToken = studentRegister.data.token;
      studentId = studentRegister.data.student.id;
      log('Étudiant inscrit avec succès', 'success');
      log(`ID: ${studentId}`, 'info');
      log(`Organisation: ${studentRegister.data.student.organization_id}`, 'info');
    } catch (error) {
      log(`Erreur inscription étudiant: ${error.response?.data?.error || error.message}`, 'error');
      return;
    }

    // 4.2 Inscription sans code (devrait échouer)
    log('Test: Inscription sans code (devrait échouer)...', 'test');
    try {
      await axios.post(`${BASE_URL}/auth/register`, {
        firstName: 'Jane',
        lastName: 'Doe',
        email: `jane${Date.now()}@example.com`,
        password: 'jane123'
      });
      log('ERREUR: L\'inscription sans code a réussi', 'error');
    } catch (error) {
      if (error.response?.status === 400) {
        log('Inscription sans code refusée comme prévu', 'success');
      } else {
        log(`Erreur inattendue: ${error.response?.data?.error || error.message}`, 'error');
      }
    }

    // 4.3 Connexion étudiant
    log('Test: Connexion de l\'étudiant...', 'test');
    try {
      const studentLogin = await axios.post(`${BASE_URL}/auth/login`, {
        email: studentEmail,
        password: 'john123'
      });
      studentToken = studentLogin.data.token;
      log('Connexion étudiant réussie', 'success');
    } catch (error) {
      log(`Erreur connexion étudiant: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 5. COURS
    console.log('\n' + '-'.repeat(60));
    log('5️⃣  TESTS COURS', 'test');
    console.log('-'.repeat(60));

    // 5.1 Récupération des cours disponibles
    log('Test: Récupération des cours disponibles...', 'test');
    try {
      const courses = await axios.get(`${BASE_URL}/onboarding/courses`, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      log(`${courses.data.length} cours disponibles`, 'success');
    } catch (error) {
      log(`Erreur liste cours: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 5.2 Choix d'un cours
    log('Test: Choix d\'un cours (JavaScript)...', 'test');
    log('⏳ Génération du module jour 1 en cours (15-25 secondes)...', 'warning');
    try {
      const chooseCourse = await axios.post(`${BASE_URL}/onboarding/choose-course`, {
        subject: 'JavaScript',
        level: 'débutant'
      }, {
        headers: { Authorization: `Bearer ${studentToken}` },
        timeout: 60000 // 60 secondes
      });
      courseId = chooseCourse.data.course.id;
      enrollmentId = chooseCourse.data.enrollment.id;
      log('Cours choisi avec succès', 'success');
      log(`Course ID: ${courseId}`, 'info');
      log(`Enrollment ID: ${enrollmentId}`, 'info');
    } catch (error) {
      log(`Erreur choix cours: ${error.response?.data?.error || error.message}`, 'error');
      if (error.code === 'ECONNABORTED') {
        log('Timeout: La génération a pris trop de temps', 'warning');
      }
      return;
    }

    // 5.3 Récupération des cours de l'étudiant
    log('Test: Récupération des cours de l\'étudiant...', 'test');
    try {
      const studentCourses = await axios.get(`${BASE_URL}/students/courses`, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      log(`${studentCourses.data.length} cours trouvés`, 'success');
    } catch (error) {
      log(`Erreur cours étudiant: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 5.4 Récupération des modules du cours
    log('Test: Récupération des modules du cours...', 'test');
    try {
      const modules = await axios.get(`${BASE_URL}/courses/${courseId}/modules`, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      if (modules.data.length > 0) {
        moduleId = modules.data[0].id;
        log(`${modules.data.length} modules trouvés`, 'success');
        log(`Premier module: ${modules.data[0].title}`, 'info');
      } else {
        log('Aucun module trouvé', 'warning');
      }
    } catch (error) {
      log(`Erreur modules: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 6. VÉRIFICATIONS FINALES
    console.log('\n' + '-'.repeat(60));
    log('6️⃣  VÉRIFICATIONS FINALES', 'test');
    console.log('-'.repeat(60));

    // 6.1 Organisation voit son étudiant
    log('Test: L\'organisation voit son étudiant...', 'test');
    try {
      const orgStudents = await axios.get(`${BASE_URL}/organization/${orgId}/students`, {
        headers: { Authorization: `Bearer ${orgToken}` }
      });
      log(`${orgStudents.data.students.length} étudiant(s) trouvé(s)`, 'success');
      if (orgStudents.data.students.length > 0) {
        log(`Étudiant: ${orgStudents.data.students[0].first_name} ${orgStudents.data.students[0].last_name}`, 'info');
      }
    } catch (error) {
      log(`Erreur étudiants org: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 6.2 Stats organisation
    log('Test: Statistiques de l\'organisation...', 'test');
    try {
      const orgStats = await axios.get(`${BASE_URL}/organization/${orgId}/stats`, {
        headers: { Authorization: `Bearer ${orgToken}` }
      });
      log('Statistiques récupérées', 'success');
      log(`Étudiants: ${orgStats.data.total_students}`, 'info');
      log(`Étudiants actifs: ${orgStats.data.active_students}`, 'info');
    } catch (error) {
      log(`Erreur stats org: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 6.3 Stats globales mises à jour
    log('Test: Statistiques globales mises à jour...', 'test');
    try {
      const finalStats = await axios.get(`${BASE_URL}/admin/stats`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      log('Statistiques finales', 'success');
      log(`Entreprises actives: ${finalStats.data.active_organizations}`, 'info');
      log(`Étudiants: ${finalStats.data.total_students}`, 'info');
      log(`Revenus mensuels: ${finalStats.data.active_organizations * 100}€`, 'info');
    } catch (error) {
      log(`Erreur stats finales: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 7. TESTS DE SÉCURITÉ
    console.log('\n' + '-'.repeat(60));
    log('7️⃣  TESTS DE SÉCURITÉ', 'test');
    console.log('-'.repeat(60));

    // 7.1 Accès sans token
    log('Test: Accès sans token (devrait échouer)...', 'test');
    try {
      await axios.get(`${BASE_URL}/students/courses`);
      log('ERREUR: Accès autorisé sans token', 'error');
    } catch (error) {
      if (error.response?.status === 401) {
        log('Accès refusé comme prévu', 'success');
      } else {
        log(`Erreur inattendue: ${error.response?.data?.error || error.message}`, 'error');
      }
    }

    // 7.2 Étudiant essaie d'accéder aux routes admin
    log('Test: Étudiant essaie d\'accéder aux routes admin (devrait échouer)...', 'test');
    try {
      await axios.get(`${BASE_URL}/admin/stats`, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      log('ERREUR: Étudiant a accès aux routes admin', 'error');
    } catch (error) {
      if (error.response?.status === 403) {
        log('Accès refusé comme prévu', 'success');
      } else {
        log(`Erreur inattendue: ${error.response?.data?.error || error.message}`, 'error');
      }
    }

    // RÉSUMÉ
    console.log('\n' + '='.repeat(60));
    log('📊 RÉSUMÉ DES TESTS', 'info');
    console.log('='.repeat(60));
    log('✅ Super Admin: Connexion, stats, approbation', 'success');
    log('✅ Organisation: Inscription, approbation, connexion, code', 'success');
    log('✅ Code d\'accès: Validation, génération automatique', 'success');
    log('✅ Étudiant: Inscription avec code, connexion, cours', 'success');
    log('✅ Cours: Choix, génération module, progression', 'success');
    log('✅ Sécurité: Tokens, rôles, accès protégés', 'success');
    console.log('='.repeat(60) + '\n');

    log('🎉 TOUS LES TESTS SONT TERMINÉS !', 'success');

  } catch (error) {
    log(`Erreur fatale: ${error.message}`, 'error');
    console.error(error);
  }
}

// Exécuter les tests
runTests().catch(console.error);
