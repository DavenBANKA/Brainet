import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import crypto from 'crypto';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import path from 'path';
import fs from 'fs';

/** Extension réelle d'après le type de contenu (les images sont désormais en WebP). */
const EXT_BY_TYPE = {
    'image/webp': '.webp', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/gif': '.gif',
    'video/mp4': '.mp4', 'audio/mpeg': '.mp3', 'application/pdf': '.pdf',
};

/**
 * Clé « adressée par le contenu » : le même fichier envoyé deux fois (même
 * photo partagée, même PDF dans plusieurs groupes) n'est stocké qu'une fois.
 */
export function contentAddressedKey(key, contentType, content) {
    const sha = crypto.createHash('sha256').update(content).digest('hex');
    const folder = String(key || 'files').split('/')[0] || 'files';
    const ext = EXT_BY_TYPE[String(contentType || '').toLowerCase()] || path.extname(String(key || '')).toLowerCase();
    return `${folder}/${sha.slice(0, 2)}/${sha}${ext}`;
}

class CloudflareR2Service {
    constructor() {
        this.client = new S3Client({
            region: 'auto',
            endpoint: process.env.CLOUDFLARE_R2_ENDPOINT,
            credentials: {
                accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID,
                secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY,
            },
        });
        this.bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME;
    }

    /**
     * Contrôle de bout en bout : écrit puis relit un petit objet.
     * Renvoie { ok, storage, missing?, error? } sans jamais exposer les clés.
     */
    async selfCheck() {
        const required = ['CLOUDFLARE_R2_ENDPOINT', 'CLOUDFLARE_R2_ACCESS_KEY_ID', 'CLOUDFLARE_R2_SECRET_ACCESS_KEY', 'CLOUDFLARE_R2_BUCKET_NAME', 'CLOUDFLARE_R2_PUBLIC_URL'];
        const missing = required.filter((k) => !process.env[k]);
        if (missing.length) return { ok: false, storage: 'local', missing };
        const key = 'healthcheck/api.txt';
        try {
            await this.client.send(new PutObjectCommand({ Bucket: this.bucketName, Key: key, Body: `ok ${new Date().toISOString()}`, ContentType: 'text/plain' }));
            await this.client.send(new HeadObjectCommand({ Bucket: this.bucketName, Key: key }));
            return { ok: true, storage: 'cloudflare-r2', bucket: this.bucketName };
        } catch (err) {
            return { ok: false, storage: 'local', error: err?.name || err?.Code || 'R2Error', message: String(err?.message || '').slice(0, 200) };
        }
    }

    /** true si toutes les variables R2 nécessaires sont présentes. */
    isConfigured() {
        return Boolean(
            process.env.CLOUDFLARE_R2_ENDPOINT &&
            process.env.CLOUDFLARE_R2_ACCESS_KEY_ID &&
            process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY &&
            process.env.CLOUDFLARE_R2_BUCKET_NAME &&
            process.env.CLOUDFLARE_R2_PUBLIC_URL
        );
    }

    /**
     * Upload un fichier vers Cloudflare R2
     */
    /**
     * Un MIME incorrect (ex. video/webm pour un vocal) ou générique fait échouer la lecture <audio>/<video> (MediaError 4).
     */
    normalizeContentType(key, contentType) {
        const k = (key || '').toLowerCase();
        const ct = (contentType || '').toLowerCase().trim();
        if (k.includes('/audio/') && k.endsWith('.webm')) {
            if (!ct.startsWith('audio/')) return 'audio/webm';
            return contentType;
        }
        if (k.includes('/videos/') && k.endsWith('.webm')) {
            if (!ct.startsWith('video/')) return 'video/webm';
            return contentType;
        }
        return contentType || 'application/octet-stream';
    }

    async uploadFile(filePath, key, contentType, { dedupe = process.env.MEDIA_DEDUPE !== 'false', downloadName = null } = {}) {
        try {
            const fileContent = fs.readFileSync(filePath);
            const resolvedType = this.normalizeContentType(key, contentType);

            // Dédoublonnage : si ce contenu exact est déjà stocké, on réutilise l'objet existant.
            if (dedupe) {
                key = contentAddressedKey(key, resolvedType, fileContent);
                try {
                    await this.client.send(new HeadObjectCommand({ Bucket: this.bucketName, Key: key }));
                    const existingUrl = `${process.env.CLOUDFLARE_R2_PUBLIC_URL}/${key}`;
                    console.log(`♻️ Fichier déjà présent sur R2 (dédoublonné): ${existingUrl}`);
                    return { success: true, url: existingUrl, key, deduplicated: true };
                } catch (headError) {
                    if (headError?.$metadata?.httpStatusCode !== 404 && headError?.name !== 'NotFound') throw headError;
                }
            }

            const command = new PutObjectCommand({
                Bucket: this.bucketName,
                Key: key,
                Body: fileContent,
                ContentType: resolvedType,
                CacheControl: 'public, max-age=31536000, immutable',
                ...(downloadName && { ContentDisposition: `inline; filename*=UTF-8''${encodeURIComponent(downloadName)}` }),
                // Note: R2 ne supporte pas ACL, l'accès public se configure au niveau du bucket
            });

            const result = await this.client.send(command);
            
            // Construire l'URL publique
            const publicUrl = `${process.env.CLOUDFLARE_R2_PUBLIC_URL}/${key}`;
            
            console.log(`✅ Fichier uploadé vers R2: ${publicUrl}`);
            
            return {
                success: true,
                url: publicUrl,
                key: key,
                etag: result.ETag
            };
        } catch (error) {
            console.error('❌ Erreur upload R2:', error);
            throw new Error(`Échec upload R2: ${error.message}`);
        }
    }

    /**
     * Génère une URL signée pour accès temporaire
     */
    async getSignedUrl(key, expiresIn = 3600) {
        try {
            const command = new GetObjectCommand({
                Bucket: this.bucketName,
                Key: key,
            });

            const signedUrl = await getSignedUrl(this.client, command, { expiresIn });
            return signedUrl;
        } catch (error) {
            console.error('❌ Erreur génération URL signée:', error);
            throw new Error(`Échec génération URL signée: ${error.message}`);
        }
    }

    /**
     * Génère une clé unique pour le fichier
     */
    generateFileKey(originalName, type = 'documents') {
        const timestamp = Date.now();
        const randomId = Math.random().toString(36).substring(2, 15);
        const extension = path.extname(originalName);
        const baseName = path.basename(originalName, extension);
        
        // Nettoyer le nom de fichier
        const cleanBaseName = baseName
            .replace(/[^a-zA-Z0-9-_]/g, '_')
            .substring(0, 50);
        
        return `${type}/${timestamp}_${randomId}_${cleanBaseName}${extension}`;
    }
}

export const cloudflareR2 = new CloudflareR2Service();