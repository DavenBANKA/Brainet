//! media-service (Rust / Axum) — Phase 2.
//!
//! Pipeline média extrait du core-api :
//!   POST /media/image?type=…&format=webp|jpeg  compression image (WebP par défaut,
//!                             orientation appliquée, métadonnées EXIF/GPS supprimées ; GIF → WebP animé)
//!   POST /media/office        allègement docx/xlsx/pptx/odt (images internes réduites)
//!   POST /media/svg           rasterisation SVG → PNG (resvg, remplace sharp pour les OG)
//!   POST /media/blurhash      BlurHash 4×3 d'une image (texte)
//!   POST /media/phash         empreinte perceptuelle dHash 64 bits (texte hexadécimal)
//!   POST /media/video         watermark + transcodage H.264/AAC 720p (ffmpeg)
//!   POST /media/pdf           compression PDF /ebook (ghostscript)
//!   GET  /healthz

mod audio_pipeline;
mod config;
mod image_pipeline;
mod office_pipeline;
mod pdf_pipeline;
mod svg_pipeline;
mod util;
mod video_pipeline;

use axum::{
    body::{Body, Bytes},
    extract::{DefaultBodyLimit, Query, State},
    http::{header, StatusCode},
    response::{IntoResponse, Response},
    routing::{get, post},
    Json, Router,
};
use serde::Deserialize;
use std::net::SocketAddr;
use std::sync::Arc;

type SharedCfg = Arc<config::Config>;

#[tokio::main]
async fn main() {
    let cfg = Arc::new(config::Config::load());
    let (port, max_body) = (cfg.port, cfg.max_body_bytes);

    let app = Router::new()
        .route("/healthz", get(health))
        .route("/media/image", post(compress_image))
        .route("/media/blurhash", post(blurhash))
        .route("/media/phash", post(phash))
        .route("/media/svg", post(svg_to_png))
        .route("/media/video", post(process_video))
        .route("/media/video/thumbnail", post(video_thumbnail))
        .route("/media/audio", post(process_audio))
        .route("/media/probe", post(probe_video))
        .route("/media/pdf", post(process_pdf))
        .route("/media/office", post(process_office))
        .layer(DefaultBodyLimit::max(max_body))
        .with_state(cfg);

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("bind du port échoué");
    println!("media-service à l'écoute sur http://{addr}");
    axum::serve(listener, app).await.expect("serveur arrêté");
}

async fn health() -> impl IntoResponse {
    Json(serde_json::json!({ "status": "OK", "service": "media" }))
}

fn ok_bytes(content_type: &'static str, original: usize, out: Vec<u8>) -> Response {
    let compressed = out.len();
    Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, content_type)
        .header("x-original-size", original.to_string())
        .header("x-compressed-size", compressed.to_string())
        .body(Body::from(out))
        .unwrap()
}

#[derive(Deserialize)]
struct ImageParams {
    #[serde(default)]
    r#type: Option<String>,
    #[serde(default)]
    format: Option<String>,
}

async fn compress_image(State(cfg): State<SharedCfg>, Query(params): Query<ImageParams>, body: Bytes) -> Response {
    if body.is_empty() {
        return (StatusCode::BAD_REQUEST, "corps de requête vide").into_response();
    }
    let original = body.len();
    let kind = params.r#type.unwrap_or_else(|| "post".to_string());
    let format = image_pipeline::Format::parse(params.format.as_deref());
    // GIF : conversion en WebP animé par ffmpeg (préserve l'animation).
    if body.starts_with(b"GIF8") && format == image_pipeline::Format::Webp {
        let res = tokio::task::spawn_blocking(move || video_pipeline::gif_to_webp(&cfg, &body)).await;
        return match res {
            Ok(Ok(out)) => with_ext(ok_bytes("image/webp", original, out), "webp"),
            Ok(Err(e)) => (StatusCode::UNPROCESSABLE_ENTITY, format!("échec conversion GIF: {e}")).into_response(),
            Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "tâche interrompue").into_response(),
        };
    }
    let res = tokio::task::spawn_blocking(move || image_pipeline::compress_image(&body, &kind, format)).await;
    match res {
        Ok(Ok(out)) => with_ext(ok_bytes(format.content_type(), original, out), format.extension()),
        Ok(Err(e)) => (StatusCode::UNPROCESSABLE_ENTITY, format!("échec compression: {e}")).into_response(),
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "tâche interrompue").into_response(),
    }
}

async fn blurhash(body: Bytes) -> Response {
    if body.is_empty() {
        return (StatusCode::BAD_REQUEST, "corps de requête vide").into_response();
    }
    match tokio::task::spawn_blocking(move || image_pipeline::blurhash_of(&body)).await {
        Ok(Ok(h)) => ([(header::CONTENT_TYPE, "text/plain; charset=utf-8")], h).into_response(),
        Ok(Err(e)) => (StatusCode::UNPROCESSABLE_ENTITY, e).into_response(),
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "tâche interrompue").into_response(),
    }
}

async fn phash(body: Bytes) -> Response {
    if body.is_empty() {
        return (StatusCode::BAD_REQUEST, "corps de requête vide").into_response();
    }
    match tokio::task::spawn_blocking(move || image_pipeline::phash_of(&body)).await {
        Ok(Ok(h)) => ([(header::CONTENT_TYPE, "text/plain; charset=utf-8")], h).into_response(),
        Ok(Err(e)) => (StatusCode::UNPROCESSABLE_ENTITY, e).into_response(),
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "tâche interrompue").into_response(),
    }
}

