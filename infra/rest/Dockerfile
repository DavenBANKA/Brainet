# PostgREST avec un petit lanceur qui lit les secrets générés sur le serveur.
FROM postgrest/postgrest:v12.2.3 AS pgrst
FROM alpine:3.20
COPY --from=pgrst /bin/postgrest /usr/local/bin/postgrest
COPY infra/rest/start.sh /usr/local/bin/start-postgrest
RUN chmod +x /usr/local/bin/start-postgrest
USER nobody
ENTRYPOINT ["start-postgrest"]
