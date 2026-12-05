#!/bin/sh
# Génère, au premier démarrage uniquement, les secrets internes de la stack
# dans le volume partagé /run/brainet (lisible par les seuls conteneurs).
# Ils ne transitent jamais par Git, le Docker Manager ni les journaux.
set -eu
D=/run/brainet
mkdir -p "$D"
umask 077
gen() { [ -s "$D/$1" ] || openssl rand -hex "$2" | tr -d '\n' > "$D/$1"; }
gen postgres_password 24
gen authenticator_password 24
gen pgrst_jwt_secret 32
gen jwt_secret 48
gen turn_secret 32
# Clé de signature NTN (Ed25519, PKCS#8) : signe les publications pour qu'un téléphone puisse
# vérifier hors ligne un post reçu d'un autre téléphone. Créée une seule fois, jamais régénérée.
[ -s "$D/ntn_ed25519.pem" ] || openssl genpkey -algorithm ed25519 -out "$D/ntn_ed25519.pem"
if [ ! -s "$D/service_role_key" ]; then
  b64url() { openssl base64 -A | tr '+/' '-_' | tr -d '='; }
  header=$(printf '{"alg":"HS256","typ":"JWT"}' | b64url)
  payload=$(printf '{"role":"service_role","iss":"brainet","iat":%s}' "$(date +%s)" | b64url)
  sig=$(printf '%s.%s' "$header" "$payload" | openssl dgst -sha256 -hmac "$(cat $D/pgrst_jwt_secret)" -binary | b64url)
  printf '%s.%s.%s' "$header" "$payload" "$sig" > "$D/service_role_key"
fi
chmod 755 "$D"
chmod 444 "$D"/*
echo "Secrets prêts."
