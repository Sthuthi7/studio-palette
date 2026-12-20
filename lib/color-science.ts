export type RGB = {
  r: number;
  g: number;
  b: number;
};

export type HSL = {
  h: number;
  s: number;
  l: number;
};

export type Lab = {
  l: number;
  a: number;
  b: number;
};

export type Oklab = {
  l: number;
  a: number;
  b: number;
};

export type PaintIngredient = {
  id: string;
  name: string;
  hex: string;
  quantity: number;
};

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function hexToRgb(hex: string): RGB {
  const normalized = hex.replace('#', '').trim();
  const safe = normalized.length === 3 ? normalized.split('').map((char) => char + char).join('') : normalized;

  if (!/^[0-9a-fA-F]{6}$/.test(safe)) {
    return { r: 0, g: 0, b: 0 };
  }

  const int = Number.parseInt(safe, 16);
  return {
    r: (int >> 16) & 255,
    g: (int >> 8) & 255,
    b: int & 255,
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (component: number) => clamp(Math.round(component), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;

  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const lightness = (max + min) / 2;

  let hue = 0;
  let saturation = 0;

  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));

    switch (max) {
      case red:
        hue = ((green - blue) / delta) % 6;
        break;
      case green:
        hue = (blue - red) / delta + 2;
        break;
      default:
        hue = (red - green) / delta + 4;
    }

    hue *= 60;
    if (hue < 0) hue += 360;
  }

  return {
    h: Math.round(hue),
    s: Math.round(saturation * 100),
    l: Math.round(lightness * 100),
  };
}

export function hslToRgb(h: number, s: number, l: number): RGB {
  const hue = ((h % 360) + 360) % 360;
  const saturation = clamp(s, 0, 100) / 100;
  const lightness = clamp(l, 0, 100) / 100;

  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const match = lightness - chroma / 2;

  let red = 0;
  let green = 0;
  let blue = 0;

  if (hue >= 0 && hue < 60) {
    red = chroma; green = x; blue = 0;
  } else if (hue >= 60 && hue < 120) {
    red = x; green = chroma; blue = 0;
  } else if (hue >= 120 && hue < 180) {
    red = 0; green = chroma; blue = x;
  } else if (hue >= 180 && hue < 240) {
    red = 0; green = x; blue = chroma;
  } else if (hue >= 240 && hue < 300) {
    red = x; green = 0; blue = chroma;
  } else {
    red = chroma; green = 0; blue = x;
  }

  return {
    r: Math.round((red + match) * 255),
    g: Math.round((green + match) * 255),
    b: Math.round((blue + match) * 255),
  };
}

export function rgbToXyz({ r, g, b }: RGB) {
  const red = srgbToLinear(r);
  const green = srgbToLinear(g);
  const blue = srgbToLinear(b);

  // Scaled to 0-100 so it matches the D65 reference white used in xyzToLab.
  return {
    x: (red * 0.4124 + green * 0.3576 + blue * 0.1805) * 100,
    y: (red * 0.2126 + green * 0.7152 + blue * 0.0722) * 100,
    z: (red * 0.0193 + green * 0.1192 + blue * 0.9505) * 100,
  };
}

