#!/bin/sh
# PostgREST : binaire officiel téléchargé une fois (volume), puis lancé avec les secrets du serveur.
set -e
V=${PGRST_VERSION:-v12.2.3}
D=/opt/postgrest/$V
if [ ! -x "$D/postgrest" ]; then
  mkdir -p "$D" && cd "$D"
  wget -q "https://github.com/PostgREST/postgrest/releases/download/$V/postgrest-$V-linux-static-x64.tar.xz" -O p.tar.xz
  tar -xJf p.tar.xz && rm p.tar.xz
fi
export PATH="$D:$PATH"
exec sh /src/repo/infra/rest/start.sh
