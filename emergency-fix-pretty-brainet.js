
// 🚨 SCRIPT D'URGENCE - Correction "Pretty Brainet"
// À exécuter dans la console du navigateur (F12)

console.log('🔧 Correction d\'urgence "Pretty Brainet"...');

// 1. Vider tous les caches
localStorage.clear();
sessionStorage.clear();
console.log('✅ Cache vidé');

// 2. Supprimer les cookies d'auth (si applicable)
document.cookie.split(";").forEach(function(c) { 
    document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
});
console.log('✅ Cookies supprimés');

// 3. Forcer le rechargement
console.log('🔄 Rechargement de la page...');
setTimeout(() => {
    location.reload(true);
}, 1000);
