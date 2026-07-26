//! Rasterisation SVG → PNG (resvg, Rust pur) — remplace `sharp` pour les OG images.
//!
//! Le core-api génère toujours le SVG (chaîne) ; ce service ne fait que le rendu.

use resvg::{tiny_skia, usvg};

/// Convertit un document SVG en PNG.
pub fn svg_to_png(svg: &[u8]) -> Result<Vec<u8>, String> {
    let mut opt = usvg::Options::default();
    // Charge les polices système (nécessaire au rendu du texte des cartes OG).
    opt.fontdb_mut().load_system_fonts();

    let tree = usvg::Tree::from_data(svg, &opt).map_err(|e| format!("SVG invalide: {e}"))?;

    let size = tree.size().to_int_size();
    let mut pixmap = tiny_skia::Pixmap::new(size.width(), size.height())
        .ok_or_else(|| "allocation pixmap échouée".to_string())?;

    resvg::render(&tree, tiny_skia::Transform::identity(), &mut pixmap.as_mut());

    pixmap.encode_png().map_err(|e| format!("encodage PNG: {e}"))
}
