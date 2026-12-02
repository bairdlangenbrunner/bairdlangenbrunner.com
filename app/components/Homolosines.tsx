"use client";

import { useEffect, useRef, useCallback, useId } from "react";
import * as d3 from "d3-geo";
import { select } from "d3-selection";
import * as topojson from "topojson-client";
import { projections } from "@/lib/projections";
import { defaultWander, getWanderRotation, RotationSpring, setWanderSeed } from "@/lib/wander";
import landTopo from "world-atlas/land-110m.json";

const worldLand = topojson.feature(landTopo, landTopo.objects.land);
const randomIndex = Math.floor(Math.random() * projections.length);

// Fresh seed per page load, so each visit wanders differently.
setWanderSeed(Math.floor(Math.random() * 1e9));

// Cap on one frame's time step, so a long frame can't jump the map ahead.
const MAX_FRAME_DT = 0.1;

// Width over height of the map.
const MAP_ASPECT = 2.216;

// On phones the map is turned 90 degrees counter-clockwise so it fills the tall screen,
// unless turnOnPhone is false (as inside a post). Returns the size the map is drawn at before the turn, and sizes the container to match.
function layoutMap(container: HTMLDivElement, svg: SVGSVGElement, turnOnPhone: boolean) {
  const phone = turnOnPhone && window.matchMedia("(max-width: 639px)").matches;
  if (!phone) {
    container.style.height = "";
    container.style.position = "";
    svg.style.position = "";
    svg.style.left = "";
    svg.style.top = "";
    svg.style.transform = "";
    const w = container.clientWidth;
    return { w, h: w / MAP_ASPECT };
  }
  const colWidth = container.clientWidth;
  const boxHeight = Math.min(colWidth * MAP_ASPECT, window.innerHeight * 0.62);
  const w = boxHeight;
  const h = w / MAP_ASPECT;
  container.style.height = `${boxHeight}px`;
  container.style.position = "relative";
  svg.style.position = "absolute";
  svg.style.left = "50%";
  svg.style.top = "50%";
  svg.style.transform = "translate(-50%, -50%) rotate(-90deg)";
  return { w, h };
}

