// Badges de certification de post/album — extraits de SocialFeed.js.
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  getPostPoints,
  getCertificationFromPoints,
  getPostCertification,
  getAlbumSlideIds,
} from './postUtils';

// Hook : pour un album, charge les stats de tous les slides et additionne les points
export const useAlbumCertification = (post) => {
  const [certif, setCertif] = useState(null);
  const [totalPts, setTotalPts] = useState(0);

  useEffect(() => {
    const slideIds = getAlbumSlideIds(post);
    if (!slideIds) return;

    let cancelled = false;
    (async () => {
      try {
        const results = await Promise.all(
          slideIds.map((id) =>
            axios
              .get(`/social/posts/${id}`)
              .then((r) => r.data)
              .catch(() => null)
          )
        );
        if (cancelled) return;
        const total = results.reduce((sum, p) => sum + (p ? getPostPoints(p) : 0), 0);
        setTotalPts(total);
        setCertif(getCertificationFromPoints(total));
      } catch {
        // silencieux
      }
    })();

    return () => {
      cancelled = true;
    };
     
  }, [post.id]);

  return { certif, totalPts };
};

// Badge pour un post normal (points directs)
export const PostCertificationBadge = React.memo(({ post }) => {
  const certif = getPostCertification(post);
  if (!certif) return null;
  const pts = getPostPoints(post);
  return (
    <img
      src={certif.img}
      alt={`Certification ${certif.label}`}
      className={`post-certif-badge post-certif-badge--${certif.key}`}
      title={`Certification ${certif.label} · ${pts.toLocaleString('fr-FR')} points`}
      aria-label={`Publication certifiée ${certif.label}`}
      draggable={false}
    />
  );
});

// Badge pour un album (points cumulés de tous les slides)
export const AlbumCertificationBadge = React.memo(({ post }) => {
  const { certif, totalPts } = useAlbumCertification(post);
  if (!certif) return null;
  return (
    <img
      src={certif.img}
      alt={`Certification Album ${certif.label}`}
      className={`post-certif-badge post-certif-badge--${certif.key}`}
      title={`Certification Album ${certif.label} · ${totalPts.toLocaleString('fr-FR')} pts cumulés`}
      aria-label={`Album certifié ${certif.label}`}
      draggable={false}
    />
  );
});
