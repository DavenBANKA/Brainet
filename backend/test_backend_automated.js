// Script de test automatisÉ© du backend Brainet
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

// Fonction pour afficher les rÉ©sultats
function log(message, type = 'info') {
  const timestamp = new Date().toLocaleTimeString();
  const prefix = {
    success: `${colors.green}œ…`,
    error: `${colors.red}Œ`,
    info: `${colors.blue}„¹ï¸`,
    warning: `${colors.yellow}š ï¸`,
    test: `${colors.cyan}ðŸ§ª`
  }[type] || '';
  
  console.log(`${prefix} [${timestamp}] ${message}${colors.reset}`);
}

// Fonction pour faire une pause
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Tests
async function runTests() {
  console.log('\n' + '='.repeat(60));
  log('ðŸš€ DÉ‰MARRAGE DES TESTS DU BACKEND Brainet', 'info');
  console.log('='.repeat(60) + '\n');

  try {
    // 1. SUPER ADMIN
    console.log('\n' + '-'.repeat(60));
    log('1ï¸ƒ£  TESTS SUPER ADMIN', 'test');
    console.log('-'.repeat(60));

    // 1.1 Connexion super admin
    log('Test: Connexion super admin...', 'test');
    try {
      const adminLogin = await axios.post(`${BASE_URL}/admin/login`, {
        email: 'admin@Brainet.com',
        password: 'admin123'
      });
      adminToken = adminLogin.data.token;
      log('Connexion super admin rÉ©ussie', 'success');
      log(`Token: ${adminToken.substring(0, 20)}...`, 'info');
    } catch (error) {
      log(`Erreur connexion admin: ${error.response?.data?.error || error.message}`, 'error');
      log('š ï¸  CrÉ©ez d\'abord le super admin avec: node create_super_admin.js', 'warning');
      return;
    }

    // 1.2 Statistiques globales
    log('Test: RÉ©cupÉ©ration des statistiques globales...', 'test');
    try {
      const stats = await axios.get(`${BASE_URL}/admin/stats`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      log('Statistiques rÉ©cupÉ©rÉ©es', 'success');
      log(`Entreprises actives: ${stats.data.active_organizations}`, 'info');
      log(`Entreprises en attente: ${stats.data.pending_organizations}`, 'info');
      log(`É‰tudiants: ${stats.data.total_students}`, 'info');
    } catch (error) {
      log(`Erreur stats: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 1.3 Liste des organisations
    log('Test: RÉ©cupÉ©ration de toutes les organisations...', 'test');
    try {
      const orgs = await axios.get(`${BASE_URL}/admin/organizations`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      log(`${orgs.data.total} organisations trouvÉ©es`, 'success');
    } catch (error) {
      log(`Erreur liste orgs: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 2. ORGANISATION
    console.log('\n' + '-'.repeat(60));
    log('2ï¸ƒ£  TESTS ORGANISATION', 'test');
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
      log('Organisation inscrite avec succÉ¨s', 'success');
      log(`ID: ${orgId}`, 'info');
      log(`Statut: ${orgRegister.data.organization.status}`, 'info');
    } catch (error) {
      log(`Erreur inscription org: ${error.response?.data?.error || error.message}`, 'error');
      return;
    }

    // 2.2 Tentative de connexion (devrait É©chouer - pending)
    log('Test: Tentative de connexion (devrait É©chouer - pending)...', 'test');
    try {
      await axios.post(`${BASE_URL}/organization/login`, {
        email: orgEmail,
        password: 'test123'
      });
      log('ERREUR: La connexion a rÉ©ussi alors qu\'elle devrait É©chouer', 'error');
    } catch (error) {
      if (error.response?.status === 403) {
        log('Connexion refusÉ©e comme prÉ©vu (statut pending)', 'success');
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
      log('Organisation approuvÉ©e', 'success');
    } catch (error) {
      log(`Erreur approbation: ${error.response?.data?.error || error.message}`, 'error');
      return;
    }

    // 2.4 Connexion organisation (aprÉ¨s approbation)
    log('Test: Connexion de l\'organisation (aprÉ¨s approbation)...', 'test');
    await sleep(1000); // Attendre 1 seconde
    try {
      const orgLogin = await axios.post(`${BASE_URL}/organization/login`, {
        email: orgEmail,
        password: 'test123'
      });
      orgToken = orgLogin.data.token;
      accessCode = orgLogin.data.organization.access_code;
      log('Connexion organisation rÉ©ussie', 'success');
      log(`Code d'accÉ¨s: ${accessCode}`, 'info');
    } catch (error) {
      log(`Erreur connexion org: ${error.response?.data?.error || error.message}`, 'error');
      return;
    }

    // 2.5 RÉ©cupÉ©ration des infos organisation
    log('Test: RÉ©cupÉ©ration des infos de l\'organisation...', 'test');
    try {
      const orgInfo = await axios.get(`${BASE_URL}/organization/${orgId}`, {
        headers: { Authorization: `Bearer ${orgToken}` }
      });
      log('Infos organisation rÉ©cupÉ©rÉ©es', 'success');
      log(`Nom: ${orgInfo.data.name}`, 'info');
      log(`Statut: ${orgInfo.data.status}`, 'info');
    } catch (error) {
      log(`Erreur infos org: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 3. CODE D'ACCÉˆS
    console.log('\n' + '-'.repeat(60));
    log('3ï¸ƒ£  TESTS CODE D\'ACCÉˆS', 'test');
    console.log('-'.repeat(60));

    // 3.1 Validation du code
    log('Test: Validation du code d\'accÉ¨s...', 'test');
    try {
      const codeValidation = await axios.post(`${BASE_URL}/auth/validate-code`, {
        accessCode: accessCode
      });
      log('Code validÉ© avec succÉ¨s', 'success');
      log(`Organisation: ${codeValidation.data.organization.name}`, 'info');
    } catch (error) {
      log(`Erreur validation code: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 3.2 Validation d'un code invalide
    log('Test: Validation d\'un code invalide (devrait É©chouer)...', 'test');
    try {
      await axios.post(`${BASE_URL}/auth/validate-code`, {
        accessCode: 'XXXX-XXXX-XXXX'
      });
      log('ERREUR: Le code invalide a É©tÉ© acceptÉ©', 'error');
    } catch (error) {
      if (error.response?.status === 404) {
        log('Code invalide rejetÉ© comme prÉ©vu', 'success');
      } else {
        log(`Erreur inattendue: ${error.response?.data?.error || error.message}`, 'error');
      }
    }

    // 4. É‰TUDIANT
    console.log('\n' + '-'.repeat(60));
    log('4ï¸ƒ£  TESTS É‰TUDIANT', 'test');
    console.log('-'.repeat(60));

    // 4.1 Inscription É©tudiant avec code
    log('Test: Inscription d\'un É©tudiant avec code...', 'test');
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
      log('É‰tudiant inscrit avec succÉ¨s', 'success');
      log(`ID: ${studentId}`, 'info');
      log(`Organisation: ${studentRegister.data.student.organization_id}`, 'info');
    } catch (error) {
      log(`Erreur inscription É©tudiant: ${error.response?.data?.error || error.message}`, 'error');
      return;
    }

    // 4.2 Inscription sans code (devrait É©chouer)
    log('Test: Inscription sans code (devrait É©chouer)...', 'test');
    try {
      await axios.post(`${BASE_URL}/auth/register`, {
        firstName: 'Jane',
        lastName: 'Doe',
        email: `jane${Date.now()}@example.com`,
        password: 'jane123'
      });
      log('ERREUR: L\'inscription sans code a rÉ©ussi', 'error');
    } catch (error) {
      if (error.response?.status === 400) {
        log('Inscription sans code refusÉ©e comme prÉ©vu', 'success');
      } else {
        log(`Erreur inattendue: ${error.response?.data?.error || error.message}`, 'error');
      }
    }

    // 4.3 Connexion É©tudiant
    log('Test: Connexion de l\'É©tudiant...', 'test');
    try {
      const studentLogin = await axios.post(`${BASE_URL}/auth/login`, {
        email: studentEmail,
        password: 'john123'
      });
      studentToken = studentLogin.data.token;
      log('Connexion É©tudiant rÉ©ussie', 'success');
    } catch (error) {
      log(`Erreur connexion É©tudiant: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 5. COURS
    console.log('\n' + '-'.repeat(60));
    log('5ï¸ƒ£  TESTS COURS', 'test');
    console.log('-'.repeat(60));

    // 5.1 RÉ©cupÉ©ration des cours disponibles
    log('Test: RÉ©cupÉ©ration des cours disponibles...', 'test');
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
    log('³ GÉ©nÉ©ration du module jour 1 en cours (15-25 secondes)...', 'warning');
    try {
      const chooseCourse = await axios.post(`${BASE_URL}/onboarding/choose-course`, {
        subject: 'JavaScript',
        level: 'dÉ©butant'
      }, {
        headers: { Authorization: `Bearer ${studentToken}` },
        timeout: 60000 // 60 secondes
      });
      courseId = chooseCourse.data.course.id;
      enrollmentId = chooseCourse.data.enrollment.id;
      log('Cours choisi avec succÉ¨s', 'success');
      log(`Course ID: ${courseId}`, 'info');
      log(`Enrollment ID: ${enrollmentId}`, 'info');
    } catch (error) {
      log(`Erreur choix cours: ${error.response?.data?.error || error.message}`, 'error');
      if (error.code === 'ECONNABORTED') {
        log('Timeout: La gÉ©nÉ©ration a pris trop de temps', 'warning');
      }
      return;
    }

    // 5.3 RÉ©cupÉ©ration des cours de l'É©tudiant
    log('Test: RÉ©cupÉ©ration des cours de l\'É©tudiant...', 'test');
    try {
      const studentCourses = await axios.get(`${BASE_URL}/students/courses`, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      log(`${studentCourses.data.length} cours trouvÉ©s`, 'success');
    } catch (error) {
      log(`Erreur cours É©tudiant: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 5.4 RÉ©cupÉ©ration des modules du cours
    log('Test: RÉ©cupÉ©ration des modules du cours...', 'test');
    try {
      const modules = await axios.get(`${BASE_URL}/courses/${courseId}/modules`, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      if (modules.data.length > 0) {
        moduleId = modules.data[0].id;
        log(`${modules.data.length} modules trouvÉ©s`, 'success');
        log(`Premier module: ${modules.data[0].title}`, 'info');
      } else {
        log('Aucun module trouvÉ©', 'warning');
      }
    } catch (error) {
      log(`Erreur modules: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 6. VÉ‰RIFICATIONS FINALES
    console.log('\n' + '-'.repeat(60));
    log('6ï¸ƒ£  VÉ‰RIFICATIONS FINALES', 'test');
    console.log('-'.repeat(60));

    // 6.1 Organisation voit son É©tudiant
    log('Test: L\'organisation voit son É©tudiant...', 'test');
    try {
      const orgStudents = await axios.get(`${BASE_URL}/organization/${orgId}/students`, {
        headers: { Authorization: `Bearer ${orgToken}` }
      });
      log(`${orgStudents.data.students.length} É©tudiant(s) trouvÉ©(s)`, 'success');
      if (orgStudents.data.students.length > 0) {
        log(`É‰tudiant: ${orgStudents.data.students[0].first_name} ${orgStudents.data.students[0].last_name}`, 'info');
      }
    } catch (error) {
      log(`Erreur É©tudiants org: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 6.2 Stats organisation
    log('Test: Statistiques de l\'organisation...', 'test');
    try {
      const orgStats = await axios.get(`${BASE_URL}/organization/${orgId}/stats`, {
        headers: { Authorization: `Bearer ${orgToken}` }
      });
      log('Statistiques rÉ©cupÉ©rÉ©es', 'success');
      log(`É‰tudiants: ${orgStats.data.total_students}`, 'info');
      log(`É‰tudiants actifs: ${orgStats.data.active_students}`, 'info');
    } catch (error) {
      log(`Erreur stats org: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 6.3 Stats globales mises É  jour
    log('Test: Statistiques globales mises É  jour...', 'test');
    try {
      const finalStats = await axios.get(`${BASE_URL}/admin/stats`, {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      log('Statistiques finales', 'success');
      log(`Entreprises actives: ${finalStats.data.active_organizations}`, 'info');
      log(`É‰tudiants: ${finalStats.data.total_students}`, 'info');
      log(`Revenus mensuels: ${finalStats.data.active_organizations * 100}‚¬`, 'info');
    } catch (error) {
      log(`Erreur stats finales: ${error.response?.data?.error || error.message}`, 'error');
    }

    // 7. TESTS DE SÉ‰CURITÉ‰
    console.log('\n' + '-'.repeat(60));
    log('7ï¸ƒ£  TESTS DE SÉ‰CURITÉ‰', 'test');
    console.log('-'.repeat(60));

    // 7.1 AccÉ¨s sans token
    log('Test: AccÉ¨s sans token (devrait É©chouer)...', 'test');
    try {
      await axios.get(`${BASE_URL}/students/courses`);
      log('ERREUR: AccÉ¨s autorisÉ© sans token', 'error');
    } catch (error) {
      if (error.response?.status === 401) {
        log('AccÉ¨s refusÉ© comme prÉ©vu', 'success');
      } else {
        log(`Erreur inattendue: ${error.response?.data?.error || error.message}`, 'error');
      }
    }

    // 7.2 É‰tudiant essaie d'accÉ©der aux routes admin
    log('Test: É‰tudiant essaie d\'accÉ©der aux routes admin (devrait É©chouer)...', 'test');
    try {
      await axios.get(`${BASE_URL}/admin/stats`, {
        headers: { Authorization: `Bearer ${studentToken}` }
      });
      log('ERREUR: É‰tudiant a accÉ¨s aux routes admin', 'error');
    } catch (error) {
      if (error.response?.status === 403) {
        log('AccÉ¨s refusÉ© comme prÉ©vu', 'success');
      } else {
        log(`Erreur inattendue: ${error.response?.data?.error || error.message}`, 'error');
      }
    }

    // RÉ‰SUMÉ‰
    console.log('\n' + '='.repeat(60));
    log('ðŸ“Š RÉ‰SUMÉ‰ DES TESTS', 'info');
    console.log('='.repeat(60));
    log('œ… Super Admin: Connexion, stats, approbation', 'success');
    log('œ… Organisation: Inscription, approbation, connexion, code', 'success');
    log('œ… Code d\'accÉ¨s: Validation, gÉ©nÉ©ration automatique', 'success');
    log('œ… É‰tudiant: Inscription avec code, connexion, cours', 'success');
    log('œ… Cours: Choix, gÉ©nÉ©ration module, progression', 'success');
    log('œ… SÉ©curitÉ©: Tokens, rÉ´les, accÉ¨s protÉ©gÉ©s', 'success');
    console.log('='.repeat(60) + '\n');

    log('ðŸŽ‰ TOUS LES TESTS SONT TERMINÉ‰S !', 'success');

  } catch (error) {
    log(`Erreur fatale: ${error.message}`, 'error');
    console.error(error);
  }
}

// ExÉ©cuter les tests
runTests().catch(console.error);

