//! Compression PDF via Ghostscript (profil /ebook), comme le core-api.
//! Si `gs` est indisponible ou échoue, renvoie le PDF d'origine (dégradation douce).

use crate::config::Config;
use crate::util::temp_path;
use std::fs;
use std::process::Command;

pub fn process_pdf(cfg: &Config, input: &[u8]) -> Result<Vec<u8>, String> {
    let inp = temp_path("in.pdf");
    let outp = temp_path("out.pdf");
    fs::write(&inp, input).map_err(|e| format!("écriture temp: {e}"))?;

    let out = match run_gs(cfg, inp.to_string_lossy().as_ref(), outp.to_string_lossy().as_ref()) {
        Ok(()) => fs::read(&outp).unwrap_or_else(|_| input.to_vec()),
        // Ghostscript absent/en échec : on renvoie l'original plutôt que d'échouer.
        Err(_) => input.to_vec(),
    };

    let _ = fs::remove_file(&inp);
    let _ = fs::remove_file(&outp);
    Ok(out)
}

fn run_gs(cfg: &Config, inp: &str, outp: &str) -> Result<(), String> {
    let output = Command::new(&cfg.gs_path)
        .args([
            "-sDEVICE=pdfwrite",
            "-dCompatibilityLevel=1.4",
            "-dPDFSETTINGS=/ebook",
            "-dNOPAUSE",
            "-dQUIET",
            "-dBATCH",
            &format!("-sOutputFile={outp}"),
            inp,
        ])
        .output()
        .map_err(|e| format!("gs introuvable ({}): {e}", cfg.gs_path))?;

    if !output.status.success() {
        return Err("gs a échoué".into());
    }
    Ok(())
}