/// Indique au client l'extension du fichier produit (x-output-extension).
fn with_ext(mut res: Response, ext: &'static str) -> Response {
    res.headers_mut().insert("x-output-extension", header::HeaderValue::from_static(ext));
    res
}

async fn process_office(body: Bytes) -> Response {
    if body.is_empty() {
        return (StatusCode::BAD_REQUEST, "corps de requête vide").into_response();
    }
    let original = body.len();
    let input = body.clone();
    let res = tokio::task::spawn_blocking(move || office_pipeline::process_office(&input)).await;
    match res {
        Ok(Ok(out)) => ok_bytes("application/octet-stream", original, out),
        // Archive illisible : on renvoie l'original plutôt que d'échouer.
        Ok(Err(_)) => ok_bytes("application/octet-stream", original, body.to_vec()),
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "tâche interrompue").into_response(),
    }
}

async fn svg_to_png(body: Bytes) -> Response {
    if body.is_empty() {
        return (StatusCode::BAD_REQUEST, "corps de requête vide").into_response();
    }
    let original = body.len();
    let res = tokio::task::spawn_blocking(move || svg_pipeline::svg_to_png(&body)).await;
    match res {
        Ok(Ok(out)) => ok_bytes("image/png", original, out),
        Ok(Err(e)) => (StatusCode::UNPROCESSABLE_ENTITY, format!("échec SVG: {e}")).into_response(),
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "tâche interrompue").into_response(),
    }
}

#[derive(Deserialize)]
struct VideoParams {
    /// Hauteur du rendu (360, 480 ; défaut 720) pour les versions légères.
    #[serde(default)]
    height: Option<u32>,
    /// Applique le watermark (si un logo est configuré). Défaut : true.
    #[serde(default)]
    watermark: Option<bool>,
    /// Son coupé (« Son activé » décoché à la publication).
    #[serde(default)]
    mute: Option<bool>,
    /// Passage gardé, en secondes (découpage début / fin).
    #[serde(default)]
    start: Option<f64>,
    #[serde(default)]
    end: Option<f64>,
}

async fn process_video(
    State(cfg): State<SharedCfg>,
    Query(params): Query<VideoParams>,
    body: Bytes,
) -> Response {
    if body.is_empty() {
        return (StatusCode::BAD_REQUEST, "corps de requête vide").into_response();
    }
    let original = body.len();
    let watermark = params.watermark.unwrap_or(true);
    let retouche = video_pipeline::Retouche {
        muet: params.mute.unwrap_or(false),
        debut: params.start,
        fin: params.end,
        hauteur: params.height,
    };
    let res =
        tokio::task::spawn_blocking(move || video_pipeline::process_video(&cfg, &body, watermark, retouche)).await;
    match res {
        Ok(Ok(out)) => ok_bytes("video/mp4", original, out),
        Ok(Err(e)) => (StatusCode::UNPROCESSABLE_ENTITY, format!("échec vidéo: {e}")).into_response(),
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "tâche interrompue").into_response(),
    }
}

async fn video_thumbnail(State(cfg): State<SharedCfg>, body: Bytes) -> Response {
    if body.is_empty() {
        return (StatusCode::BAD_REQUEST, "corps de requête vide").into_response();
    }
    let original = body.len();
    let res = tokio::task::spawn_blocking(move || video_pipeline::thumbnail(&cfg, &body)).await;
    match res {
        Ok(Ok(out)) => ok_bytes("image/jpeg", original, out),
        Ok(Err(e)) => (StatusCode::UNPROCESSABLE_ENTITY, format!("échec miniature: {e}")).into_response(),
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "tâche interrompue").into_response(),
    }
}

async fn process_audio(State(cfg): State<SharedCfg>, body: Bytes) -> Response {
    if body.is_empty() {
        return (StatusCode::BAD_REQUEST, "corps de requête vide").into_response();
    }
    let original = body.len();
    let res = tokio::task::spawn_blocking(move || audio_pipeline::process_audio(&cfg, &body)).await;
    match res {
        Ok(Ok(out)) => ok_bytes("audio/mpeg", original, out),
        Ok(Err(e)) => (StatusCode::UNPROCESSABLE_ENTITY, format!("échec audio: {e}")).into_response(),
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "tâche interrompue").into_response(),
    }
}

async fn probe_video(State(cfg): State<SharedCfg>, body: Bytes) -> Response {
    if body.is_empty() {
        return (StatusCode::BAD_REQUEST, "corps de requête vide").into_response();
    }
    let res = tokio::task::spawn_blocking(move || video_pipeline::probe_duration(&cfg, &body)).await;
    match res {
        Ok(Ok(seconds)) => Json(serde_json::json!({ "durationSeconds": seconds })).into_response(),
        Ok(Err(e)) => (StatusCode::UNPROCESSABLE_ENTITY, format!("échec probe: {e}")).into_response(),
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "tâche interrompue").into_response(),
    }
}

async fn process_pdf(State(cfg): State<SharedCfg>, body: Bytes) -> Response {
    if body.is_empty() {
        return (StatusCode::BAD_REQUEST, "corps de requête vide").into_response();
    }
    let original = body.len();
    let res = tokio::task::spawn_blocking(move || pdf_pipeline::process_pdf(&cfg, &body)).await;
    match res {
        Ok(Ok(out)) => ok_bytes("application/pdf", original, out),
        Ok(Err(e)) => (StatusCode::UNPROCESSABLE_ENTITY, format!("échec PDF: {e}")).into_response(),
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "tâche interrompue").into_response(),
    }
}
