//! Compression / redimensionnement d'images — équivalent Rust du pipeline `sharp`.
//!
//! Mêmes profils que le core-api :
//!   avatar 200x200 q85 · cover 1200x400 q80 · post 800x600 q75 · community 600x300 q80
//! Redimensionnement « cover » centré, sortie JPEG.

use image::codecs::jpeg::JpegEncoder;
use image::imageops::FilterType;
use std::io::Cursor;

struct Profile {
    width: u32,
    height: u32,
    quality: u8,
}

fn profile_for(kind: &str) -> Profile {
    match kind {
        "avatar" => Profile { width: 200, height: 200, quality: 85 },
        "cover" => Profile { width: 1200, height: 400, quality: 80 },
        "community" => Profile { width: 600, height: 300, quality: 80 },
        // "post" par défaut
        _ => Profile { width: 800, height: 600, quality: 75 },
    }
}

/// Compresse `bytes` selon le profil `kind` et renvoie un JPEG.
pub fn compress_image(bytes: &[u8], kind: &str) -> Result<Vec<u8>, String> {
    let profile = profile_for(kind);

    let img = image::load_from_memory(bytes).map_err(|e| format!("décodage: {e}"))?;

    // resize_to_fill = couvre la zone cible avec recadrage centré
    // (équivalent fit:cover / position:center de sharp).
    let resized = img.resize_to_fill(profile.width, profile.height, FilterType::Lanczos3);

    // JPEG n'a pas de canal alpha : on convertit en RGB8.
    let rgb = resized.to_rgb8();

    let mut out = Cursor::new(Vec::new());
    let mut encoder = JpegEncoder::new_with_quality(&mut out, profile.quality);
    encoder
        .encode_image(&rgb)
        .map_err(|e| format!("encodage JPEG: {e}"))?;

    Ok(out.into_inner())
}
