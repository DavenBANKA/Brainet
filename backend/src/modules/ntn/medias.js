/**
 * Variantes de diffusion : images par largeur (WebP), vidéos par hauteur (H.264),
 * BlurHash des images. Chaque variante est produite UNE fois, rangée sur R2 sous
 * une clé dérivée de son contenu, puis servie directement depuis R2.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { supabase } from '../../config/supabase.js';
import { cloudflareR2 } from '../../services/cloudflareR2Service.js';
import { mediaServiceClient } from '../../services/mediaServiceClient.js';
import { carteMedias, estImage, estVideo, urlsMedias } from './ntn.js';

const enCours = new Map();
const fileVideos = [];
let videoActive = false;

async function lireSource(src) {
  if (src.startsWith('/uploads/')) {
    const local = path.join('public', src);
    return fs.promises.readFile(local);
  }
  const res = await fetch(src, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`source ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function deposer(buffer, dossier, contentType, extension) {
  const tmp = path.join(os.tmpdir(), `ntn-${crypto.randomUUID()}.${extension}`);
  await fs.promises.writeFile(tmp, buffer);
  try {
    const r = await cloudflareR2.uploadFile(tmp, `${dossier}/variante.${extension}`, contentType);
    return r.url;
  } finally {
    fs.promises.unlink(tmp).catch(() => {});
  }
}

async function lire(source, taille) {
  const { data } = await supabase.from('ntn_media').select('url, blurhash').eq('source', source).eq('taille', taille).maybeSingle();
  return data || null;
}

async function ecrire(ligne) {
  const { error } = await supabase.from('ntn_media').upsert(ligne, { onConflict: 'source,taille' });
  if (error) throw new Error(error.message);
}

/** BlurHash d'une image (à partir de ses octets), mémorisé sous la taille 0. */
export async function memoriserBlurhash(source, octets, phash = null) {
  try {
    if (!estImage(source)) return null;
    const deja = await lire(source, 0);
    if (deja?.blurhash) return deja.blurhash;
    const buffer = octets ?? (await lireSource(source));
    const blurhash = await mediaServiceClient.blurhash(buffer);
    await ecrire({ source, taille: 0, url: null, octets: buffer.length, blurhash, ...(phash && { phash }) });
    return blurhash;
  } catch (e) {
    console.warn('[ntn] blurhash', source, e.message);
    return null;
  }
}

/** URL de la variante d'image de largeur `largeur` (produite au premier appel). */
export function varianteImage(source, largeur) {
  const cle = `${source}|w${largeur}`;
  if (!enCours.has(cle)) {
    const travail = (async () => {
      const connue = await lire(source, largeur);
      if (connue?.url) return connue.url;
      const original = await lireSource(source);
      const { buffer, contentType, extension } = await mediaServiceClient.compressImageDetailed(original, `w${largeur}`, 'webp');
      // Une « variante » plus lourde que l'original ne sert à rien : on garde l'original.
      const url = buffer.length < original.length ? await deposer(buffer, 'images', contentType, extension) : source;
      await ecrire({ source, taille: largeur, url, octets: Math.min(buffer.length, original.length) });
      memoriserBlurhash(source, original).catch(() => {});
      return url;
    })().finally(() => setTimeout(() => enCours.delete(cle), 1000));
    enCours.set(cle, travail);
  }
  return enCours.get(cle);
}

/**
 * Rendu vidéo de hauteur `hauteur`. Le transcodage est long : on ne fait jamais
 * attendre le lecteur. Renvoie l'URL si elle existe, sinon null et met en file.
 */
export async function renduVideo(source, hauteur) {
  const connu = await lire(source, hauteur);
  if (connu?.url) return connu.url;
  planifierRendu(source, hauteur);
  return null;
}

export function planifierRendu(source, hauteur) {
  const cle = `${source}|h${hauteur}`;
  if (enCours.has(cle) || fileVideos.some((t) => t.cle === cle)) return;
  fileVideos.push({ cle, source, hauteur });
  traiterFile();
}

async function traiterFile() {
  if (videoActive) return;
  const tache = fileVideos.shift();
  if (!tache) return;
  videoActive = true;
  enCours.set(tache.cle, true);
  try {
    if (!(await lire(tache.source, tache.hauteur))?.url) {
      const original = await lireSource(tache.source);
      // L'original porte déjà le filigrane : pas de second logo.
      const buffer = await mediaServiceClient.compressVideo(original, { watermark: false, hauteur: tache.hauteur });
      const url = buffer.length < original.length ? await deposer(buffer, 'videos', 'video/mp4', 'mp4') : tache.source;
      await ecrire({ source: tache.source, taille: tache.hauteur, url, octets: Math.min(buffer.length, original.length) });
    }
  } catch (e) {
    console.warn('[ntn] rendu vidéo', tache.source, e.message);
  } finally {
    enCours.delete(tache.cle);
    videoActive = false;
    setImmediate(traiterFile);
  }
}

/** Après un envoi : BlurHash des images, rendu 360p des vidéos, sans retarder la réponse. */
export function preparerApresEnvoi(url, octets = null, phash = null) {
  if (!url) return;
  if (estImage(url)) memoriserBlurhash(url, octets, phash).catch(() => {});
  else if (estVideo(url)) planifierRendu(url, 360);
}

/**
 * Ajoute `ntn_media` aux posts : BlurHash et variantes déjà connues de chaque média,
 * pour que les clients aillent directement à la bonne taille, sans redirection.
 */
export async function decorerMedias(posts) {
  try {
    const urls = [...new Set((posts || []).flatMap((p) => [...urlsMedias(p), ...urlsMedias(p?.original_post)]))];
    if (!urls.length) return posts;
    const { data } = await supabase.from('ntn_media').select('source, taille, url, blurhash').in('source', urls.slice(0, 300));
    const carte = carteMedias(data);
    for (const p of posts) {
      const propre = {};
      for (const u of [...urlsMedias(p), ...urlsMedias(p?.original_post)]) if (carte[u]) propre[u] = carte[u];
      if (Object.keys(propre).length) p.ntn_media = propre;
    }
  } catch (e) {
    console.warn('[ntn] décoration médias', e.message);
  }
  return posts;
}
