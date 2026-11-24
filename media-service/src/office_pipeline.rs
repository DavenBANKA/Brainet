//! Allègement des documents Office (docx, xlsx, pptx, odt…), qui sont des
//! archives ZIP : les images internes (souvent des photos en pleine
//! résolution) sont réduites à 1600 px et ré-encodées dans le même format —
//! les références du document restent valides — et toute l'archive est
//! recompressée au niveau maximal. Si le résultat n'est pas plus léger, le
//! fichier d'origine est renvoyé tel quel.

use image::codecs::jpeg::JpegEncoder;
use image::codecs::png::{CompressionType, FilterType as PngFilter, PngEncoder};
use image::imageops::FilterType;
use image::{DynamicImage, ImageEncoder};
use std::io::{Cursor, Read, Write};
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipArchive, ZipWriter};

const MAX_SIDE: u32 = 1600;
const MAX_ENTRIES: usize = 20_000;
const MAX_UNCOMPRESSED: u64 = 1024 * 1024 * 1024; // garde-fou anti « bombe ZIP »

fn shrink_image(name: &str, data: &[u8]) -> Option<Vec<u8>> {
    let lower = name.to_ascii_lowercase();
    let is_jpeg = lower.ends_with(".jpg") || lower.ends_with(".jpeg");
    let is_png = lower.ends_with(".png");
    if !is_jpeg && !is_png {
        return None;
    }
    let img = image::load_from_memory(data).ok()?;
    let img = if img.width() > MAX_SIDE || img.height() > MAX_SIDE { img.resize(MAX_SIDE, MAX_SIDE, FilterType::Lanczos3) } else { img };
    let mut out = Cursor::new(Vec::new());
    if is_jpeg {
        JpegEncoder::new_with_quality(&mut out, 80).encode_image(&img.to_rgb8()).ok()?;
    } else {
        let rgba = DynamicImage::ImageRgba8(img.to_rgba8());
        PngEncoder::new_with_quality(&mut out, CompressionType::Best, PngFilter::Adaptive)
            .write_image(rgba.as_bytes(), rgba.width(), rgba.height(), image::ExtendedColorType::Rgba8)
            .ok()?;
    }
    let out = out.into_inner();
    (out.len() < data.len()).then_some(out)
}

pub fn process_office(input: &[u8]) -> Result<Vec<u8>, String> {
    let mut archive = ZipArchive::new(Cursor::new(input)).map_err(|e| format!("archive illisible: {e}"))?;
    if archive.len() > MAX_ENTRIES {
        return Ok(input.to_vec());
    }
    let mut writer = ZipWriter::new(Cursor::new(Vec::with_capacity(input.len())));
    let mut total: u64 = 0;
    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|e| format!("entrée {i}: {e}"))?;
        let name = entry.name().map_err(|e| e.to_string())?.to_string();
        if entry.is_dir() {
            writer.add_directory(name, SimpleFileOptions::default()).map_err(|e| e.to_string())?;
            continue;
        }
        total += entry.size();
        if total > MAX_UNCOMPRESSED {
            return Ok(input.to_vec());
        }
        let mut data = Vec::with_capacity(entry.size() as usize);
        entry.read_to_end(&mut data).map_err(|e| format!("lecture {name}: {e}"))?;
        // Le fichier `mimetype` des documents OpenDocument doit rester premier et non compressé.
        let stored = name == "mimetype";
        let data = if stored { data } else { shrink_image(&name, &data).unwrap_or(data) };
        let options = if stored {
            SimpleFileOptions::default().compression_method(CompressionMethod::Stored)
        } else {
            SimpleFileOptions::default().compression_method(CompressionMethod::Deflated).compression_level(Some(9))
        };
        writer.start_file(name, options).map_err(|e| e.to_string())?;
        writer.write_all(&data).map_err(|e| e.to_string())?;
    }
    let out = writer.finish().map_err(|e| e.to_string())?.into_inner();
    Ok(if out.len() < input.len() { out } else { input.to_vec() })
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::{ImageBuffer, Rgb};

    #[test]
    fn image_interne_reduite_et_archive_valide() {
        let img: ImageBuffer<Rgb<u8>, Vec<u8>> = ImageBuffer::from_fn(3000, 2000, |x, y| Rgb([(x * 7 % 256) as u8, (y * 3 % 256) as u8, ((x ^ y) % 256) as u8]));
        let mut jpg = Cursor::new(Vec::new());
        JpegEncoder::new_with_quality(&mut jpg, 98).encode_image(&img).unwrap();
        let mut w = ZipWriter::new(Cursor::new(Vec::new()));
        w.start_file("[Content_Types].xml", SimpleFileOptions::default().compression_method(CompressionMethod::Stored)).unwrap();
        w.write_all(&b"<Types/>".repeat(200)).unwrap();
        w.start_file("word/media/image1.jpeg", SimpleFileOptions::default().compression_method(CompressionMethod::Stored)).unwrap();
        w.write_all(jpg.get_ref()).unwrap();
        let docx = w.finish().unwrap().into_inner();

        let out = process_office(&docx).unwrap();
        assert!(out.len() < docx.len());
        let mut a = ZipArchive::new(Cursor::new(out)).unwrap();
        let mut data = Vec::new();
        a.by_name("word/media/image1.jpeg").unwrap().read_to_end(&mut data).unwrap();
        let back = image::load_from_memory(&data).unwrap();
        assert_eq!(back.width(), 1600);
        assert!(a.by_name("[Content_Types].xml").is_ok());
    }
}
