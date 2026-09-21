/**
 * Configuration PM2 pour la production
 * 
 * PM2 est un gestionnaire de processus pour Node.js qui permet de :
 * - Garder les applications en vie (redÉ©marrage automatique)
 * - GÉ©rer les logs
 * - Monitorer les performances
 * - DÉ©marrer automatiquement au boot du serveur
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
 * pm2 startup (pour dÉ©marrage automatique au boot)
 * pm2 save (sauvegarder la configuration)
 */

module.exports = {
  apps: [
    {
      // Serveur API principal
      name: 'Brainet-api',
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
      // Worker en arriÉ¨re-plan (gÉ©nÉ©ration de contenu)
      name: 'Brainet-worker',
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
      cron_restart: '0 0 * * *' // RedÉ©marrage quotidien É  minuit
    }
  ]
};

