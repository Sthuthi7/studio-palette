# Studio Palette

A free, browser-based toolkit for traditional painters. Pick a colour from a reference photo and get the paints and proportions to mix it, or turn a photograph into simplified studies that are easier to paint from.

Everything runs locally in the browser. Photos are never uploaded to a server.

## Features

### Colour Studio (`/colour-studio`)

- **Pick a colour from an image.** Tap or click anywhere on an uploaded photo. You can sample a single pixel or average a small area (5×5 or 15×15) to smooth out noise.
- **Recipe finder.** For the picked colour, searches your paint box for the closest mixes (up to three paints) and shows:
  - exact percentages that always add up to 100%
  - an easy "parts" ratio for measuring at the palette (for example 4 : 1 : 1)
  - the predicted result next to the target, with a ΔE score and a plain-language label such as "Excellent match"
- **Paint box.** Switch paints on or off so recipes only use the tubes you own.
- **Virtual paint mixer.** Load a recipe, then adjust the quantities to see how the result changes. Compare the **Spectral** pigment model with a **Quick** RGB blend. You can also add custom paints.
- **Palette extractor.** Finds the dominant colours in a photo, ordered by how much of the image each covers.

### Reference Studio (`/reference-studio`)

Upload a photo and apply a filter that makes it easier to paint from, then download the result as a PNG.

| Painting preparation | Artistic transformations |
| --- | --- |
| Grayscale | Watercolor |
| Value Study | Oil Painting |
| Colour Blocking | Impressionist |
| Posterization | Pencil Sketch |
| Outline Extraction | Charcoal |
| Grid Overlay | Gouache |

Each filter has its own controls, such as tonal levels, colour count, edge sensitivity and grid size.

### Design: Aquarelle Wash

A light, airy look inspired by watercolour on cold-press paper: cool white paper, cobalt as the signature colour, and soft washes of rose, periwinkle and teal. The watercolour washes, paint dabs and logo are drawn as inline SVG (turbulence-warped edges, pigment pooling, paper grain), so they stay sharp at any size and need no image files. Cards use a double-line "sketch frame".

Design tokens live in `app/globals.css`; the watercolour pieces are in `components/watercolor.tsx`.

### Responsive design

Designed to work on phones, tablets and desktops: a hamburger menu on small screens, swipeable filter chips, and tap-sized controls.

## Getting started

### Requirements

- Node.js 22 or newer
- npm

### Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run the unit tests (Node's built-in test runner) |

## How the colour mixing works

Mixing paint is **subtractive**, so averaging RGB values gives the wrong answer (blue plus yellow would come out grey, not green). Studio Palette models pigments instead:

1. **Colour to spectrum.** Each paint's colour is converted into a smooth, physically valid reflectance spectrum (380–730 nm) that renders back to that exact colour under D65 daylight.
2. **Kubelka-Munk mixing.** Spectra are combined using absorption (K) and scattering (S), so white lightens and tints the way it does on a real palette, and a little dark paint goes a long way.
3. **Back to colour.** The mixed spectrum is rendered through CIE colour matching functions to sRGB.
4. **Recipe search.** Every single paint, pair and triple in the paint box is tried on a 5% grid, then the best candidates are fine-tuned to whole percentages. Candidates are scored with **CIEDE2000 (ΔE)**, with a small preference for simpler recipes.

| ΔE | Meaning |
| --- | --- |
| below 1 | Visually identical |
| 1 to 2.5 | Excellent match |
| 2.5 to 5 | Close match |
| 5 to 10 | Approximate match |
| above 10 | Rough starting point |

### Limitations

Paint spectra are **estimated from on-screen colours**, not measured from real pigments, and a screen colour does not identify a unique pigment. Treat recipes as a strong starting point and adjust on the palette. Real paint also varies by brand, pigment, medium and how thickly it is applied.

## Project structure

```
app/
  page.tsx                 Home page
  colour-studio/           Colour Studio route
  reference-studio/        Reference Studio route
  about/                   About page
  layout.tsx               Root layout, fonts, viewport
  globals.css              Global styles
components/
  app-shell.tsx            Header, footer and page frame
  mobile-nav.tsx           Hamburger menu for small screens
  watercolor.tsx           SVG watercolour washes, paint dabs and logo mark
  colour-studio.tsx        Colour picker, recipe finder, mixer, paint box
  reference-studio.tsx     Photo filters and previews
lib/
  color-science.ts         Colour conversions (sRGB, Lab, Oklab), CIEDE2000, palette extraction
  paint-spectral.ts        Spectrum estimation, Kubelka-Munk mixing, recipe search
  image-processing.ts      Image filters for Reference Studio
  color-science.test.ts    Unit tests
```

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router, Turbopack) and React 19
- TypeScript
- Tailwind CSS 4
- Inter, self-hosted through [Fontsource](https://fontsource.org), so builds never need to reach Google Fonts
- [lucide-react](https://lucide.dev) icons

## Testing

```bash
npm test
```

The tests cover the colour maths (including published CIEDE2000 reference values), palette extraction, spectral mixing behaviour, and the recipe search.

## Roadmap

- AI-assisted features, such as refining recipes or suggesting palettes from a reference
- Measured pigment data in place of estimated spectra
- Saving and sharing recipes and palettes

## Privacy

All image processing and colour calculations happen locally in your browser. No images are sent to external services.
