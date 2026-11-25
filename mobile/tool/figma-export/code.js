// Exporte chaque écran (cadre 390 px) de la page courante : PNG ×1 + description complète (JSON REST),
// et sur la page Design System, chaque composant en SVG + JSON. Tout est rassemblé en un .zip.
figma.showUI(__html__, { width: 380, height: 260 });

function screensOf(page) {
  return page.findAll((n) =>
    (n.type === 'FRAME' || n.type === 'COMPONENT' || n.type === 'INSTANCE') &&
    Math.round(n.width) === 390 &&
    n.parent && (n.parent.type === 'SECTION' || n.parent.type === 'PAGE'));
}

function componentsOf(page) {
  return page.findAll((n) => n.type === 'COMPONENT' || n.type === 'COMPONENT_SET');
}

figma.ui.onmessage = async (msg) => {
  if (msg.type !== 'export') return;
  const page = figma.currentPage;
  await page.loadAsync();
  const screens = screensOf(page);
  const comps = msg.components ? componentsOf(page) : [];
  const total = screens.length + comps.length;
  figma.ui.postMessage({ type: 'start', page: page.name, total });
  let i = 0;
  for (const f of screens) {
    i++;
    try {
      const png = await f.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: msg.scale || 1 } });
      const json = await f.exportAsync({ format: 'JSON_REST_V1' });
      figma.ui.postMessage({ type: 'screen', id: f.id, name: f.name, section: f.parent.name, png, json, i, total });
    } catch (e) {
      figma.ui.postMessage({ type: 'error', id: f.id, name: f.name, message: String(e), i, total });
    }
  }
  for (const c of comps) {
    i++;
    try {
      const svg = await c.exportAsync({ format: 'SVG', svgIdAttribute: false });
      const png = await c.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 2 } });
      const json = await c.exportAsync({ format: 'JSON_REST_V1' });
      figma.ui.postMessage({ type: 'component', id: c.id, name: c.name, svg, png, json, i, total });
    } catch (e) {
      figma.ui.postMessage({ type: 'error', id: c.id, name: c.name, message: String(e), i, total });
    }
  }
  figma.ui.postMessage({ type: 'done', page: page.name });
};
