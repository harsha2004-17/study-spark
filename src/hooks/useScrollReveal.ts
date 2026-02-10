import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Lightweight scroll-reveal hook.
 *
 * Returns a ref to attach to any element and a boolean `visible` flag
 * that flips to `true` (and stays true) once the element enters the viewport.
 *
 * Respects `prefers-reduced-motion`: if the user has reduced motion enabled,
 * `visible` is always `true` so content appears instantly.
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(
    /** Fraction of element that must be visible (0–1). Default 0.15 */
    threshold = 0.15,
): { ref: React.RefObject<T | null>; visible: boolean } {
    const ref = useRef<T | null>(null);
    const [visible, setVisible] = useState(false);

    // Respect reduced-motion preference
    const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const handleIntersection = useCallback(
        (entries: IntersectionObserverEntry[]) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    setVisible(true);
                }
            }
        },
        [],
    );

    useEffect(() => {
        if (prefersReduced) {
            setVisible(true);
            return;
        }

        const el = ref.current;
        if (!el) return;

        const observer = new IntersectionObserver(handleIntersection, {
            threshold: Math.min(Math.max(threshold, 0), 1),
        });

        observer.observe(el);
        return () => observer.disconnect();
    }, [threshold, prefersReduced, handleIntersection]);

    return { ref, visible };
}
