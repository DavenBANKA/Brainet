/**
 * Mesure de la consommation de données de Yann — à coller dans la console du navigateur
 * sur https://yann.horyzonshq.tech (connecté ou non). Ne modifie rien.
 *
 * Trois actions types :
 *   A. ouvrir le fil (JSON + médias des 3 premiers posts)
 *   B. faire défiler 20 posts (JSON + tous les médias, vidéos lues en entier)
 *   C. lire une vidéo (la plus longue du fil)
 * Chaque action est mesurée en version d'origine et en version NTN (variantes, forme delta).
 * Les variantes NTN encore jamais produites le sont au premier passage : relancer pour la mesure stable.
 */
(async () => {
  const API = 'https://api.horyzonshq.tech'
  const taille = async (url, init) => {
    const r = await fetch(url, { cache: 'no-store', ...init })
    const t = performance.getEntriesByName(r.url).pop()
    const corps = (await r.arrayBuffer()).byteLength
    // transferSize = octets réellement reçus (compression comprise) quand le serveur l'expose.
    return { corps, transfert: t && t.transferSize ? t.transferSize : corps, url: r.url }
  }
  const urls = (p) => {
    const brut = String(p.media_url || '').trim()
    let liste = []
    if (/^[[{]/.test(brut)) {
      try { const j = JSON.parse(brut); liste = (Array.isArray(j) ? j : j.parts || [j]).map((x) => (typeof x === 'string' ? x : x.url || x.src)) } catch { /* ignoré */ }
    } else if (brut) liste = [brut]
    return liste.filter(Boolean)
  }
  const variante = (u, p) => {
    const m = p.ntn_media?.[u]
    if (/\.(mp4|mov|webm)/i.test(u)) return m?.h?.['360'] || `${API}/api/media/v?src=${encodeURIComponent(u)}&h=360`
    return m?.w?.['720'] || `${API}/api/media/v?src=${encodeURIComponent(u)}&w=720`
  }
  const fil = await taille(`${API}/api/social/feed?limit=20`)
  const posts = await (await fetch(`${API}/api/social/feed?limit=20`, { cache: 'no-store' })).json()
  const ntn = await taille(`${API}/api/social/feed?limit=20&forme=ntn`)
  const ko = (n) => `${(n / 1024).toFixed(1)} Ko`
  const somme = async (liste, ntnOn) => {
    let t = 0
    for (const p of liste) for (const u of urls(p)) t += (await taille(ntnOn ? variante(u, p) : u)).corps
    return t
  }
  const a0 = fil.transfert + (await somme(posts.slice(0, 3), false))
  const a1 = ntn.transfert + (await somme(posts.slice(0, 3), true))
  const b0 = fil.transfert + (await somme(posts, false))
  const b1 = ntn.transfert + (await somme(posts, true))
  const videos = posts.flatMap((p) => urls(p).filter((u) => /\.mp4/i.test(u)).map((u) => ({ u, p })))
  let c0 = 0, c1 = 0
  for (const { u, p } of videos) {
    const o = (await taille(u)).corps
    if (o > c0) { c0 = o; c1 = (await taille(variante(u, p))).corps }
  }
  console.table({
    'A. Ouvrir le fil': { origine: ko(a0), NTN: ko(a1) },
    'B. Défiler le fil': { origine: ko(b0), NTN: ko(b1) },
    'C. Lire une vidéo': { origine: ko(c0), NTN: ko(c1) },
    'JSON du fil seul': { origine: ko(fil.transfert), NTN: ko(ntn.transfert) },
  })
})()
