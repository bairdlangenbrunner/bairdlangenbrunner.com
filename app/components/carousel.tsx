"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CarouselItem = {
  /** looping, silent mp4 */
  video: string;
  /** still shown until the video loads */
  poster: string;
  /** read by screen readers */
  alt: string;
  /** shown under the carousel while this slide is on screen */
  caption?: string;
};

/**
 * A swipeable row of square looping videos, one at a time, like an Instagram post.
 * Swipe or scroll sideways, use the arrows, the dots, or the arrow keys.
 * The arrows and arrow keys loop: next on the last slide goes back to the first.
 * Only the slide on screen plays; the rest wait on their poster image.
 */
export default function Carousel({ items, label }: { items: CarouselItem[]; label: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const goTo = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return;
      // wrap around, so the last slide leads back to the first and vice versa.
      // a wrap jumps straight there instead of scrolling back past every slide.
      const wrapped = ((index % items.length) + items.length) % items.length;
      const wraps = wrapped !== index;
      track.scrollTo({ left: wrapped * track.clientWidth, behavior: wraps ? "instant" : "smooth" });
    },
    [items.length]
  );

  // people who ask for less motion get still posters until they press play
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);

  // the slide nearest the left edge of the track is the current one
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      if (track.clientWidth === 0) return;
      setActive(Math.round(track.scrollLeft / track.clientWidth));
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, []);

  // play only the current slide, and only while the carousel is on screen
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const videos = Array.from(track.querySelectorAll("video"));
    let onScreen = true;

    const sync = () => {
      videos.forEach((video, i) => {
        if (i === active && onScreen && !paused) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      },
      { threshold: 0.25 }
    );
    observer.observe(track);
    sync();
    return () => observer.disconnect();
  }, [active, paused]);

  return (
    <figure className="carousel image-widths mx-auto" aria-roledescription="carousel" aria-label={label}>
      <div className="carousel-frame">
        <div
          ref={trackRef}
          className="carousel-track"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              goTo(active + 1);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              goTo(active - 1);
            }
          }}
        >
          {items.map((item, i) => (
            <div
              key={item.video}
              className="carousel-slide"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${items.length}`}
            >
              <video
                src={item.video}
                poster={item.poster}
                aria-label={item.alt}
                muted
                loop
                playsInline
                // load the current slide and its neighbors; the rest wait
                preload={Math.abs(i - active) <= 1 ? "auto" : "none"}
                onClick={() => setPaused((p) => !p)}
              />
            </div>
          ))}
        </div>

        <span className="carousel-count" aria-hidden="true">
          {active + 1}/{items.length}
        </span>

        {items.length > 1 && (
          <button
            type="button"
            className="carousel-arrow carousel-arrow-prev"
            onClick={() => goTo(active - 1)}
            aria-label="previous map"
          >
            ‹
          </button>
        )}
        {items.length > 1 && (
          <button
            type="button"
            className="carousel-arrow carousel-arrow-next"
            onClick={() => goTo(active + 1)}
            aria-label="next map"
          >
            ›
          </button>
        )}
      </div>

      {items[active]?.caption && (
        <figcaption className="carousel-caption" aria-live="polite">
          {items[active].caption}
        </figcaption>
      )}

      <div className="carousel-dots">
        {items.map((item, i) => (
          <button
            key={item.video}
            type="button"
            className={i === active ? "carousel-dot carousel-dot-active" : "carousel-dot"}
            onClick={() => goTo(i)}
            aria-label={`go to map ${i + 1}`}
            aria-current={i === active ? "true" : undefined}
          />
        ))}
      </div>
    </figure>
  );
}
