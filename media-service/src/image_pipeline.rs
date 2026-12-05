//! Compression d'images.
//!
//! - Orientation EXIF appliquée, puis TOUTES les métadonnées supprimées
//!   (position GPS, appareil, date…) : l'image est ré-encodée depuis ses pixels.
//! - Sortie WebP avec perte par défaut (25 à 35 % plus léger que JPEG à
//!   qualité égale) ; `format=jpeg` reste disponible.
//! - Profils : avatar 400² et community 1200×600 (recadrés au centre),
//!   cover 1500×500 (recadrée), post : tient dans 1600×1600 sans recadrage
//!   (les photos portrait ne sont plus coupées) et n'est jamais agrandie.

use image::codecs::jpeg::JpegEncoder;
use image::imageops::FilterType;
use image::{DynamicImage, ImageDecoder, ImageReader};
use std::io::Cursor;

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Format {
    Webp,
    Jpeg,
}

impl Format {
    pub fn parse(v: Option<&str>) -> Self {
        match v {
            Some("jpeg") | Some("jpg") => Format::Jpeg,
            _ => Format::Webp,
        }
    }
    pub fn content_type(self) -> &'static str {
        match self {
            Format::Webp => "image/webp",
            Format::Jpeg => "image/jpeg",
        }
    }
    pub fn extension(self) -> &'static str {
        match self {
            Format::Webp => "webp",
            Format::Jpeg => "jpg",
        }
    }
}

enum Fit {
    /// Remplit exactement la zone (recadrage centré).
    Fill(u32, u32),
    /// Tient dans la zone, proportions conservées, jamais agrandie.
    Inside(u32, u32),
}

struct Profile {
    fit: Fit,
    quality: f32,
}

fn profile_for(kind: &str) -> Profile {
    match kind {
        "avatar" => Profile { fit: Fit::Fill(400, 400), quality: 82.0 },
        "cover" => Profile { fit: Fit::Fill(1500, 500), quality: 80.0 },
        "community" => Profile { fit: Fit::Fill(1200, 600), quality: 80.0 },
        "thumbnail" => Profile { fit: Fit::Inside(640, 640), quality: 75.0 },
        // Variantes de diffusion « w480 », « w720 », « w1080 » : largeur bornée, qualité calibrée
        // pour un écran de téléphone (la donnée mobile coûte plus cher que quelques artefacts).
        k if k.starts_with('w') && k[1..].parse::<u32>().is_ok_and(|w| (160..=1600).contains(&w)) => {
            let w: u32 = k[1..].parse().unwrap_or(720);
            Profile { fit: Fit::Inside(w, w * 2), quality: if w <= 480 { 68.0 } else { 72.0 } }
        }
        // "post" par défaut
        _ => Profile { fit: Fit::Inside(1600, 1600), quality: 80.0 },
    }
}

/// Décode l'image et applique son orientation EXIF (photos de téléphone).
fn decode_oriented(bytes: &[u8]) -> Result<DynamicImage, String> {
    let reader = ImageReader::new(Cursor::new(bytes))
        .with_guessed_format()
        .map_err(|e| format!("lecture: {e}"))?;
    let mut decoder = reader.into_decoder().map_err(|e| format!("décodage: {e}"))?;
    let orientation = decoder.orientation().ok();
    let mut img = DynamicImage::from_decoder(decoder).map_err(|e| format!("décodage: {e}"))?;
    if let Some(o) = orientation {
        img.apply_orientation(o);
    }
    Ok(img)
}

fn resize(img: DynamicImage, fit: &Fit) -> DynamicImage {
    match *fit {
        Fit::Fill(w, h) => img.resize_to_fill(w, h, FilterType::Lanczos3),
        Fit::Inside(w, h) => {
            if img.width() <= w && img.height() <= h {
                img
            } else {
                img.resize(w, h, FilterType::Lanczos3)
            }
        }
    }
}

fn encode(img: &DynamicImage, format: Format, quality: f32) -> Result<Vec<u8>, String> {
    match format {
        Format::Webp => {
            // libwebp gère RGB et RGBA (transparence des PNG conservée).
            let img = if img.color().has_alpha() { DynamicImage::ImageRgba8(img.to_rgba8()) } else { DynamicImage::ImageRgb8(img.to_rgb8()) };
            let encoder = webp::Encoder::from_image(&img).map_err(|e| format!("encodage WebP: {e}"))?;
            Ok(encoder.encode(quality).to_vec())
        }
        Format::Jpeg => {
            let rgb = img.to_rgb8();
            let mut out = Cursor::new(Vec::new());
            JpegEncoder::new_with_quality(&mut out, quality.round().clamp(1.0, 100.0) as u8)
                .encode_image(&rgb)
                .map_err(|e| format!("encodage JPEG: {e}"))?;
            Ok(out.into_inner())
        }
    }
}

