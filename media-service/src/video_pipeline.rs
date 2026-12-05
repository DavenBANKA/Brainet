//! Traitement vidéo (délègue au binaire `ffmpeg` / `ffprobe`) :
//!   - transcodage H.264/AAC 720p (+ watermark optionnel si logo configuré)
//!   - miniature JPEG
//!   - sonde de durée (ffprobe)

use crate::config::Config;
use crate::util::temp_path;
use std::fs;
use std::path::Path;
use std::process::Command;

/// Retouches demandées à la publication : son coupé, passage gardé (secondes).
#[derive(Default, Clone, Copy)]
pub struct Retouche {
    pub muet: bool,
    pub debut: Option<f64>,
    pub fin: Option<f64>,
    /// Hauteur de sortie (rendu de diffusion « 360 », « 480 ») ; défaut 720.
    pub hauteur: Option<u32>,
}

impl Retouche {
    fn hauteur(&self) -> u32 {
        self.hauteur.filter(|h| (144..=720).contains(h)).unwrap_or(720)
    }
}

/// Transcodage 720p H.264/AAC, avec watermark si `watermark` et logo présent.
pub fn process_video(cfg: &Config, input: &[u8], watermark: bool, r: Retouche) -> Result<Vec<u8>, String> {
    let inp = temp_path("in");
    let outp = temp_path("out.mp4");
    fs::write(&inp, input).map_err(|e| format!("écriture temp: {e}"))?;

    let logo = if watermark { pick_logo(cfg, &inp) } else { None };

    let h = r.hauteur();
    let mut args: Vec<String> = vec!["-y".into()];
    // Découpage : début (recherche rapide avant l'entrée) puis durée gardée.
    let debut = r.debut.filter(|d| d.is_finite() && *d > 0.0);
    if let Some(d) = debut {
        args.push("-ss".into());
        args.push(format!("{d:.3}"));
    }
    args.push("-i".into());
    args.push(inp.to_string_lossy().into());
    if let Some(f) = r.fin.filter(|f| f.is_finite() && *f > 0.0) {
        let duree = f - debut.unwrap_or(0.0);
        if duree > 0.2 {
            args.push("-t".into());
            args.push(format!("{duree:.3}"));
        }
    }

    if let Some(logo) = logo {
        args.push("-i".into());
        args.push(logo);
        args.push("-filter_complex".into());
        // Mise à l'échelle d'abord (≤ 720p) puis logo de 44 px de haut, à 20 px du coin bas-droit.
        args.push(format!(
            "[0:v]scale=-2:'min({h},ih)'[b];\
             [1:v]scale=-1:{logo_h},format=rgba,colorchannelmixer=aa=0.85[wm];\
             [b][wm]overlay=W-w-20:H-h-20[v]",
            logo_h = (44 * h / 720).max(20)
        ));
        args.push("-map".into());
        args.push("[v]".into());
        if !r.muet {
            args.push("-map".into());
            args.push("0:a?".into());
        }
    } else {
        args.push("-vf".into());
        args.push(format!("scale=-2:'min({h},ih)'"));
    }

    // H.264 lisible partout (yuv420p, profil high), 30 i/s max, débit plafonné
    // pour éviter les fichiers énormes sur les scènes chargées, lecture immédiate (faststart).
    // Rendus légers (≤ 480p) pour les données mobiles : débit et son réduits.
    let (crf, maxrate, bufsize, audio, canaux) = match h {
        0..=360 => ("30", "500k", "1000k", "64k", "1"),
        361..=480 => ("29", "800k", "1600k", "64k", "1"),
        _ => ("27", "2500k", "5000k", "96k", "2"),
    };
    args.extend([
        "-c:v".into(), "libx264".into(), "-preset".into(), "veryfast".into(), "-crf".into(), crf.into(),
        "-maxrate".into(), maxrate.into(), "-bufsize".into(), bufsize.into(),
        "-profile:v".into(), "high".into(), "-pix_fmt".into(), "yuv420p".into(), "-fpsmax".into(), "30".into(),
    ]);
    if r.muet {
        args.push("-an".into());
    } else {
        args.extend(["-c:a".into(), "aac".into(), "-b:a".into(), audio.into(), "-ac".into(), canaux.into()]);
    }
    args.extend([
        "-movflags".into(), "+faststart".into(), "-map_metadata".into(), "-1".into(),
        outp.to_string_lossy().into(),
    ]);

    let result = run(&cfg.ffmpeg_path, &args);
    let out = match result {
        Ok(()) => fs::read(&outp).map_err(|e| format!("lecture sortie: {e}")),
        Err(e) => Err(e),
    };
    let _ = fs::remove_file(&inp);
    let _ = fs::remove_file(&outp);
    out
}

