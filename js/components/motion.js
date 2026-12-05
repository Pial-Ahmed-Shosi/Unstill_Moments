// =============================================================================
// UNSTILL MOMENTS — GSAP Motion Choreography & Progressive Cursor
// =============================================================================

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const prefersReducedMotion = () =>
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function dismissPageCurtain() {
  const curtain = document.getElementById('page-curtain');
  if (!curtain) return;
  if (prefersReducedMotion()) {
    curtain.remove();
    return;
  }
  window.requestAnimationFrame(() => {
    curtain.classList.add('is-done');
    window.setTimeout(() => curtain.remove(), 460);
  });
}

export function animateHeroReveal() {
  if (prefersReducedMotion()) return;

  const targets = document.querySelectorAll('[data-hero-reveal]');
  if (!targets.length) return;

  gsap.from(targets, {
    y: 26,
    opacity: 0,
    duration: 0.9,
    stagger: 0.12,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
  });

  const heroImg = document.querySelector('.hero__img');
  if (heroImg) {
    gsap.to(heroImg, {
      yPercent: 8,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });
  }
}

export function animateScrollReveals(scope = document) {
  if (prefersReducedMotion()) return;

  const nodes = scope.querySelectorAll('[data-reveal]:not([data-revealed="true"])');
  nodes.forEach((node) => {
    node.dataset.revealed = 'true';
    gsap.from(node, {
      y: 24,
      opacity: 0,
      duration: 0.72,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: node,
        start: 'top 88%',
        once: true,
      },
    });
  });
}

export function initDesktopCursor() {
  if (prefersReducedMotion()) return;
  if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return;

  const cursor = document.createElement('div');
  cursor.className = 'studio-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cursor);

  let rafPending = false;
  let targetX = -100;
  let targetY = -100;

  window.addEventListener(
    'mousemove',
    (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      cursor.classList.add('is-visible');
      const isMedia = Boolean(e.target?.closest?.('[data-cursor-media="true"]'));
      cursor.classList.toggle('is-media', isMedia);

      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(() => {
          cursor.style.left = `${targetX}px`;
          cursor.style.top = `${targetY}px`;
          rafPending = false;
        });
      }
    },
    { passive: true },
  );

  document.addEventListener('mouseleave', () => {
    cursor.classList.remove('is-visible');
  });
}
