FROM alpine:3.20
RUN apk add --no-cache openssl
COPY infra/secrets/init.sh /usr/local/bin/brainet-secrets
RUN chmod +x /usr/local/bin/brainet-secrets
ENTRYPOINT ["brainet-secrets"]
