/**
 * Configuration PM2 pour la production
 * 
 * PM2 est un gestionnaire de processus pour Node.js qui permet de :
 * - Garder les applications en vie (redémarrage automatique)
 * - Gérer les logs
 * - Monitorer les performances
 * - Démarrer automatiquement au boot du serveur
 * 
 * Installation:
 * npm install -g pm2
 * 
 * Commandes:
 * pm2 start ecosystem.config.cjs --env production
 * pm2 status
 * pm2 logs
 * pm2 restart all
 * pm2 stop all
 * pm2 startup (pour démarrage automatique au boot)
 * pm2 save (sauvegarder la configuration)
 */

module.exports = {
  apps: [
    {
      // Serveur API principal
      name: 'intelli-api',
      script: './src/server.js',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      env: {
        NODE_ENV: 'development',
        PORT: 3000
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      error_file: './logs/api-error.log',
      out_file: './logs/api-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      max_memory_restart: '500M'
    },
    {
      // Worker en arrière-plan (génération de contenu)
      name: 'intelli-worker',
      script: './workers/backgroundWorker.js',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      env: {
        NODE_ENV: 'development'
      },
      env_production: {
        NODE_ENV: 'production'
      },
      error_file: './logs/worker-error.log',
      out_file: './logs/worker-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      max_memory_restart: '500M',
      cron_restart: '0 0 * * *' // Redémarrage quotidien à minuit
    }
  ]
};