export function xyzToLab({ x, y, z }: { x: number; y: number; z: number }): Lab {
  const normalize = (value: number, reference: number) => {
    const scaled = value / reference;
    return scaled > 0.008856 ? Math.cbrt(scaled) : (903.3 * scaled + 16) / 116;
  };

  const fx = normalize(x, 95.047);
  const fy = normalize(y, 100);
  const fz = normalize(z, 108.883);

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

export function rgbToLab(rgb: RGB): Lab {
  return xyzToLab(rgbToXyz(rgb));
}

export function rgbToOklab({ r, g, b }: RGB): Oklab {
  const red = srgbToLinear(r);
  const green = srgbToLinear(g);
  const blue = srgbToLinear(b);

  const l = 0.4122214708 * red + 0.5363325363 * green + 0.0516466692 * blue;
  const m = 0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue;
  const s = 0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue;

  const lRoot = Math.cbrt(l);
  const mRoot = Math.cbrt(m);
  const sRoot = Math.cbrt(s);

  return {
    l: 0.2104542553 * lRoot + 0.793617785 * mRoot - 0.0040720468 * sRoot,
    a: 1.9779984951 * lRoot - 2.428592205 * mRoot + 0.4505937099 * sRoot,
    b: 0.0259040371 * lRoot + 0.7827717662 * mRoot - 0.808675766 * sRoot,
  };
}

export function oklabToRgb({ l, a, b }: Oklab): RGB {
  const lRoot = l + 0.3963377774 * a + 0.2158037573 * b;
  const mRoot = l - 0.1055613458 * a - 0.0638541728 * b;
  const sRoot = l - 0.0894841775 * a - 1.291485548 * b;

  const lPow = lRoot ** 3;
  const mPow = mRoot ** 3;
  const sPow = sRoot ** 3;

  const red = 4.0767416621 * lPow - 3.3077115913 * mPow + 0.2309699292 * sPow;
  const green = -1.2684380046 * lPow + 2.6097574011 * mPow - 0.3413193965 * sPow;
  const blue = -0.0041960863 * lPow - 0.7034186147 * mPow + 1.707614701 * sPow;

  return {
    r: clamp(Math.round(linearToSrgb(red) * 255), 0, 255),
    g: clamp(Math.round(linearToSrgb(green) * 255), 0, 255),
    b: clamp(Math.round(linearToSrgb(blue) * 255), 0, 255),
  };
}

export function deltaE2000(colourA: Lab, colourB: Lab): number {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;
  const pow7 = (value: number) => value ** 7;

  const c1 = Math.hypot(colourA.a, colourA.b);
  const c2 = Math.hypot(colourB.a, colourB.b);
  const cBar = (c1 + c2) / 2;
  const g = 0.5 * (1 - Math.sqrt(pow7(cBar) / (pow7(cBar) + pow7(25))));

  const a1 = (1 + g) * colourA.a;
  const a2 = (1 + g) * colourB.a;
  const c1p = Math.hypot(a1, colourA.b);
  const c2p = Math.hypot(a2, colourB.b);

  const hue = (b: number, a: number) => {
    if (a === 0 && b === 0) return 0;
    const h = Math.atan2(b, a) * deg;
    return h < 0 ? h + 360 : h;
  };
  const h1p = hue(colourA.b, a1);
  const h2p = hue(colourB.b, a2);

  const chromaProduct = c1p * c2p;

  const dLp = colourB.l - colourA.l;
  const dCp = c2p - c1p;

  let dhp = 0;
  if (chromaProduct !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(chromaProduct) * Math.sin((dhp * rad) / 2);

  const lBarP = (colourA.l + colourB.l) / 2;
  const cBarP = (c1p + c2p) / 2;

  let hBarP = h1p + h2p;
  if (chromaProduct !== 0) {
    if (Math.abs(h1p - h2p) <= 180) hBarP /= 2;
    else if (h1p + h2p < 360) hBarP = (hBarP + 360) / 2;
    else hBarP = (hBarP - 360) / 2;
  }

  const t =
    1 -
    0.17 * Math.cos((hBarP - 30) * rad) +
    0.24 * Math.cos(2 * hBarP * rad) +
    0.32 * Math.cos((3 * hBarP + 6) * rad) -
    0.2 * Math.cos((4 * hBarP - 63) * rad);

  const dTheta = 30 * Math.exp(-(((hBarP - 275) / 25) ** 2));
  const rc = 2 * Math.sqrt(pow7(cBarP) / (pow7(cBarP) + pow7(25)));
  const rt = -Math.sin(2 * dTheta * rad) * rc;

  const sl = 1 + (0.015 * (lBarP - 50) ** 2) / Math.sqrt(20 + (lBarP - 50) ** 2);
  const sc = 1 + 0.045 * cBarP;
  const sh = 1 + 0.015 * cBarP * t;

  const termL = dLp / sl;
  const termC = dCp / sc;
  const termH = dHp / sh;

  return Math.sqrt(termL ** 2 + termC ** 2 + termH ** 2 + rt * termC * termH);
}

export function sampleAverageColorFromImageData(imageData: ImageData, x: number, y: number, radius = 1): RGB | null {
  const width = imageData.width;
  const height = imageData.height;

  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x >= width || y >= height) {
    return null;
  }

  const startX = Math.max(0, Math.floor(x) - radius);
  const startY = Math.max(0, Math.floor(y) - radius);
  const endX = Math.min(width - 1, Math.floor(x) + radius);
  const endY = Math.min(height - 1, Math.floor(y) + radius);

  let totalRed = 0;
  let totalGreen = 0;
  let totalBlue = 0;
  let count = 0;

  for (let py = startY; py <= endY; py += 1) {
    for (let px = startX; px <= endX; px += 1) {
      const index = (py * width + px) * 4;
      const alpha = imageData.data[index + 3];

      if (alpha === 0) {
        continue;
      }

      totalRed += imageData.data[index];
      totalGreen += imageData.data[index + 1];
      totalBlue += imageData.data[index + 2];
      count += 1;
    }
  }

  if (count === 0) {
    return null;
  }

  return {
    r: Math.round(totalRed / count),
    g: Math.round(totalGreen / count),
    b: Math.round(totalBlue / count),
  };
}

export type PaletteSwatch = { hex: string; rgb: RGB; label: string; share: number };

function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Extracts the dominant colours of an image with k-means clustering in Oklab
 * (so clusters follow perceived difference). Swatches are sorted by how much
 * of the image they cover, and `share` is that coverage (0-1).
 */
export function buildPaletteFromImageData(imageData: ImageData, size = 5): PaletteSwatch[] {
  const stride = Math.max(1, Math.ceil(Math.sqrt((imageData.width * imageData.height) / 4000)));
  const samples: RGB[] = [];

  for (let y = 0; y < imageData.height; y += stride) {
    for (let x = 0; x < imageData.width; x += stride) {
      const index = (y * imageData.width + x) * 4;
      if (imageData.data[index + 3] < 16) continue;
      samples.push({ r: imageData.data[index], g: imageData.data[index + 1], b: imageData.data[index + 2] });
    }
  }

  if (samples.length === 0) {
    return ["#D9B899", "#A76A4F", "#6B8DA8", "#5E7F5E", "#72614F"].slice(0, size).map((hex) => {
      const rgb = hexToRgb(hex);
      return { hex, rgb, label: getColorName(hex), share: 1 / size };
    });
  }

  const points = samples.map((rgb) => rgbToOklab(rgb));
  const count = points.length;
  const clusterCount = Math.max(1, Math.min(size, count));
  const random = createSeededRandom(1337);
  const distance = (p: Oklab, c: Oklab) => (p.l - c.l) ** 2 + (p.a - c.a) ** 2 + (p.b - c.b) ** 2;

  // k-means++ seeding (deterministic, so the same image always gives the same palette)
  const centers: Oklab[] = [{ ...points[Math.floor(random() * count)] }];
  const nearest = points.map((point) => distance(point, centers[0]));
  while (centers.length < clusterCount) {
    const total = nearest.reduce((sum, value) => sum + value, 0);
    if (total <= 1e-9) break;
    let pick = random() * total;
    let chosen = count - 1;
    for (let index = 0; index < count; index += 1) {
      pick -= nearest[index];
      if (pick <= 0) {
        chosen = index;
        break;
      }
    }
    centers.push({ ...points[chosen] });
    const newest = centers[centers.length - 1];
    for (let index = 0; index < count; index += 1) {
      nearest[index] = Math.min(nearest[index], distance(points[index], newest));
    }
  }

  const assignment = new Array<number>(count).fill(0);
  for (let iteration = 0; iteration < 12; iteration += 1) {
    const sums = centers.map(() => ({ n: 0, l: 0, a: 0, b: 0 }));

    for (let index = 0; index < count; index += 1) {
      let best = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      for (let c = 0; c < centers.length; c += 1) {
        const d = distance(points[index], centers[c]);
        if (d < bestDistance) {
          bestDistance = d;
          best = c;
        }
      }
      assignment[index] = best;
      sums[best].n += 1;
      sums[best].l += points[index].l;
      sums[best].a += points[index].a;
      sums[best].b += points[index].b;
    }

    sums.forEach((sum, c) => {
      if (sum.n > 0) centers[c] = { l: sum.l / sum.n, a: sum.a / sum.n, b: sum.b / sum.n };
    });
  }

  const clusters = centers.map(() => ({ n: 0, r: 0, g: 0, b: 0 }));
  samples.forEach((rgb, index) => {
    const cluster = clusters[assignment[index]];
    cluster.n += 1;
    cluster.r += rgb.r;
    cluster.g += rgb.g;
    cluster.b += rgb.b;
  });

  return clusters
    .filter((cluster) => cluster.n > 0)
    .sort((left, right) => right.n - left.n)
    .map((cluster) => {
      const rgb = { r: Math.round(cluster.r / cluster.n), g: Math.round(cluster.g / cluster.n), b: Math.round(cluster.b / cluster.n) };
      const hex = rgbToHex(rgb);
      return { hex, rgb, label: getColorName(hex), share: cluster.n / count };
    });
}

export function getColorName(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const brightness = (red + green + blue) / 3;

  const map = [
    { name: 'Warm White', hex: '#F7F0E8' },
    { name: 'Cream', hex: '#D8B891' },
    { name: 'Terracotta', hex: '#B86B4D' },
    { name: 'Burnt Sienna', hex: '#A85535' },
    { name: 'Mud Brown', hex: '#6A4E3D' },
    { name: 'Forest Green', hex: '#4F6F52' },
    { name: 'Olive', hex: '#7E7A47' },
    { name: 'Indigo', hex: '#4C5A7B' },
    { name: 'Sky Blue', hex: '#8FB2D8' },
    { name: 'Soft Rose', hex: '#D39AA0' },
    { name: 'Stone Grey', hex: '#8B8B8B' },
    { name: 'Charcoal', hex: '#333333' },
  ];

  let closestName = 'Neutral Tone';
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const candidate of map) {
    const candidateRgb = hexToRgb(candidate.hex);
    const distance = Math.sqrt(
      (r - candidateRgb.r) ** 2 +
      (g - candidateRgb.g) ** 2 +
      (b - candidateRgb.b) ** 2,
    );

    if (distance < bestDistance) {
      bestDistance = distance;
      closestName = candidate.name;
    }
  }

  if (brightness > 0.85) return 'Light Neutral';
  if (brightness < 0.18) return 'Deep Shade';

  return closestName;
}

