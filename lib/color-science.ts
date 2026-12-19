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

  return {
    x: red * 0.4124 + green * 0.3576 + blue * 0.1805,
    y: red * 0.2126 + green * 0.7152 + blue * 0.0722,
    z: red * 0.0193 + green * 0.1192 + blue * 0.9505,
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
  const degToRad = Math.PI / 180;
  const lMean = (colourA.l + colourB.l) / 2;
  const c1 = Math.hypot(colourA.a, colourA.b);
  const c2 = Math.hypot(colourB.a, colourB.b);
  const cMean = (c1 + c2) / 2;

  const g = 0.5 * (1 - Math.sqrt((cMean ** 7) / ((cMean ** 7) + 25 ** 7)));
  const a1Prime = (1 + g) * colourA.a;
  const a2Prime = (1 + g) * colourB.a;
  const c1Prime = Math.hypot(a1Prime, colourA.b);
  const c2Prime = Math.hypot(a2Prime, colourB.b);

  const h1Prime = c1Prime === 0 ? 0 : (Math.atan2(colourA.b, a1Prime) * 180 / Math.PI + 360) % 360;
  const h2Prime = c2Prime === 0 ? 0 : (Math.atan2(colourB.b, a2Prime) * 180 / Math.PI + 360) % 360;

  const hDiff = Math.abs(h2Prime - h1Prime);
  const deltaHPrime =
    hDiff <= 180
      ? h2Prime - h1Prime
      : h2Prime <= h1Prime
        ? h2Prime - h1Prime + 360
        : h2Prime - h1Prime - 360;

  const deltaLP = colourB.l - colourA.l;
  const deltaCP = c2Prime - c1Prime;
  const deltaHP = 2 * Math.sqrt(c1Prime * c2Prime) * Math.sin((deltaHPrime * degToRad) / 2);

  const hMeanPrime =
    (Math.abs(h1Prime - h2Prime) > 180)
      ? (h1Prime + h2Prime + 360) / 2
      : (h1Prime + h2Prime) / 2;

  const t = 1
    - 0.17 * Math.cos((hMeanPrime - 30) * degToRad)
    + 0.24 * Math.cos(2 * hMeanPrime * degToRad)
    + 0.32 * Math.cos((3 * hMeanPrime + 6) * degToRad)
    - 0.2 * Math.cos((4 * hMeanPrime - 63) * degToRad);

  const deltaTheta = 30 * Math.exp(-(((hMeanPrime - 275) / 25) ** 2));
  const rt = -2 * Math.sqrt((cMean ** 7) / ((cMean ** 7) + 25 ** 7)) * Math.sin(2 * deltaTheta * degToRad);

  const sl = 1 + ((0.015 * (lMean - 50) ** 2) / Math.sqrt(20 + (lMean - 50) ** 2));
  const sc = 1 + 0.045 * cMean;
  const sh = 1 + 0.015 * cMean * t;

  const deltaL = deltaLP / sl;
  const deltaC = deltaCP / sc;
  const deltaH = deltaHP / sh;

  return Math.sqrt(deltaL ** 2 + deltaC ** 2 + deltaH ** 2 + rt * deltaC * deltaH);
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

export function buildPaletteFromImageData(imageData: ImageData, size = 5): Array<{ hex: string; rgb: RGB; label: string }> {
  const pixels: RGB[] = [];
  const sampleStride = Math.max(1, Math.round(Math.sqrt((imageData.width * imageData.height) / 150)));

  for (let y = 0; y < imageData.height; y += sampleStride) {
    for (let x = 0; x < imageData.width; x += sampleStride) {
      const index = (y * imageData.width + x) * 4;
      const alpha = imageData.data[index + 3];

      if (alpha === 0) {
        continue;
      }

      const rgb = {
        r: imageData.data[index],
        g: imageData.data[index + 1],
        b: imageData.data[index + 2],
      };

      const brightness = (rgb.r + rgb.g + rgb.b) / 3;
      if (brightness > 8 && brightness < 250) {
        pixels.push(rgb);
      }
    }
  }

  if (pixels.length === 0) {
    return Array.from({ length: size }, (_, index) => {
      const fallback = ["#D9B899", "#A76A4F", "#6B8DA8", "#5E7F5E", "#72614F"][index] ?? "#D9B899";
      const rgb = hexToRgb(fallback);
      return { hex: rgbToHex(rgb), rgb, label: getColorName(rgbToHex(rgb)) };
    });
  }

  const centroids: RGB[] = [pixels[0]];
  for (const pixel of pixels.slice(1)) {
    if (centroids.every((centroid) => Math.hypot(pixel.r - centroid.r, pixel.g - centroid.g, pixel.b - centroid.b) > 20)) {
      centroids.push(pixel);
    }
  }

  for (let iteration = 0; iteration < 8; iteration += 1) {
    const buckets = Array.from({ length: centroids.length }, () => ({ count: 0, r: 0, g: 0, b: 0 }));

    pixels.forEach((pixel) => {
      let nearestIndex = 0;
      let shortestDistance = Number.POSITIVE_INFINITY;

      centroids.forEach((centroid, index) => {
        const distance = Math.sqrt(
          (pixel.r - centroid.r) ** 2 +
          (pixel.g - centroid.g) ** 2 +
          (pixel.b - centroid.b) ** 2,
        );

        if (distance < shortestDistance) {
          shortestDistance = distance;
          nearestIndex = index;
        }
      });

      buckets[nearestIndex].count += 1;
      buckets[nearestIndex].r += pixel.r;
      buckets[nearestIndex].g += pixel.g;
      buckets[nearestIndex].b += pixel.b;
    });

    centroids.forEach((centroid, index) => {
      const bucket = buckets[index];
      if (bucket.count) {
        centroid.r = bucket.r / bucket.count;
        centroid.g = bucket.g / bucket.count;
        centroid.b = bucket.b / bucket.count;
      }
    });
  }

  return centroids
    .slice(0, size)
    .map((colour) => ({ hex: rgbToHex(colour), rgb: colour, label: getColorName(rgbToHex(colour)) }));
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

const srgbToLinear = (value: number) => {
  const normalized = value / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
};

const linearToSrgb = (value: number) => {
  const corrected = value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055;
  return clamp(Math.round(corrected * 255), 0, 255);
};

function normalizeWeights(weights: number[]) {
  const total = weights.reduce((sum, weight) => sum + Math.max(weight, 0), 0);

  if (!total) {
    return weights.map(() => 1 / Math.max(weights.length, 1));
  }

  return weights.map((weight) => Math.max(weight, 0.01) / total);
}

export function mixPaints(ingredients: { hex: string; quantity: number }[], targetHex?: string) {
  const total = ingredients.reduce((sum, ingredient) => sum + Math.max(ingredient.quantity, 0), 0);

  if (!total) {
    return { hex: '#E9DED0', rgb: { r: 233, g: 222, b: 208 }, breakdown: [] };
  }

  const baseWeights = ingredients.map((ingredient) => Math.max(ingredient.quantity, 0) / total);

  if (!targetHex) {
    const linear = { r: 0, g: 0, b: 0 };
    const breakdown = ingredients.map((ingredient, index) => {
      const proportion = baseWeights[index] ?? 0;
      const rgb = hexToRgb(ingredient.hex);
      const weighted = {
        r: srgbToLinear(rgb.r) * proportion,
        g: srgbToLinear(rgb.g) * proportion,
        b: srgbToLinear(rgb.b) * proportion,
      };

      linear.r += weighted.r;
      linear.g += weighted.g;
      linear.b += weighted.b;

      return {
        ...ingredient,
        proportion,
      };
    });

    const mixed = {
      r: linearToSrgb(linear.r),
      g: linearToSrgb(linear.g),
      b: linearToSrgb(linear.b),
    };

    return {
      hex: rgbToHex(mixed),
      rgb: mixed,
      breakdown,
    };
  }

  const target = hexToRgb(targetHex);
  const targetHsl = rgbToHsl(target);

  const similarityWeights = ingredients.map((ingredient, index) => {
    const rgb = hexToRgb(ingredient.hex);
    const ingredientHsl = rgbToHsl(rgb);

    const rgbDistance = Math.sqrt(
      (target.r - rgb.r) ** 2 +
      (target.g - rgb.g) ** 2 +
      (target.b - rgb.b) ** 2,
    );

    const hueDelta = Math.min(
      Math.abs(ingredientHsl.h - targetHsl.h),
      360 - Math.abs(ingredientHsl.h - targetHsl.h),
    );

    const lightnessDelta = Math.abs(ingredientHsl.l - targetHsl.l);
    const saturationDelta = Math.abs(ingredientHsl.s - targetHsl.s);

    const perceptualMatch = 1 - rgbDistance / 441.67;
    const hueMatch = 1 - hueDelta / 180;
    const lightnessMatch = 1 - lightnessDelta / 100;
    const saturationMatch = 1 - saturationDelta / 100;

    const base = baseWeights[index] ?? 0;

    return base * (
      0.7 +
      perceptualMatch * 1.8 +
      hueMatch * 1.25 +
      lightnessMatch * 0.9 +
      saturationMatch * 0.7
    );
  });

  const weights = normalizeWeights(similarityWeights);

  const linear = { r: 0, g: 0, b: 0 };
  const breakdown = ingredients.map((ingredient, index) => {
    const proportion = weights[index] ?? 0;
    const rgb = hexToRgb(ingredient.hex);
    const weighted = {
      r: srgbToLinear(rgb.r) * proportion,
      g: srgbToLinear(rgb.g) * proportion,
      b: srgbToLinear(rgb.b) * proportion,
    };

    linear.r += weighted.r;
    linear.g += weighted.g;
    linear.b += weighted.b;

    return {
      ...ingredient,
      proportion,
    };
  });

  const mixed = {
    r: linearToSrgb(linear.r),
    g: linearToSrgb(linear.g),
    b: linearToSrgb(linear.b),
  };

  return {
    hex: rgbToHex(mixed),
    rgb: mixed,
    breakdown,
  };
}
