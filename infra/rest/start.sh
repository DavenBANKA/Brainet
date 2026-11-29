#!/bin/sh
set -eu
S=/run/brainet
export PGRST_DB_URI="postgres://authenticator:$(cat $S/authenticator_password)@db:5432/brainet"
export PGRST_JWT_SECRET="$(cat $S/pgrst_jwt_secret)"
exec postgrest
