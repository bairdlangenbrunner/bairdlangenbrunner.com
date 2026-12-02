/**
 * Draws a one-color svg in the page's text color, so it follows light/dark mode.
 * The svg file is used as a mask: its shapes show through, filled with --ink.
 * Graphics drawn this way need no outline (see CLAUDE.md).
 */
export default function ThemedSvg({
  src,
  width,
  height,
  alt,
  className = "",
}: {
  src: string;
  width: number;
  height: number;
  alt: string;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={alt}
      className={`themed-svg ${className}`}
      style={{
        aspectRatio: `${width} / ${height}`,
        WebkitMaskImage: `url(${src})`,
        maskImage: `url(${src})`,
      }}
    />
  );
}