/// Compresse `bytes` selon le profil `kind`, au format demandé.
pub fn compress_image(bytes: &[u8], kind: &str, format: Format) -> Result<Vec<u8>, String> {
    let profile = profile_for(kind);
    let img = decode_oriented(bytes)?;
    let img = resize(img, &profile.fit);
    encode(&img, format, profile.quality)
}

/// BlurHash 4×3 (≈ 28 caractères) : aperçu flou affiché avant le chargement de l'image.
pub fn blurhash_of(bytes: &[u8]) -> Result<String, String> {
    let img = decode_oriented(bytes)?;
    let petite = img.thumbnail(32, 32).to_rgba8();
    let (w, h) = petite.dimensions();
    blurhash::encode(4, 3, w, h, petite.as_raw()).map_err(|e| format!("blurhash: {e:?}"))
}

/// dHash 64 bits (16 caractères hexadécimaux) : empreinte perceptuelle résistante à la
/// recompression et au redimensionnement ; deux images proches ont une distance de Hamming faible.
pub fn phash_of(bytes: &[u8]) -> Result<String, String> {
    let img = decode_oriented(bytes)?;
    let gris = img.resize_exact(9, 8, image::imageops::FilterType::Triangle).to_luma8();
    let mut h: u64 = 0;
    for y in 0..8 {
        for x in 0..8 {
            h <<= 1;
            if gris.get_pixel(x, y)[0] < gris.get_pixel(x + 1, y)[0] {
                h |= 1;
            }
        }
    }
    Ok(format!("{h:016x}"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::{ImageBuffer, Rgb};

    fn sample_png(w: u32, h: u32) -> Vec<u8> {
        let img: ImageBuffer<Rgb<u8>, Vec<u8>> = ImageBuffer::from_fn(w, h, |x, y| Rgb([(x % 256) as u8, (y % 256) as u8, ((x + y) % 256) as u8]));
        let mut out = Cursor::new(Vec::new());
        DynamicImage::ImageRgb8(img).write_to(&mut out, image::ImageFormat::Png).unwrap();
        out.into_inner()
    }

    #[test]
    fn post_portrait_non_recadre_et_webp() {
        let out = compress_image(&sample_png(1200, 3000), "post", Format::Webp).unwrap();
        assert_eq!(&out[0..4], b"RIFF");
        assert_eq!(&out[8..12], b"WEBP");
        let img = image::load_from_memory(&out).unwrap();
        assert_eq!((img.width(), img.height()), (640, 1600));
    }

    #[test]
    fn petite_image_jamais_agrandie() {
        let out = compress_image(&sample_png(300, 200), "post", Format::Jpeg).unwrap();
        let img = image::load_from_memory(&out).unwrap();
        assert_eq!((img.width(), img.height()), (300, 200));
    }

    #[test]
    fn variante_w480_bornee_et_blurhash() {
        let out = compress_image(&sample_png(2000, 1000), "w480", Format::Webp).unwrap();
        let img = image::load_from_memory(&out).unwrap();
        assert_eq!((img.width(), img.height()), (480, 240));
        let h = blurhash_of(&sample_png(64, 48)).unwrap();
        assert_eq!(h.len(), 4 + 2 * (4 * 3 - 1) + 2);
    }

    #[test]
    fn phash_stable_au_redimensionnement() {
        let a = phash_of(&sample_png(640, 480)).unwrap();
        let b = phash_of(&compress_image(&sample_png(640, 480), "w320", Format::Jpeg).unwrap()).unwrap();
        assert_eq!(a.len(), 16);
        let d = (u64::from_str_radix(&a, 16).unwrap() ^ u64::from_str_radix(&b, 16).unwrap()).count_ones();
        assert!(d <= 6, "distance {d}");
    }

    #[test]
    fn avatar_recadre() {
        let out = compress_image(&sample_png(1000, 500), "avatar", Format::Webp).unwrap();
        let img = image::load_from_memory(&out).unwrap();
        assert_eq!((img.width(), img.height()), (400, 400));
    }
}
