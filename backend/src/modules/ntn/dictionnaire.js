/**
 * Compression à dictionnaire (deflate brut + dictionnaire préétabli, RFC 1951/1950) :
 * les petites réponses JSON de Yann partagent presque tous leurs mots (noms de champs,
 * valeurs fréquentes, préfixe des URL R2). Avec ce dictionnaire commun, une réponse de
 * 1 Ko se compresse comme si le serveur avait déjà envoyé tout le vocabulaire.
 * Disponible sans dépendance des deux côtés : zlib (Node) et dart:io (ZLibCodec dictionary).
 * Le téléphone l'annonce par l'en-tête « X-NTN-Dict: v1 » ; sinon, rien ne change (Brotli/gzip).
 */
import fs from 'node:fs';
import zlib from 'node:zlib';

export const DICT_ID = 'v1';
const DICT = fs.readFileSync(new URL('./dictionnaire-v1.txt', import.meta.url));

export function compresserAvecDictionnaire(texte) {
  return zlib.deflateRawSync(Buffer.from(texte, 'utf8'), { dictionary: DICT, level: 9 });
}

export function decompresserAvecDictionnaire(octets) {
  return zlib.inflateRawSync(octets, { dictionary: DICT }).toString('utf8');
}

/**
 * Middleware : si le client connaît le dictionnaire, res.json renvoie le JSON compressé avec lui.
 * Type « application/x-ntn-deflate » : jamais recompressé par le middleware Brotli/gzip.
 */
export function avecDictionnaire(req, res, next) {
  if (req.get('x-ntn-dict') !== DICT_ID) return next();
  const json = res.json.bind(res);
  res.json = (corps) => {
    const texte = JSON.stringify(corps);
    if (texte === undefined || texte.length < 64) return json(corps);
    res.setHeader('X-NTN-Dict', DICT_ID);
    res.setHeader('Vary', 'X-NTN-Dict');
    res.type('application/x-ntn-deflate');
    return res.send(compresserAvecDictionnaire(texte));
  };
  next();
}
