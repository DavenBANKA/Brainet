#!/bin/sh
# Sauvegarde chaque nuit (02:30 UTC) de la base et des fichiers ; conservation KEEP_DAYS jours.
export PGPASSWORD="$(cat /run/brainet/postgres_password)"
KEEP_DAYS=${KEEP_DAYS:-14}
echo "Sauvegardes : tous les jours à 02:30 (UTC), conservation $KEEP_DAYS jours"
while true; do
  if [ "$(date +%H%M)" = "0230" ] || [ ! -f /backups/.premiere ]; then
    stamp=$(date +%Y-%m-%d_%H%M)
    if pg_dump -Fc -f /backups/brainet_$stamp.dump; then
      tar -czf /backups/uploads_$stamp.tar.gz -C /uploads . 2>/dev/null || true
      touch /backups/.premiere
      echo "Sauvegarde OK : brainet_$stamp.dump"
    else
      echo "ÉCHEC de la sauvegarde $stamp"
    fi
    find /backups -name 'brainet_*.dump' -mtime +$KEEP_DAYS -delete
    find /backups -name 'uploads_*.tar.gz' -mtime +$KEEP_DAYS -delete
    sleep 61
  fi
  sleep 30
done
