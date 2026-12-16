"use client";

import { useEffect, useRef } from "react";

type Props = { photos: [string, string][] };

// Tira de fotos que avanza sola y también se puede deslizar con el dedo o arrastrar.
// Se repite la lista dos veces para que el giro sea infinito sin saltos visibles.
export default function Gallery({ photos }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const SPEED = 0.035; // px por ms (~35 px/seg)
    let pos = el.scrollLeft;
    let last = performance.now();
    let paused = false;
    let visible = true;
    let resume: number | undefined;
    let raf = 0;
    let down = false;
    let lastX = 0;

    const half = () => el.scrollWidth / 2;
    const wrap = () => {
      const h = half();
      if (h <= 0) return;
      if (el.scrollLeft >= h) el.scrollLeft -= h;
      else if (el.scrollLeft <= 0) el.scrollLeft += h;
    };

    const tick = (t: number) => {
      const dt = Math.max(0, Math.min(t - last, 64));
      last = t;
      if (!paused && visible && !down) {
        pos += SPEED * dt;
        const h = half();
        if (h > 0 && pos >= h) pos -= h;
        el.scrollLeft = pos;
      }
      raf = requestAnimationFrame(tick);
    };

    const pause = () => {
      paused = true;
      window.clearTimeout(resume);
    };
    const resumeLater = (ms = 2500) => {
      window.clearTimeout(resume);
      resume = window.setTimeout(() => {
        pos = el.scrollLeft;
        paused = false;
      }, ms);
    };

    // Cuando la persona desliza, se sigue su movimiento y se mantiene el giro infinito
    const onScroll = () => {
      if (!paused && !down) return;
      wrap();
      pos = el.scrollLeft;
    };

    // Arrastrar con el mouse en compu (en celular el dedo ya desliza de forma nativa)
    const onPointerDown = (e: PointerEvent) => {
      pause();
      if (e.pointerType !== "mouse") return;
      down = true;
      lastX = e.clientX;
      el.classList.add("dragging");
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!down) return;
      el.scrollLeft -= e.clientX - lastX;
      lastX = e.clientX;
      wrap();
      pos = el.scrollLeft;
    };
    const onPointerUp = () => {
      if (down) {
        down = false;
        el.classList.remove("dragging");
      }
      resumeLater();
    };
    const onEnter = (e: PointerEvent) => e.pointerType === "mouse" && pause();
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") onPointerUp();
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = performance.now();
    });
    io.observe(el);

    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("touchstart", pause, { passive: true });
    el.addEventListener("touchend", () => resumeLater(), { passive: true });
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resume);
      io.disconnect();
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  return (
    <div className="marquee" ref={ref}>
      <ul className="marquee-track">
        {[...photos, ...photos].map(([f, alt], i) => (
          <li key={i} aria-hidden={i >= photos.length || undefined}>
            <img
              src={`/fotos/g-${f}.webp`}
              alt={i < photos.length ? alt : ""}
              width={480}
              height={640}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
