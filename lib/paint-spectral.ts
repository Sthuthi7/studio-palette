import { clamp, deltaE2000, hexToRgb, rgbToLab, rgbToHex, type RGB } from "./color-science";

export type SpectralDataSource = "measured" | "estimated";

export type SpectralPaintDefinition = {
  id: string;
  name: string;
  brand: string;
  medium: string;
  pigmentIds: string[];
  hex: string;
  rgb: RGB;
  wavelengths: number[];
  reflectance: number[];
  source: SpectralDataSource;
  notes?: string;
};

export function buildWavelengths(start = 380, end = 730, step = 10): number[] {
  const wavelengths: number[] = [];
  for (let wavelength = start; wavelength <= end; wavelength += step) {
    wavelengths.push(wavelength);
  }
  return wavelengths;
}

export function estimateSpectralReflectance(rgb: RGB, wavelengths = buildWavelengths()): number[] {
  const red = rgb.r / 255;
  const green = rgb.g / 255;
  const blue = rgb.b / 255;

  return wavelengths.map((wavelength) => {
    const redBias = Math.max(0, 1 - Math.abs((wavelength - 650) / 200));
    const greenBias = Math.max(0, 1 - Math.abs((wavelength - 540) / 220));
    const blueBias = Math.max(0, 1 - Math.abs((wavelength - 450) / 200));

    const reflectance =
      0.08 +
      red * (0.7 + redBias * 0.7) +
      green * (0.75 + greenBias * 0.85) +
      blue * (0.8 + blueBias * 0.9);

    return clamp(reflectance / 255, 0.08, 0.98);
  });
}

export function createEstimatedPaintDefinition(
  id: string,
  name: string,
  brand: string,
  medium: string,
  hex: string,
  pigmentIds: string[] = [],
): SpectralPaintDefinition {
  const rgb = (() => {
    const clean = hex.replace("#", "");
    const value = clean.length === 3 ? clean.split("").map((part) => part + part).join("") : clean;
    const numeric = Number.parseInt(value, 16);
    return {
      r: (numeric >> 16) & 255,
      g: (numeric >> 8) & 255,
      b: numeric & 255,
    };
  })();

  const wavelengths = buildWavelengths();
  const reflectance = estimateSpectralReflectance(rgb, wavelengths);

  return {
    id,
    name,
    brand,
    medium,
    pigmentIds,
    hex,
    rgb,
    wavelengths,
    reflectance,
    source: "estimated",
    notes: "Estimated spectral data generated from display RGB for a more physically informed approximation; it is not laboratory-measured pigment data.",
  };
}

export function normalizeMixProportions(proportions: number[]): number[] {
  const safe = proportions.map((value) => Math.max(0, Number.isFinite(value) ? value : 0));
  const total = safe.reduce((sum, value) => sum + value, 0);

  if (total <= 0) {
    return safe.map(() => 0);
  }

  return safe.map((value) => value / total);
}

export function reflectanceToKubelkaMunk(reflectance: number[]): number[] {
  return reflectance.map((value) => {
    const clamped = clamp(value, 0.01, 0.99);
    return ((1 - clamped) ** 2) / (2 * clamped);
  });
}

export function kubelkaMunkToReflectance(kOverS: number[]): number[] {
  return kOverS.map((value) => {
    const safe = Math.max(value, 0);
    return clamp(1 + safe - Math.sqrt(safe ** 2 + 2 * safe), 0, 1);
  });
}

export function mixSpectralReflectance(
  paints: Pick<SpectralPaintDefinition, "reflectance">[],
  proportions: number[],
): number[] {
  if (paints.length === 0 || paints.length !== proportions.length) {
    return [];
  }

  const normalized = normalizeMixProportions(proportions);
  const sampleCount = Math.max(1, paints[0]?.reflectance.length ?? 1);
  const weightedKs = Array.from({ length: sampleCount }, () => 0);

  for (let index = 0; index < paints.length; index += 1) {
    const paint = paints[index];
    const proportion = normalized[index] ?? 0;
    const ks = reflectanceToKubelkaMunk(paint.reflectance);

    for (let sample = 0; sample < sampleCount; sample += 1) {
      weightedKs[sample] += proportion * ks[sample];
    }
  }

  return kubelkaMunkToReflectance(weightedKs).map((value) => clamp(value, 0.02, 0.98));
}

export function reflectanceToRgb(reflectance: number[], wavelengths = buildWavelengths()): RGB {
  const red = averageRange(reflectance, wavelengths, 600, 700);
  const green = averageRange(reflectance, wavelengths, 500, 600);
  const blue = averageRange(reflectance, wavelengths, 380, 500);

  return {
    r: Math.round(clamp(red * 255, 0, 255)),
    g: Math.round(clamp(green * 255, 0, 255)),
    b: Math.round(clamp(blue * 255, 0, 255)),
  };
}

