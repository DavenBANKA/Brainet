/**
 * Diagnostic du graphe social de Yann (lecture seule) :
 *   - communautés (courbure de Forman, ponts retirés) ;
 *   - grappes suspectes (sous-graphes très denses et fermés : comptes coordonnés possibles) ;
 *   - écart spectral (vitesse de diffusion d'une annonce dans le réseau d'abonnements).
 * Usage (sur le serveur, avec les variables de l'API) : node scripts/ntn-graphe.mjs
 */
import { supabase } from '../src/config/supabase.js';
import { communautes, grappesSuspectes, ecartSpectral, courburesForman } from '../src/modules/ntn/algos/topologie.js';

const aretes = [];
for (let depuis = 0; ; depuis += 1000) {
  const { data, error } = await supabase.from('social_follows').select('follower_id, following_id').range(depuis, depuis + 999);
  if (error) throw new Error(error.message);
  for (const f of data || []) aretes.push([String(f.follower_id), String(f.following_id)]);
  if (!data || data.length < 1000) break;
}
const courbures = courburesForman(aretes);
const ponts = courbures.filter((e) => e.courbure < 0).length;
const groupes = communautes(aretes, 0);
const spectre = ecartSpectral(aretes);
console.log(JSON.stringify({
  abonnements: aretes.length,
  membres: spectre.n,
  ponts,
  communautes: groupes.slice(0, 20).map((g) => g.length),
  grappes_suspectes: grappesSuspectes(aretes).map((g) => ({ taille: g.membres.length, densite: +g.densite.toFixed(2), ouverture: +g.ouverture.toFixed(2), membres: g.membres.slice(0, 20) })),
  lambda2: +spectre.lambda2.toFixed(4),
  ecart_spectral: +spectre.ecart.toFixed(4),
}, null, 2));
process.exit(0);
