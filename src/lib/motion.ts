import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { animate, stagger } from 'animejs';

gsap.registerPlugin(ScrollTrigger);

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Choreographs homepage hero entrance, subtle image parallax, and section-specific ScrollTrigger reveals.
 * Uses gsap.context() for deterministic cleanup and respects prefers-reduced-motion.
 */
export function runHeroChoreography(container: HTMLElement | null): () => void {
  if (!container || prefersReducedMotion()) return () => {};

  const ctx = gsap.context(() => {
    const tl = gsap.timeline({
      defaults: { ease: 'power3.out', clearProps: 'transform,opacity' },
    });

    tl.from('[data-hero-eyebrow]', { x: -14, opacity: 0, duration: 0.45 })
      .from('[data-hero-line]', { y: 22, opacity: 0, duration: 0.6, stagger: 0.08 }, '-=0.25')
      .from('[data-hero-copy]', { y: 14, opacity: 0, duration: 0.45 }, '-=0.35')
      .from('[data-hero-cta]', { y: 12, opacity: 0, duration: 0.4, stagger: 0.07 }, '-=0.25')
      .from('[data-hero-feature]', { x: -12, opacity: 0, duration: 0.45, stagger: 0.08 }, '-=0.3')
      .from('[data-hero-env]', { scale: 1.04, opacity: 0, duration: 0.8, ease: 'power2.out' }, 0.1)
      .from('[data-hero-specimen]', { y: 20, opacity: 0, duration: 0.6 }, 0.25);

    // Subtle parallax on editorial photography
    gsap.utils.toArray<HTMLElement>('[data-parallax-img]').forEach((img) => {
      gsap.fromTo(
        img,
        { yPercent: -4 },
        {
          yPercent: 4,
          ease: 'none',
          scrollTrigger: {
            trigger: img,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    });

    // Architecture horizontal rule draw
    gsap.utils.toArray<HTMLElement>('[data-arch-rule]').forEach((rule) => {
      gsap.from(rule, {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.75,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: rule,
          start: 'top 90%',
          once: true,
        },
      });
    });

    // Architecture pillars staggered entrance
    const archItems = gsap.utils.toArray<HTMLElement>('[data-arch-item]');
    if (archItems.length) {
      gsap.from(archItems, {
        y: 22,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: archItems[0],
          start: 'top 88%',
          once: true,
        },
      });
    }

    // Exam track directory rows — subtle horizontal slide
    const trackRows = gsap.utils.toArray<HTMLElement>('[data-track-row]');
    if (trackRows.length) {
      gsap.from(trackRows, {
        x: -16,
        opacity: 0,
        duration: 0.5,
        stagger: 0.07,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: trackRows[0],
          start: 'top 88%',
          once: true,
        },
      });
    }

    // Editorial Journal columns
    const journalItems = gsap.utils.toArray<HTMLElement>('[data-journal-item]');
    if (journalItems.length) {
      gsap.from(journalItems, {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.09,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: journalItems[0],
          start: 'top 88%',
          once: true,
        },
      });
    }

    // FAQ band subtle reveal
    gsap.utils.toArray<HTMLElement>('[data-faq-band]').forEach((band) => {
      gsap.from(band, {
        y: 16,
        opacity: 0,
        duration: 0.5,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: band,
          start: 'top 90%',
          once: true,
        },
      });
    });
  }, container);

  return () => ctx.revert();
}

/**
 * Staggers workspace rows / KPI items using Anime.js v5.
 */
export function runStaggerReveal(selector: string, delayStep = 55) {
  if (prefersReducedMotion()) return;
  const nodes = document.querySelectorAll(selector);
  if (!nodes.length) return;

  animate(nodes, {
    translateY: [16, 0],
    opacity: [0, 1],
    duration: 520,
    delay: stagger(delayStep),
    ease: 'out(3)',
  });
}

/**
 * Animates numeric KPI counters smoothly from 0 to target value using Anime.js v5.
 */
export function runNumberCount(el: HTMLElement | null, target: number, suffix = '') {
  if (!el || prefersReducedMotion() || Number.isNaN(target)) {
    if (el) el.textContent = `${target}${suffix}`;
    return;
  }
  const obj = { val: 0 };
  animate(obj, {
    val: target,
    duration: 700,
    ease: 'out(3)',
    onUpdate: () => {
      el.textContent = `${Math.round(obj.val)}${suffix}`;
    },
  });
}
