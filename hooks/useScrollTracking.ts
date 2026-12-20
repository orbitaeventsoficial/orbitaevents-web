import { useEffect } from 'react';
import { analyticsAllowed, measure } from '../lib/analytics/publicEvents';

const thresholds = [25, 50, 75, 90];

export function useScrollTracking(selector = '[data-section-id]') {
  useEffect(() => {
    const seen = new Set<string>();
    const depths = new Set<number>();
    let observer: IntersectionObserver | undefined;
    let active = false;
    let frame = 0;
    function sample() {
      frame = 0;
      if (!active || !analyticsAllowed() || window.scrollY <= 0) return;
      const height = document.documentElement.scrollHeight;
      if (height <= window.innerHeight) return;
      const percent = 100 * (window.scrollY + window.innerHeight) / height;
      for (const depth of thresholds) {
        if (percent < depth || depths.has(depth)) continue;
        depths.add(depth);
        measure('scroll_depth', { percent_scrolled: depth });
      }
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(sample);
    }
    function stop() {
      active = false;
      observer?.disconnect();
      window.removeEventListener('scroll', scroll);
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function update() {
      if (!analyticsAllowed()) return stop();
      if (active) return;
      active = true;
      window.addEventListener('scroll', scroll, { passive: true });
      if (typeof IntersectionObserver === 'undefined') return;
      observer = new IntersectionObserver(entries => {
        if (!active || !analyticsAllowed()) return;
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.sectionId;
          if (!id || seen.has(id) || !entry.isIntersecting || entry.intersectionRatio < 0.3) continue;
          seen.add(id);
          measure('section_view', { section_id: id });
          observer?.unobserve(entry.target);
        }
      }, { threshold: 0.3 });
      document.querySelectorAll(selector).forEach(el => observer?.observe(el));
    }
    update();
    window.addEventListener('storage', update);
    window.addEventListener('orbita-consent-update', update);
    return () => {
      stop();
      window.removeEventListener('storage', update);
      window.removeEventListener('orbita-consent-update', update);
    };
  }, [selector]);
}
