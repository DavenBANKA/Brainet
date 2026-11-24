#!/bin/sh
# Sauvegarde chaque nuit (02:30 UTC) de la base et des fichiers locaux.
#  - Copie locale dans /backups, conservée KEEP_DAYS jours.
#  - Copie HORS DU SERVEUR dans un bucket Cloudflare R2 dédié si
#    BACKUP_R2_BUCKET + BACKUP_R2_ACCESS_KEY_ID + BACKUP_R2_SECRET_ACCESS_KEY
#    (+ CLOUDFLARE_R2_ENDPOINT) sont renseignés. Le bucket garde ses propres
#    règles de rétention (verrou anti-suppression conseillé).
#  - Chiffrement AES-256 côté serveur avant envoi si BACKUP_ENCRYPTION_PASSPHRASE
#    est renseignée (garder une copie de cette phrase HORS du serveur : sans
#    elle, les sauvegardes chiffrées sont illisibles).
#  - Après chaque sauvegarde réussie, BACKUP_HEARTBEAT_URL (facultatif) est
#    appelée : un service de surveillance alerte si l'appel n'arrive plus.
export PGPASSWORD="$(cat /run/brainet/postgres_password)"
KEEP_DAYS=${KEEP_DAYS:-14}

offsite_ready() {
  [ -n "$BACKUP_R2_BUCKET" ] && [ -n "$BACKUP_R2_ACCESS_KEY_ID" ] && [ -n "$BACKUP_R2_SECRET_ACCESS_KEY" ] && [ -n "$CLOUDFLARE_R2_ENDPOINT" ]
}

if offsite_ready; then
  apk add -q --no-cache rclone openssl curl >/dev/null 2>&1 || echo "Impossible d'installer rclone : copie hors serveur désactivée"
  export RCLONE_CONFIG_OFFSITE_TYPE=s3 RCLONE_CONFIG_OFFSITE_PROVIDER=Cloudflare \
    RCLONE_CONFIG_OFFSITE_ACCESS_KEY_ID="$BACKUP_R2_ACCESS_KEY_ID" \
    RCLONE_CONFIG_OFFSITE_SECRET_ACCESS_KEY="$BACKUP_R2_SECRET_ACCESS_KEY" \
    RCLONE_CONFIG_OFFSITE_ENDPOINT="$CLOUDFLARE_R2_ENDPOINT" RCLONE_CONFIG_OFFSITE_NO_CHECK_BUCKET=true
  echo "Sauvegardes : 02:30 UTC, locales $KEEP_DAYS jours + copie hors serveur (R2 « $BACKUP_R2_BUCKET »)$( [ -n "$BACKUP_ENCRYPTION_PASSPHRASE" ] && echo ', chiffrées')"
else
  apk add -q --no-cache curl >/dev/null 2>&1 || true
  echo "Sauvegardes : 02:30 UTC, locales $KEEP_DAYS jours (copie hors serveur NON configurée)"
fi

push_offsite() { # $1 = fichier local
  offsite_ready && command -v rclone >/dev/null 2>&1 || return 0
  f="$1"; name=$(basename "$f")
  if [ -n "$BACKUP_ENCRYPTION_PASSPHRASE" ]; then
    openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -in "$f" -out "$f.enc" -pass env:BACKUP_ENCRYPTION_PASSPHRASE || return 1
    f="$f.enc"; name="$name.enc"
  fi
  rclone copyto --s3-no-check-bucket "$f" "offsite:$BACKUP_R2_BUCKET/$(date +%Y/%m)/$name" --retries 5 --low-level-retries 10 -q
  rc=$?
  [ "$f" != "$1" ] && rm -f "$f"
  return $rc
}

while true; do
  if [ "$(date +%H%M)" = "0230" ] || [ ! -f /backups/.premiere ] || [ -f /backups/.maintenant ]; then
    rm -f /backups/.maintenant
    stamp=$(date +%Y-%m-%d_%H%M)
    ok=1
    if pg_dump -Fc -f /backups/brainet_$stamp.dump; then
      tar -czf /backups/uploads_$stamp.tar.gz -C /uploads . 2>/dev/null || true
      touch /backups/.premiere
      echo "Sauvegarde locale OK : brainet_$stamp.dump"
      if offsite_ready; then
        if push_offsite /backups/brainet_$stamp.dump && push_offsite /backups/uploads_$stamp.tar.gz; then
          echo "Copie hors serveur OK : $stamp"
        else
          ok=0; echo "ÉCHEC de la copie hors serveur $stamp"
        fi
      fi
    else
      ok=0; echo "ÉCHEC de la sauvegarde $stamp"
    fi
    if [ "$ok" = 1 ] && [ -n "$BACKUP_HEARTBEAT_URL" ]; then
      curl -fsS -m 15 --retry 3 "$BACKUP_HEARTBEAT_URL" >/dev/null 2>&1 || echo "Signal de surveillance non envoyé"
    fi
    find /backups -name 'brainet_*.dump' -mtime +$KEEP_DAYS -delete
    find /backups -name 'uploads_*.tar.gz' -mtime +$KEEP_DAYS -delete
    sleep 61
  fi
  sleep 30
done
