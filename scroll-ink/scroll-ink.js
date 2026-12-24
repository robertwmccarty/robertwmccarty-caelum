/* Scroll Ink: page scroll reveals individual vector strokes in drawing order. */
(function () {
  "use strict";
  const clamp = x => Math.min(1, Math.max(0, x));
  const strokeOffset = (ink, start, length) => length * (1 - clamp((ink - start) / length));
  const progressAt = (top, distance, viewport) => clamp((viewport * .12 - top) / Math.max(1, distance + viewport * .12));
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { strokeOffset, progressAt };
    return;
  }
  try {
    if (!window.matchMedia || !window.IntersectionObserver || !window.requestAnimationFrame ||
        !window.CSS || !CSS.supports("position", "sticky")) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!motion.addEventListener) return;
    const scenes = [];
    document.querySelectorAll("[data-scroll-ink]").forEach(scene => {
      const lock = scene.querySelector(".ink-lock");
      const paths = Array.from(scene.querySelectorAll("[data-ink-stroke]"));
      if (!lock || !paths.length) return;
      let total = 0;
      let strokes;
      try {
        strokes = paths.map(path => {
          const length = path.getTotalLength();
          if (!(length > 0 && Number.isFinite(length))) throw new Error("Empty stroke");
          const start = total;
          total += length;
          return { path, start, length };
        });
      } catch (_) { return; }
      scenes.push({scene, lock, strokes, total});
    });
    if (!scenes.length) return;
    const active = new Set();
    let frame = 0;
    function draw() {
      frame = 0;
      if (motion.matches) return;
      try {
        active.forEach(model => {
          const {scene, lock, strokes, total} = model;
          const rect = scene.getBoundingClientRect();
          const progress = progressAt(rect.top, rect.height - lock.offsetHeight, window.innerHeight);
          strokes.forEach(({path,start,length}) => {
            const remaining = strokeOffset(progress*total, start, length);
            path.style.strokeDasharray = String(length);
            path.style.strokeDashoffset = String(remaining);
            path.style.visibility = remaining >= length ? "hidden" : "";
          });
        });
      } catch (_) { disable(); }
    }
    function plan() { if (!frame && !motion.matches) frame = requestAnimationFrame(draw); }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const model = scenes.find(x => x.scene === entry.target);
        if (!model) return;
        if (entry.isIntersecting) active.add(model);
        else active.delete(model);
      });
      plan();
    }, {rootMargin: "110px"});
    function disable() {
      observer.disconnect();
      active.clear();
      if (frame) { cancelAnimationFrame(frame); frame = 0; }
      scenes.forEach(({scene,strokes}) => {
        scene.classList.remove("ink-ready");
        strokes.forEach(({path}) => {
          path.style.removeProperty("stroke-dasharray");
          path.style.removeProperty("stroke-dashoffset");
          path.style.removeProperty("visibility");
        });
      });
    }
    function sync() {
      if (motion.matches) { disable(); return; }
      scenes.forEach(model => {
        model.scene.classList.add("ink-ready");
        active.add(model);
        observer.observe(model.scene);
      });
      draw();
    }
    window.addEventListener("scroll", plan, {passive:true});
    window.addEventListener("resize", plan, {passive:true});
    motion.addEventListener("change", sync);
    sync();
  } catch (_) {
    document.querySelectorAll("[data-scroll-ink].ink-ready").forEach(scene => {
      scene.classList.remove("ink-ready");
      scene.querySelectorAll("[data-ink-stroke]").forEach(path => {
        path.style.removeProperty("stroke-dasharray");
        path.style.removeProperty("stroke-dashoffset");
        path.style.removeProperty("visibility");
      });
    });
  }
})();
