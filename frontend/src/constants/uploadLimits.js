/** Limites upload vidéo (alignées backend) */
export const MAX_VIDEO_SIZE_BYTES = 2 * 1024 * 1024 * 1024; // 2 Go
/** 2 h 30 */
export const MAX_VIDEO_DURATION_SEC = 2.5 * 3600;

export function formatMaxVideoSizeLabel() {
  return '2 Go';
}

export function formatMaxVideoDurationLabel() {
  return '2 h 30';
}

/**
 * Durée média via métadonnées navigateur (fichier local).
 * @returns {Promise<number>} secondes
 */
export function getVideoDurationFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.muted = true;
    v.playsInline = true;
    const cleanup = () => {
      URL.revokeObjectURL(url);
    };
    v.onloadedmetadata = () => {
      const d = v.duration;
      cleanup();
      if (typeof d === 'number' && Number.isFinite(d) && d >= 0) {
        resolve(d);
      } else {
        reject(new Error('Durée inconnue'));
      }
    };
    v.onerror = () => {
      cleanup();
      reject(new Error('Lecture vidéo impossible'));
    };
    v.src = url;
  });
}
