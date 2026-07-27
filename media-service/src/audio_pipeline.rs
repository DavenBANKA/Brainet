//! Compression audio → MP3 mono 22 kHz 64 kbps (délègue à `ffmpeg`).

use crate::config::Config;
use crate::util::temp_path;
use std::fs;
use std::process::Command;

pub fn process_audio(cfg: &Config, input: &[u8]) -> Result<Vec<u8>, String> {
    let inp = temp_path("in");
    let outp = temp_path("out.mp3");
    fs::write(&inp, input).map_err(|e| format!("écriture temp: {e}"))?;

    let output = Command::new(&cfg.ffmpeg_path)
        .args([
            "-y", "-i", inp.to_string_lossy().as_ref(),
            "-c:a", "libmp3lame", "-b:a", "64k", "-ac", "1", "-ar", "22050",
            "-f", "mp3", outp.to_string_lossy().as_ref(),
        ])
        .output();

    let result = match output {
        Ok(o) if o.status.success() => fs::read(&outp).map_err(|e| format!("lecture sortie: {e}")),
        Ok(o) => {
            let stderr = String::from_utf8_lossy(&o.stderr);
            Err(format!("ffmpeg a échoué: {}", stderr.lines().last().unwrap_or("")))
        }
        Err(e) => Err(format!("ffmpeg introuvable ({}): {e}", cfg.ffmpeg_path)),
    };

    let _ = fs::remove_file(&inp);
    let _ = fs::remove_file(&outp);
    result
}
