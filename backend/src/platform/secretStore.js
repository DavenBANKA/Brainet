/**
 * Coffre des secrets saisis depuis la console (table platform_secrets).
 * Valeurs chiffrées en AES-256-GCM avec une clé dérivée de JWT_SECRET (généré
 * sur le serveur, jamais dans Git) : la base seule ne suffit pas à les lire.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { supabase } from '../config/supabase.js';

function cle() {
  const base = process.env.JWT_SECRET;
  if (!base) throw new Error('JWT_SECRET requis pour chiffrer les secrets');
  return createHash('sha256').update(`yann-platform-secrets:${base}`).digest();
}

export function chiffrer(texte) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', cle(), iv);
  const corps = Buffer.concat([c.update(String(texte), 'utf8'), c.final()]);
  return ['v1', iv.toString('base64'), c.getAuthTag().toString('base64'), corps.toString('base64')].join('.');
}

export function dechiffrer(valeur) {
  const [v, iv, tag, corps] = String(valeur).split('.');
  if (v !== 'v1') throw new Error('Format de secret inconnu');
  const d = createDecipheriv('aes-256-gcm', cle(), Buffer.from(iv, 'base64'));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([d.update(Buffer.from(corps, 'base64')), d.final()]).toString('utf8');
}

export async function lireSecret(nom) {
  const { data, error } = await supabase.from('platform_secrets').select('value, updated_at, updated_by').eq('name', nom).maybeSingle();
  if (error || !data) return null;
  return { valeur: dechiffrer(data.value), majLe: data.updated_at, majPar: data.updated_by };
}

export async function ecrireSecret(nom, valeur, adminId) {
  const { error } = await supabase.from('platform_secrets').upsert({ name: nom, value: chiffrer(valeur), updated_by: adminId ? String(adminId) : null, updated_at: new Date().toISOString() });
  if (error) throw error;
}