export function getContrastColor(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.6 ? '#1C1C1C' : '#F6F2EC';
}

export function srgbToLinear(value: number): number {
  const normalized = value / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

/** Linear light (0-1) to gamma-encoded sRGB (0-1, clamped). Multiply by 255 for an 8-bit value. */
export function linearToSrgb(value: number): number {
  const clamped = clamp(value, 0, 1);
  return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055;
}

/**
 * Quick additive mix of paints by quantity, done in linear light.
 * This is the simple "Quick" mode: it does not model pigments (see paint-spectral.ts).
 */
export function mixPaints(ingredients: { hex: string; quantity: number }[]) {
  const total = ingredients.reduce((sum, ingredient) => sum + Math.max(ingredient.quantity, 0), 0);

  if (!total) {
    return { hex: '#E9DED0', rgb: { r: 233, g: 222, b: 208 }, breakdown: [] as { hex: string; quantity: number; proportion: number }[] };
  }

  const linear = { r: 0, g: 0, b: 0 };
  const breakdown = ingredients.map((ingredient) => {
    const proportion = Math.max(ingredient.quantity, 0) / total;
    const rgb = hexToRgb(ingredient.hex);
    linear.r += srgbToLinear(rgb.r) * proportion;
    linear.g += srgbToLinear(rgb.g) * proportion;
    linear.b += srgbToLinear(rgb.b) * proportion;
    return { ...ingredient, proportion };
  });

  const mixed = {
    r: Math.round(linearToSrgb(linear.r) * 255),
    g: Math.round(linearToSrgb(linear.g) * 255),
    b: Math.round(linearToSrgb(linear.b) * 255),
  };

  return { hex: rgbToHex(mixed), rgb: mixed, breakdown };
}
