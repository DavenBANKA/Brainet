//! Configuration du service, lue depuis l'environnement.

pub struct Config {
    pub port: u16,
    /// Taille max du corps de requête (octets) — images/vidéos peuvent être lourdes.
    pub max_body_bytes: usize,
    /// Binaire ffmpeg (défaut : "ffmpeg" dans le PATH ; sinon FFMPEG_PATH).
    pub ffmpeg_path: String,
    /// Binaire ffprobe (défaut : "ffprobe" ; sinon FFPROBE_PATH).
    pub ffprobe_path: String,
    /// Binaire ghostscript (défaut : "gs" ; sinon GS_PATH).
    pub gs_path: String,
    /// Logo de watermark vidéo (optionnel) — WATERMARK_LOGO_PATH.
    pub watermark_logo: Option<String>,
    /// Variante noire du logo pour les vidéos claires — WATERMARK_LOGO_DARK_PATH (sinon `<logo>_dark.png`).
    pub watermark_logo_dark: Option<String>,
}

fn env_or(key: &str, default: &str) -> String {
    std::env::var(key).ok().filter(|v| !v.is_empty()).unwrap_or_else(|| default.to_string())
}

impl Config {
    pub fn load() -> Self {
        let port = std::env::var("PORT").ok().and_then(|v| v.parse().ok()).unwrap_or(8090);
        let max_body_bytes = std::env::var("MAX_BODY_MB")
            .ok()
            .and_then(|v| v.parse::<usize>().ok())
            .unwrap_or(50)
            * 1024
            * 1024;

        Config {
            port,
            max_body_bytes,
            ffmpeg_path: env_or("FFMPEG_PATH", "ffmpeg"),
            ffprobe_path: env_or("FFPROBE_PATH", "ffprobe"),
            gs_path: env_or("GS_PATH", "gs"),
            watermark_logo: std::env::var("WATERMARK_LOGO_PATH").ok().filter(|v| !v.is_empty()),
            watermark_logo_dark: std::env::var("WATERMARK_LOGO_DARK_PATH").ok().filter(|v| !v.is_empty()),
        }
    }
}
