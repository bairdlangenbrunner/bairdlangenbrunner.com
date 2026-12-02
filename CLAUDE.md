# bairdlangenbrunner.com

## Layout

The text column, page titles, images and the landing map all share one max width, `--column` in `app/globals.css` (600px, about 75 characters a line at 16px). Don't go much wider: past about 75 characters, long paragraphs get hard to read.

## Fonts

Open Sans for the site, Roboto Mono for small labels and captions, and Domine (serif, the old site's article font) for the body text of notes posts only. Domine applies to direct-child paragraphs and list items of `.post-body` (the wrapper in `app/notes/(posts)/layout.tsx`), so post headings and figure captions keep their own fonts. Post body text is 16px with 1.45 line spacing; the about and projects pages use the same size and spacing (`.page-text`) but stay in Open Sans.

## Post images

- Post media (images, svgs, videos) lives in `public/notes/<slug>/`, named after the post's URL, and is referenced by its public path (`/notes/<slug>/file.jpg`). Don't colocate media in the post folder.
- **Graphics that follow light/dark mode get no outline.** That means svgs drawn in the page's colors: live D3 graphics using `var(--ink)` (like `HomolosineLoader`), or a one-color svg file shown through `ThemedSvg` (`app/components/themed-svg.tsx`), which fills it with `--ink`.
- **Every other image gets the green outline:** photos, scans, figures, screenshots, videos, and any svg with fixed colors. Add `outlined-image` to its className. The outline is the `--image-outline` variable in `app/globals.css` (2px, `--lime-700`); the carousel frame uses it too, so change it there only. On phones (under 640px), post graphics run edge to edge inside the page frame and outlined ones drop their left and right lines, since the frame already draws them.
