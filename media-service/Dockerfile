# --- build ---
FROM rust:1-slim AS build
WORKDIR /src
# Cache des dépendances : compiler d'abord un projet vide avec seul Cargo.toml.
COPY Cargo.toml ./
RUN mkdir src && echo 'fn main() {}' > src/main.rs && cargo build --release || true
# Puis le vrai code.
COPY src ./src
RUN touch src/main.rs && cargo build --release

# --- run ---
# debian-slim (et non distroless) car les endpoints ont des dépendances runtime :
#   ffmpeg (video), ghostscript (pdf), polices (rendu texte des OG images via resvg).
FROM debian:stable-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
      ffmpeg ghostscript fonts-dejavu-core ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /src/target/release/media-service /usr/local/bin/media-service
# Logo de watermark embarqué (utilisé si WATERMARK_LOGO_PATH pointe dessus).
COPY assets/logo_new.png /assets/logo_new.png
ENV WATERMARK_LOGO_PATH=/assets/logo_new.png
EXPOSE 8090
ENTRYPOINT ["/usr/local/bin/media-service"]