/// Choisit le logo blanc (vidéo sombre) ou noir (vidéo claire) d'après la luminosité moyenne
/// du coin bas-droit, mesurée sur une image à ~1 s. Variante noire : `<logo>_dark.png`
/// (ou WATERMARK_LOGO_DARK_PATH). Sans mesure possible, le logo blanc.
fn pick_logo(cfg: &Config, input: &Path) -> Option<String> {
    let light = cfg.watermark_logo.clone().filter(|p| Path::new(p).exists())?;
    let dark = cfg
        .watermark_logo_dark
        .clone()
        .unwrap_or_else(|| light.trim_end_matches(".png").to_string() + "_dark.png");
    if !Path::new(&dark).exists() {
        return Some(light);
    }
    let out = Command::new(&cfg.ffmpeg_path)
        .args([
            "-v", "error", "-ss", "1", "-i",
            &input.to_string_lossy(),
            "-frames:v", "1",
            "-vf", "crop=iw/4:ih/5:iw*3/4:ih*4/5,scale=1:1:flags=area,format=gray",
            "-f", "rawvideo", "-",
        ])
        .output()
        .ok();
    let luma = out.and_then(|o| o.stdout.first().copied());
    match luma {
        Some(y) if y > 150 => Some(dark),
        _ => Some(light),
    }
}

/// Miniature JPEG (image à ~2 s, 640 px de large au plus, proportions conservées).
pub fn thumbnail(cfg: &Config, input: &[u8]) -> Result<Vec<u8>, String> {
    let inp = temp_path("in");
    let outp = temp_path("thumb.jpg");
    fs::write(&inp, input).map_err(|e| format!("écriture temp: {e}"))?;

    let args: Vec<String> = vec![
        "-y".into(), "-ss".into(), "00:00:02".into(),
        "-i".into(), inp.to_string_lossy().into(),
        "-frames:v".into(), "1".into(),
        "-vf".into(), "scale='min(640,iw)':-2".into(), "-q:v".into(), "4".into(),
        outp.to_string_lossy().into(),
    ];

    let result = run(&cfg.ffmpeg_path, &args);
    let out = match result {
        Ok(()) => fs::read(&outp).map_err(|e| format!("lecture miniature: {e}")),
        Err(e) => Err(e),
    };
    let _ = fs::remove_file(&inp);
    let _ = fs::remove_file(&outp);
    out
}

/// Durée de la vidéo en secondes (ffprobe).
pub fn probe_duration(cfg: &Config, input: &[u8]) -> Result<f64, String> {
    let inp = temp_path("probe");
    fs::write(&inp, input).map_err(|e| format!("écriture temp: {e}"))?;

    let output = Command::new(&cfg.ffprobe_path)
        .args([
            "-v", "quiet", "-print_format", "json", "-show_format",
            inp.to_string_lossy().as_ref(),
        ])
        .output();
    let _ = fs::remove_file(&inp);

    let output = output.map_err(|e| format!("ffprobe introuvable ({}): {e}", cfg.ffprobe_path))?;
    if !output.status.success() {
        return Err("ffprobe a échoué".into());
    }
    let json: serde_json::Value =
        serde_json::from_slice(&output.stdout).map_err(|e| format!("JSON ffprobe: {e}"))?;
    json.get("format")
        .and_then(|f| f.get("duration"))
        .and_then(|d| d.as_str())
        .and_then(|s| s.parse::<f64>().ok())
        .ok_or_else(|| "durée introuvable".to_string())
}

fn run(bin: &str, args: &[String]) -> Result<(), String> {
    let output = Command::new(bin)
        .args(args)
        .output()
        .map_err(|e| format!("ffmpeg introuvable ({bin}): {e}"))?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        let tail = stderr.lines().rev().take(3).collect::<Vec<_>>().join(" | ");
        return Err(format!("ffmpeg a échoué: {tail}"));
    }
    Ok(())
}

/// GIF (animé ou non) → WebP animé, bien plus léger.
pub fn gif_to_webp(cfg: &Config, input: &[u8]) -> Result<Vec<u8>, String> {
    let inp = temp_path("in.gif");
    let outp = temp_path("out.webp");
    fs::write(&inp, input).map_err(|e| format!("écriture temp: {e}"))?;
    let args: Vec<String> = vec![
        "-y".into(), "-i".into(), inp.to_string_lossy().into(),
        "-vf".into(), "scale='min(800,iw)':-2".into(),
        "-c:v".into(), "libwebp".into(), "-lossless".into(), "0".into(), "-q:v".into(), "75".into(),
        "-loop".into(), "0".into(), "-an".into(), "-map_metadata".into(), "-1".into(),
        outp.to_string_lossy().into(),
    ];
    let result = run(&cfg.ffmpeg_path, &args);
    let out = match result {
        Ok(()) => fs::read(&outp).map_err(|e| format!("lecture sortie: {e}")),
        Err(e) => Err(e),
    };
    let _ = fs::remove_file(&inp);
    let _ = fs::remove_file(&outp);
    out
}
