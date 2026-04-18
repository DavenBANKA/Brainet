import { useState, useEffect } from 'react';

/** Largeur ≤ 1024px : hub Communautés / Groupes privés en vue compacte (pg-wa). Au-dessus : mise en page desktop classique. */
const MQ = '(max-width: 1024px)';

export function useHubCompactLayout() {
    const [compact, setCompact] = useState(() =>
        typeof window !== 'undefined' ? window.matchMedia(MQ).matches : false
    );

    useEffect(() => {
        const mq = window.matchMedia(MQ);
        const onChange = () => setCompact(mq.matches);
        onChange();
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);

    return compact;
}