export function reflectanceToLab(reflectance: number[], wavelengths = buildWavelengths()): { l: number; a: number; b: number } {
  const rgb = reflectanceToRgb(reflectance, wavelengths);
  return rgbToLab(rgb);
}

export type RecipeCandidate = {
  recipe: Array<{ paint: SpectralPaintDefinition; proportion: number }>;
  proportions: number[];
  predictedHex: string;
  predictedRgb: RGB;
  deltaE: number;
  source: SpectralDataSource;
};

export function searchPaintRecipes(
  paints: SpectralPaintDefinition[],
  targetHex: string,
  maxPaintCount = 3,
  proportionStep = 10,
): RecipeCandidate[] {
  if (!paints.length) {
    return [];
  }

  const targetRgb = hexToRgb(targetHex);
  const targetLab = rgbToLab(targetRgb);

  const candidatePool = [...paints]
    .map((paint) => ({
      paint,
      distance: Math.hypot(targetRgb.r - paint.rgb.r, targetRgb.g - paint.rgb.g, targetRgb.b - paint.rgb.b),
    }))
    .sort((left, right) => left.distance - right.distance)
    .slice(0, Math.min(6, paints.length))
    .map((entry) => entry.paint);

  const results: RecipeCandidate[] = [];
  const seen = new Set<string>();

  for (let count = 2; count <= Math.min(maxPaintCount, candidatePool.length); count += 1) {
    const combinations = getCombinations(candidatePool, count);

    for (const combination of combinations) {
      const steps = Array.from({ length: Math.floor(100 / proportionStep) + 1 }, (_, index) => index * proportionStep);

      for (const first of steps) {
        const remaining = 100 - first;
        const secondChoice = count === 2 ? [remaining] : Array.from({ length: Math.floor(remaining / proportionStep) + 1 }, (_, index) => index * proportionStep);

        for (const second of secondChoice) {
          const otherProportions = Array.from({ length: count }, () => 0);
          otherProportions[0] = first;
          otherProportions[1] = count > 1 ? second : 0;

          if (count > 2) {
            let remainingShare = 100 - first - second;
            for (let index = 2; index < count; index += 1) {
              const share = index === count - 1 ? remainingShare : Math.min(remainingShare, proportionStep * Math.round((remainingShare * 0.5) / proportionStep));
              otherProportions[index] = share;
              remainingShare -= share;
            }
          }

          const proportionTotal = otherProportions.slice(0, count).reduce((sum, value) => sum + value, 0);
          if (proportionTotal <= 0 || proportionTotal > 100) {
            continue;
          }

          const normalized = normalizeMixProportions(otherProportions.slice(0, count));
          const mixed = mixSpectralReflectance(combination, normalized);
          const predictedRgb = reflectanceToRgb(mixed);
          const predictedHex = rgbToHex(predictedRgb);
          const predictedLab = rgbToLab(predictedRgb);
          const deltaE = deltaE2000(targetLab, predictedLab);

          if (!Number.isFinite(deltaE) || deltaE < 0) {
            continue;
          }

          const signature = combination
            .map((paint) => paint.id)
            .sort()
            .join("|") + "::" + normalized.map((value) => value.toFixed(3)).join("-");

          if (seen.has(signature)) {
            continue;
          }

          seen.add(signature);

          results.push({
            recipe: combination.map((paint, index) => ({ paint, proportion: normalized[index] ?? 0 })),
            proportions: normalized,
            predictedHex,
            predictedRgb,
            deltaE,
            source: combination.some((paint) => paint.source === "measured") ? "measured" : "estimated",
          });
        }
      }
    }
  }

  return results
    .sort((left, right) => left.deltaE - right.deltaE || left.recipe.length - right.recipe.length)
    .slice(0, 8);
}

function getCombinations<T>(items: T[], size: number): T[][] {
  if (size <= 0 || size > items.length) {
    return [];
  }

  if (size === 1) {
    return items.map((item) => [item]);
  }

  const results: T[][] = [];

  for (let index = 0; index <= items.length - size; index += 1) {
    const rest = getCombinations(items.slice(index + 1), size - 1);
    if (!rest.length) {
      results.push([items[index]]);
      continue;
    }

    for (const combination of rest) {
      results.push([items[index], ...combination]);
    }
  }

  return results;
}

function averageRange(values: number[], wavelengths: number[], min: number, max: number): number {
  let total = 0;
  let count = 0;

  for (let index = 0; index < wavelengths.length; index += 1) {
    const wavelength = wavelengths[index];
    if (wavelength >= min && wavelength <= max) {
      total += values[index] ?? 0;
      count += 1;
    }
  }

  if (count === 0) {
    return 0;
  }

  return total / count;
}
