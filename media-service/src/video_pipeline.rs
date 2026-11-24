//! Traitement vidéo (délègue au binaire `ffmpeg` / `ffprobe`) :
//!   - transcodage H.264/AAC 720p (+ watermark optionnel si logo configuré)
//!   - miniature JPEG
//!   - sonde de durée (ffprobe)

use crate::config::Config;
use crate::util::temp_path;
use std::fs;
use std::path::Path;
use std::process::Command;

/// Transcodage 720p H.264/AAC, avec watermark si `watermark` et logo présent.
pub fn process_video(cfg: &Config, input: &[u8], watermark: bool) -> Result<Vec<u8>, String> {
    let inp = temp_path("in");
    let outp = temp_path("out.mp4");
    fs::write(&inp, input).map_err(|e| format!("écriture temp: {e}"))?;

    let has_logo = watermark
        && cfg.watermark_logo.as_ref().map(|p| Path::new(p).exists()).unwrap_or(false);

    let mut args: Vec<String> = vec!["-y".into(), "-i".into(), inp.to_string_lossy().into()];

    if has_logo {
        args.push("-i".into());
        args.push(cfg.watermark_logo.clone().unwrap());
        args.push("-filter_complex".into());
        args.push(
            "[1:v]scale=iw*0.15:-1,format=rgba,colorchannelmixer=aa=0.9[wm];\
             [0:v][wm]overlay=W-w-25:H-h-25[ov];\
             [ov]scale=-2:'min(720,ih)'[v]"
                .into(),
        );
        args.push("-map".into());
        args.push("[v]".into());
        args.push("-map".into());
        args.push("0:a?".into());
    } else {
        args.push("-vf".into());
        args.push("scale=-2:'min(720,ih)'".into());
    }

    // H.264 lisible partout (yuv420p, profil high), 30 i/s max, débit plafonné
    // pour éviter les fichiers énormes sur les scènes chargées, lecture immédiate (faststart).
    args.extend([
        "-c:v".into(), "libx264".into(), "-preset".into(), "veryfast".into(), "-crf".into(), "27".into(),
        "-maxrate".into(), "2500k".into(), "-bufsize".into(), "5000k".into(),
        "-profile:v".into(), "high".into(), "-pix_fmt".into(), "yuv420p".into(), "-fpsmax".into(), "30".into(),
        "-c:a".into(), "aac".into(), "-b:a".into(), "96k".into(), "-ac".into(), "2".into(),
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
