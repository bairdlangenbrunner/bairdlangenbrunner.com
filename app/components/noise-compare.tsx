"use client";

import { useEffect, useRef } from "react";
import { contours } from "d3-contour";
import { geoPath } from "d3-geo";
import { select } from "d3-selection";
import alea from "alea";
import { createNoise3D } from "simplex-noise";

/**
 * Perlin noise and simplex noise side by side, drawn as contour bands like a
 * topographic map and slowly sliced through time so they shift and swell.
 * Drawn in --ink, so it follows light/dark mode and needs no outline (see CLAUDE.md).
 */

const GRID = 64; // samples per side
const SPEED = 0.25; // noise units per second through time
const LEVELS = [-0.6, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.6];

// Ken Perlin's improved noise (2002), seeded so it matches between visits.
function createPerlin3D(random: () => number) {
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (t: number, a: number, b: number) => a + t * (b - a);
  const grad = (hash: number, x: number, y: number, z: number) => {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  };

  return (x: number, y: number, z: number) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    z -= Math.floor(z);
    const u = fade(x);
    const v = fade(y);
    const w = fade(z);
    const A = perm[X] + Y;
    const AA = perm[A] + Z;
    const AB = perm[A + 1] + Z;
    const B = perm[X + 1] + Y;
    const BA = perm[B] + Z;
    const BB = perm[B + 1] + Z;
    return lerp(
      w,
      lerp(
        v,
        lerp(u, grad(perm[AA], x, y, z), grad(perm[BA], x - 1, y, z)),
        lerp(u, grad(perm[AB], x, y - 1, z), grad(perm[BB], x - 1, y - 1, z))
      ),
      lerp(
        v,
        lerp(u, grad(perm[AA + 1], x, y, z - 1), grad(perm[BA + 1], x - 1, y, z - 1)),
        lerp(u, grad(perm[AB + 1], x, y - 1, z - 1), grad(perm[BB + 1], x - 1, y - 1, z - 1))
      )
    );
  };
}

// The two noises differ in bump size and in how far their values usually swing,
// so each panel gets its own zoom and stretch to make them look comparable.

const panels = [
  { key: "perlin", label: "Perlin noise", noise: createPerlin3D(alea("oozy-perlin")), scale: 4, stretch: 1.6 },
  { key: "simplex", label: "simplex noise", noise: createNoise3D(alea("oozy-simplex")), scale: 3, stretch: 1 },
];

export default function NoiseCompare() {
  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);

  useEffect(() => {
    const path = geoPath(); // null projection: grid coordinates are drawn as-is
    const generator = contours().size([GRID, GRID]).thresholds(LEVELS);
    const values = new Float64Array(GRID * GRID);

    const draw = (t: number) => {
      panels.forEach((panel, i) => {
        const svg = svgRefs.current[i];
        if (!svg) return;
        for (let y = 0; y < GRID; y++) {
          for (let x = 0; x < GRID; x++) {
            values[y * GRID + x] =
              panel.noise((x / GRID) * panel.scale, (y / GRID) * panel.scale, t) * panel.stretch;
          }
        }
        select(svg)
          .selectAll("path")
          .data(generator(Array.from(values)))
          .join("path")
          .attr("d", (d) => path(d))
          .attr("fill", "var(--ink)")
          // the bands are nested, so each level's light fill stacks into darker peaks
          .attr("fill-opacity", 0.09)
          .attr("stroke", "var(--ink)")
          .attr("stroke-width", 0.12)
          .attr("stroke-opacity", 0.7);
      });
    };

    draw(0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let onScreen = false;
    let time = 0;
    let last = 0;
    const tick = (now: number) => {
      // same clock idea as the maps: advance by real time, capped, and skip hidden time
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      time += dt * SPEED;
      draw(time);
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (raf || !onScreen || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
    });
    const first = svgRefs.current[0];
    if (first?.parentElement?.parentElement) observer.observe(first.parentElement.parentElement);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div className="noise-compare image-widths mx-auto">
      {panels.map((panel, i) => (
        <div key={panel.key} className="noise-panel">
          <svg
            ref={(el) => {
              svgRefs.current[i] = el;
            }}
            viewBox={`0 0 ${GRID} ${GRID}`}
            preserveAspectRatio="none"
            role="img"
            aria-label={`${panel.label}, drawn as slowly shifting contour bands`}
          />
          <span className="noise-label">{panel.label}</span>
        </div>
      ))}
    </div>
  );
}