export default function Homolosines({ turnOnPhone = true }: { turnOnPhone?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const projRef = useRef<any>(null);
  const pathRef = useRef<any>(null);
  const rafRef = useRef<number>(0);
  const initializedRef = useRef(false);
  const clipId = useId();
  const clipIdSafe = clipId.replace(/:/g, "-");

  const updatePaths = useCallback(() => {
    const svg = svgRef.current;
    const proj = projRef.current;
    const path = pathRef.current;
    if (!svg || !proj || !path) return;

    const root = select(svg);
    const projDef = projections[randomIndex];
    const fitObject = projDef.conic
      ? d3.geoGraticule().extent([[-180, -80], [180, 84]]).outline()
      : { type: "Sphere" } as any;

    const outlinePath = projDef.conic
      ? path(fitObject) ?? ""
      : path({ type: "Sphere" } as any) ?? "";

    root.select(`#${clipIdSafe} path`).attr("d", outlinePath);
    root.select(".outline-path").attr("d", outlinePath);
    root.select(".graticule-path").attr("d", path(d3.geoGraticule().step([20, 20])()));
    root.select(".land-path").attr("d", path(worldLand));
  }, [clipIdSafe]);

  const resizeMap = useCallback(() => {
    const svg = svgRef.current;
    const container = containerRef.current;
    if (!svg || !container) return;

    const { w, h } = layoutMap(container, svg, turnOnPhone);

    select(svg)
      .attr("width", w)
      .attr("height", h)
      .attr("viewBox", `0 0 ${w} ${h}`)
      .style("display", "block")
      .style("overflow", "hidden");

    const projDef = projections[randomIndex];
    const proj = projDef.fn();

    if (projRef.current) {
      proj.rotate(projRef.current.rotate());
    }

    const fitObject = projDef.conic
      ? d3.geoGraticule().extent([[-180, -80], [180, 84]]).outline()
      : { type: "Sphere" } as any;

    const margin = 4;
    proj.fitExtent(
      [[margin, margin], [w - margin, h - margin]],
      fitObject
    );

    projRef.current = proj;
    pathRef.current = d3.geoPath(proj);

    updatePaths();
  }, [updatePaths, turnOnPhone]);

  const initSVG = useCallback(() => {
    const svg = svgRef.current;
    const container = containerRef.current;
    if (!svg || !container) return;

    const { w, h } = layoutMap(container, svg, turnOnPhone);

    const root = select(svg);
    root.selectAll("*").remove();

    select(svg)
      .attr("width", w)
      .attr("height", h)
      .attr("viewBox", `0 0 ${w} ${h}`)
      .style("display", "block")
      .style("overflow", "hidden");

    const projDef = projections[randomIndex];
    const proj = projDef.fn();

    const fitObject = projDef.conic
      ? d3.geoGraticule().extent([[-180, -80], [180, 84]]).outline()
      : { type: "Sphere" } as any;

    const margin = 4;
    proj.fitExtent(
      [[margin, margin], [w - margin, h - margin]],
      fitObject
    );

    projRef.current = proj;
    const path = d3.geoPath(proj);
    pathRef.current = path;

    const outlinePath = projDef.conic
      ? path(fitObject) ?? ""
      : path({ type: "Sphere" } as any) ?? "";

    const defs = root.append("defs");
    const clip = defs.append("clipPath").attr("id", clipIdSafe);
    clip.append("path").attr("d", outlinePath);

    root
      .append("path")
      .attr("class", "outline-path")
      .attr("d", outlinePath)
      .attr("fill", "none")
      .attr("stroke", "var(--ink)")
      .attr("stroke-width", 1);

    const clipped = root.append("g").attr("clip-path", `url(#${clipIdSafe})`);

    clipped
      .append("path")
      .attr("class", "graticule-path")
      .datum(d3.geoGraticule().step([20, 20])())
      .attr("d", path)
      .attr("fill", "none")
      .attr("stroke", "var(--ink)")
      .attr("stroke-width", 1);

    clipped
      .append("path")
      .attr("class", "land-path")
      .datum(worldLand)
      .attr("d", path)
      .attr("fill", "var(--ink)")
      .attr("stroke", "none");

    initializedRef.current = true;
  }, [clipIdSafe, turnOnPhone]);

  // Initial render
  useEffect(() => {
    initSVG();
  }, [initSVG]);

  // Animate (pauses when tab is hidden)
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    let running = true;
    let time = 0;
    let lastFrame = 0;
    const spring = new RotationSpring();

    const animate = (timestamp: number) => {
      if (!running) return;
      const dt = lastFrame
        ? Math.min(Math.max((timestamp - lastFrame) / 1000, 0), MAX_FRAME_DT)
        : 0;
      lastFrame = timestamp;
      time += dt;

      const proj = projRef.current;
      if (proj) {
        const target = getWanderRotation(time, defaultWander);
        const [lon, lat] = spring.step(target, dt, defaultWander.rotationSmoothing);
        const [, , gamma] = proj.rotate();
        proj.rotate([lon, lat, gamma]);
        updatePaths();
      }
      rafRef.current = requestAnimationFrame(animate);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafRef.current);
      } else {
        // Resume where it left off rather than counting the hidden time.
        lastFrame = 0;
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      running = false;
      cancelAnimationFrame(rafRef.current);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [updatePaths]);

  // Re-fit on resize (debounced, no DOM rebuild)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let resizeRaf = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (initializedRef.current) {
          resizeMap();
        }
      });
    });
    observer.observe(container);
    return () => {
      cancelAnimationFrame(resizeRaf);
      observer.disconnect();
    };
  }, [resizeMap]);

  return (
    <div className="homolosine-div" ref={containerRef}>
      <svg ref={svgRef} role="img" aria-label="Animated world map projection" />
    </div>
  );
}
