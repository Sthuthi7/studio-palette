import {
  clamp,
  deltaE2000,
  hexToRgb,
  linearToSrgb,
  rgbToHex,
  rgbToLab,
  xyzToLab,
  type Lab,
  type RGB,
} from "./color-science.ts";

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
  /** Relative scattering strength (white paints scatter a lot, dark pigments little). */
  scattering: number;
  /** How closely the estimated spectrum reproduces the paint's colour (ΔE76, lower is better). */
  fitError: number;
  source: SpectralDataSource;
  notes?: string;
};

type MixablePaint = Pick<SpectralPaintDefinition, "reflectance"> & { scattering?: number };

export function buildWavelengths(start = 380, end = 730, step = 10): number[] {
  const wavelengths: number[] = [];
  for (let wavelength = start; wavelength <= end; wavelength += step) {
    wavelengths.push(wavelength);
  }
  return wavelengths;
}

const WAVELENGTHS = buildWavelengths();
const SAMPLE_COUNT = WAVELENGTHS.length;

/* -------------------------------------------------------------------------- */
/* Spectrum -> colour                                                          */
/* -------------------------------------------------------------------------- */

// CIE D65 daylight illuminant, 380-730 nm in 10 nm steps.
const D65 = [
  49.9755, 54.6482, 82.7549, 91.486, 93.4318, 86.6823, 104.865, 117.008, 117.812, 114.861, 115.923, 108.811,
  109.354, 107.802, 104.79, 107.689, 104.405, 104.046, 100, 96.3342, 95.788, 88.6856, 90.0062, 89.5991, 87.6987,
  83.2886, 83.6992, 80.0268, 80.2146, 82.2778, 78.2842, 69.7213, 71.6091, 74.349, 61.604, 69.8856,
];

function lobe(wavelength: number, mean: number, sigmaLow: number, sigmaHigh: number) {
  const t = (wavelength - mean) / (wavelength < mean ? sigmaLow : sigmaHigh);
  return Math.exp(-0.5 * t * t);
}

// Multi-lobe fit of the CIE 1931 2° colour matching functions (Wyman, Sloan & Shirley 2013).
function colourMatching(wavelength: number) {
  return {
    x:
      1.056 * lobe(wavelength, 599.8, 37.9, 31.0) +
      0.362 * lobe(wavelength, 442.0, 16.0, 26.7) -
      0.065 * lobe(wavelength, 501.1, 20.4, 26.2),
    y: 0.821 * lobe(wavelength, 568.8, 46.9, 40.5) + 0.286 * lobe(wavelength, 530.9, 16.3, 31.1),
    z: 1.217 * lobe(wavelength, 437.0, 11.8, 36.0) + 0.681 * lobe(wavelength, 459.0, 26.0, 13.8),
  };
}

// Per-wavelength weights: illuminant * observer, normalised so a perfect white reflector
// (reflectance = 1 everywhere) renders as the D65 white point, i.e. sRGB (255, 255, 255).
const WEIGHTS = (() => {
  const raw = WAVELENGTHS.map((wavelength, index) => {
    const cmf = colourMatching(wavelength);
    return { x: D65[index] * cmf.x, y: D65[index] * cmf.y, z: D65[index] * cmf.z };
  });
  const sumY = raw.reduce((sum, value) => sum + value.y, 0);
  const sumX = raw.reduce((sum, value) => sum + value.x, 0) / sumY;
  const sumZ = raw.reduce((sum, value) => sum + value.z, 0) / sumY;
  const adaptX = 0.95047 / sumX;
  const adaptZ = 1.08883 / sumZ;

  return {
    x: raw.map((value) => (value.x / sumY) * adaptX),
    y: raw.map((value) => value.y / sumY),
    z: raw.map((value) => (value.z / sumY) * adaptZ),
  };
})();

/** XYZ on a 0-1 scale (Y = 1 is a perfect white). */
export function reflectanceToXyz(reflectance: number[]) {
  let x = 0;
  let y = 0;
  let z = 0;
  for (let index = 0; index < SAMPLE_COUNT; index += 1) {
    const value = reflectance[index] ?? 0;
    x += value * WEIGHTS.x[index];
    y += value * WEIGHTS.y[index];
    z += value * WEIGHTS.z[index];
  }
  return { x, y, z };
}

function xyzToRgb({ x, y, z }: { x: number; y: number; z: number }): RGB {
  const red = 3.2406 * x - 1.5372 * y - 0.4986 * z;
  const green = -0.9689 * x + 1.8758 * y + 0.0415 * z;
  const blue = 0.0557 * x - 0.204 * y + 1.057 * z;

  return {
    r: Math.round(linearToSrgb(red) * 255),
    g: Math.round(linearToSrgb(green) * 255),
    b: Math.round(linearToSrgb(blue) * 255),
  };
}

function xyzToLabScaled({ x, y, z }: { x: number; y: number; z: number }): Lab {
  return xyzToLab({ x: x * 100, y: y * 100, z: z * 100 });
}

export function reflectanceToRgb(reflectance: number[]): RGB {
  return xyzToRgb(reflectanceToXyz(reflectance));
}

export function reflectanceToLab(reflectance: number[]): Lab {
  return xyzToLabScaled(reflectanceToXyz(reflectance));
}

/* -------------------------------------------------------------------------- */
/* Colour -> estimated spectrum                                                */
/* -------------------------------------------------------------------------- */

// A smooth, always-physical spectrum: sigmoid of a quadratic (Jakob & Hanika 2019).
function sigmoidSpectrum(coefficients: number[]): number[] {
  return WAVELENGTHS.map((wavelength) => {
    const t = (wavelength - 380) / 350;
    const x = coefficients[0] * t * t + coefficients[1] * t + coefficients[2];
    return 0.5 + x / (2 * Math.sqrt(1 + x * x));
  });
}

function nelderMead(objective: (point: number[]) => number, start: number[], step: number, iterations: number) {
  const n = start.length;
  let simplex = [start.slice(), ...start.map((_, i) => start.map((value, j) => (i === j ? value + step : value)))];
  let values = simplex.map(objective);

  for (let iteration = 0; iteration < iterations; iteration += 1) {
    const order = values.map((_, index) => index).sort((a, b) => values[a] - values[b]);
    simplex = order.map((index) => simplex[index]);
    values = order.map((index) => values[index]);

    if (values[n] - values[0] < 1e-9) break;

    const centroid = Array.from({ length: n }, (_, j) => simplex.slice(0, n).reduce((sum, point) => sum + point[j], 0) / n);
    const along = (factor: number) => centroid.map((value, j) => value + factor * (simplex[n][j] - value));

    const reflected = along(-1);
    const reflectedValue = objective(reflected);

    if (reflectedValue < values[0]) {
      const expanded = along(-2);
      const expandedValue = objective(expanded);
      if (expandedValue < reflectedValue) {
        simplex[n] = expanded;
        values[n] = expandedValue;
      } else {
        simplex[n] = reflected;
        values[n] = reflectedValue;
      }
    } else if (reflectedValue < values[n - 1]) {
      simplex[n] = reflected;
      values[n] = reflectedValue;
    } else {
      const contracted = along(reflectedValue < values[n] ? -0.5 : 0.5);
      const contractedValue = objective(contracted);
      if (contractedValue < Math.min(values[n], reflectedValue)) {
        simplex[n] = contracted;
        values[n] = contractedValue;
      } else {
        for (let index = 1; index <= n; index += 1) {
          simplex[index] = simplex[index].map((value, j) => simplex[0][j] + 0.5 * (value - simplex[0][j]));
          values[index] = objective(simplex[index]);
        }
      }
    }
  }

  let best = 0;
  values.forEach((value, index) => {
    if (value < values[best]) best = index;
  });
  return { point: simplex[best], value: values[best] };
}

const spectrumCache = new Map<string, { reflectance: number[]; fitError: number }>();

/**
 * Finds a smooth reflectance spectrum that renders (under D65) as the given sRGB colour.
 * Screen colours do not determine a unique pigment spectrum, so this is an estimate —
 * but it is a physically valid one that mixes the way real paint does (blue + yellow = green).
 */
export function estimateSpectralReflectance(rgb: RGB): number[] {
  const key = rgbToHex(rgb);
  const cached = spectrumCache.get(key);
  if (cached) return cached.reflectance;

  const targetLab = rgbToLab(rgb);
  const objective = (coefficients: number[]) => {
    const lab = reflectanceToLab(sigmoidSpectrum(coefficients));
    return (lab.l - targetLab.l) ** 2 + (lab.a - targetLab.a) ** 2 + (lab.b - targetLab.b) ** 2;
  };

  const luminance = clamp(targetLab.l / 100, 0.02, 0.98);
  const grey = (2 * luminance - 1) / Math.sqrt(1 - (2 * luminance - 1) ** 2 || 1e-6);
  const starts = [
    [0, 0, grey],
    [0, 20, grey - 10],
    [0, -20, grey + 10],
    [-30, 30, grey - 5],
    [30, -30, grey - 5],
  ];

  let best = { point: starts[0], value: Number.POSITIVE_INFINITY };
  for (const start of starts) {
    let result = nelderMead(objective, start, 8, 220);
    result = nelderMead(objective, result.point, 2, 220);
    if (result.value < best.value) best = result;
  }

  const reflectance = sigmoidSpectrum(best.point).map((value) => clamp(value, 0.005, 0.995));
  spectrumCache.set(key, { reflectance, fitError: Math.sqrt(best.value) });
  return reflectance;
}

export function createEstimatedPaintDefinition(
  id: string,
  name: string,
  brand: string,
  medium: string,
  hex: string,
  pigmentIds: string[] = [],
): SpectralPaintDefinition {
  const rgb = hexToRgb(hex);
  const reflectance = estimateSpectralReflectance(rgb);
  const luminance = reflectanceToXyz(reflectance).y;
  const fitError = spectrumCache.get(rgbToHex(rgb))?.fitError ?? 0;

  return {
    id,
    name,
    brand,
    medium,
    pigmentIds,
    hex,
    rgb,
    wavelengths: WAVELENGTHS,
    reflectance,
    // Light, opaque paints (whites, yellows) scatter strongly; dark transparent pigments barely do.
    // This is what lets a little dark paint tint a lot of white — and white lighten a dark one.
    scattering: 0.1 + 0.9 * clamp(luminance, 0, 1),
    fitError,
    source: "estimated",
    notes: "Spectra are estimated from each paint's on-screen colour, not measured from real pigments.",
  };
}

/* -------------------------------------------------------------------------- */
/* Kubelka-Munk mixing                                                         */
/* -------------------------------------------------------------------------- */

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
    const clamped = clamp(value, 0.005, 0.995);
    return ((1 - clamped) ** 2) / (2 * clamped);
  });
}

export function kubelkaMunkToReflectance(kOverS: number[]): number[] {
  return kOverS.map((value) => {
    const safe = Math.max(value, 0);
    return clamp(1 + safe - Math.sqrt(safe ** 2 + 2 * safe), 0, 1);
  });
}

/**
 * Mixes paints by proportion. Absorption (K) and scattering (S) both add up in proportion
 * to how much of each paint is used, so the mix's K/S is a scattering-weighted average.
 */
export function mixSpectralReflectance(paints: MixablePaint[], proportions: number[]): number[] {
  if (paints.length === 0 || paints.length !== proportions.length) {
    return [];
  }

  const normalized = normalizeMixProportions(proportions);
  const sampleCount = Math.max(1, paints[0]?.reflectance.length ?? 1);
  const absorption = Array.from({ length: sampleCount }, () => 0);
  let scattering = 0;

  for (let index = 0; index < paints.length; index += 1) {
    const weight = (normalized[index] ?? 0) * (paints[index].scattering ?? 1);
    const ks = reflectanceToKubelkaMunk(paints[index].reflectance);
    scattering += weight;
    for (let sample = 0; sample < sampleCount; sample += 1) {
      absorption[sample] += weight * ks[sample];
    }
  }

  if (scattering <= 0) {
    return Array.from({ length: sampleCount }, () => 0);
  }

  return kubelkaMunkToReflectance(absorption.map((value) => value / scattering));
}

/** Predicts the colour of a mix of paints, given how much of each is used. */
export function predictSpectralMix(paints: SpectralPaintDefinition[], quantities: number[]) {
  const proportions = normalizeMixProportions(quantities);
  if (!paints.length || proportions.every((value) => value === 0)) {
    return null;
  }

  const reflectance = mixSpectralReflectance(paints, proportions);
  const xyz = reflectanceToXyz(reflectance);
  const rgb = xyzToRgb(xyz);
  return { reflectance, rgb, hex: rgbToHex(rgb), lab: xyzToLabScaled(xyz) };
}

/* -------------------------------------------------------------------------- */
/* Recipe search                                                               */
/* -------------------------------------------------------------------------- */

export type RecipeCandidate = {
  recipe: Array<{ paint: SpectralPaintDefinition; proportion: number }>;
  /** 0-1 fractions, same order as `recipe`. */
  proportions: number[];
  /** Whole-number percentages that add up to exactly 100, same order as `recipe`. */
  percentages: number[];
  /** A practical whole-number ratio (e.g. [6, 2, 1] parts, at most 12 in total) for measuring at the palette. */
  parts: number[];
  /** ΔE00 of the `parts` ratio against the target (it can differ slightly from `deltaE`). */
  partsDeltaE: number;
  predictedHex: string;
  predictedRgb: RGB;
  deltaE: number;
  source: SpectralDataSource;
};

/** Rounds shares to whole percentages that add up to exactly 100 (largest-remainder method). */
export function roundPercentages(values: number[]): number[] {
  const normalized = normalizeMixProportions(values);
  if (normalized.every((value) => value === 0)) return normalized;

  const scaled = normalized.map((value) => value * 100);
  const floors = scaled.map(Math.floor);
  let remaining = 100 - floors.reduce((sum, value) => sum + value, 0);
  const byRemainder = scaled.map((value, index) => ({ index, remainder: value - floors[index] })).sort((a, b) => b.remainder - a.remainder);

  for (const { index } of byRemainder) {
    if (remaining <= 0) break;
    floors[index] += 1;
    remaining -= 1;
  }
  return floors;
}

export function describeDeltaE(deltaE: number): string {
  if (deltaE < 1) return "Visually identical";
  if (deltaE < 2.5) return "Excellent match";
  if (deltaE < 5) return "Close match";
  if (deltaE < 10) return "Approximate match";
  return "Rough starting point";
}

type PreparedPaint = {
  paint: SpectralPaintDefinition;
  scattering: number;
  /** scattering * K/S at each wavelength */
  absorption: number[];
};

function* compositions(count: number, total: number, minimum: number): Generator<number[]> {
  if (count === 1) {
    if (total >= minimum) yield [total];
    return;
  }
  for (let first = minimum; first <= total - minimum * (count - 1); first += 1) {
    for (const rest of compositions(count - 1, total - first, minimum)) {
      yield [first, ...rest];
    }
  }
}

function combinationsOf<T>(items: T[], size: number): T[][] {
  if (size === 1) return items.map((item) => [item]);
  const result: T[][] = [];
  for (let index = 0; index <= items.length - size; index += 1) {
    for (const rest of combinationsOf(items.slice(index + 1), size - 1)) {
      result.push([items[index], ...rest]);
    }
  }
  return result;
}

/**
 * Searches the given paints for the recipes that best reproduce `targetHex`.
 * Tries every single paint, pair and (up to `maxPaintCount`) larger combination on a grid of
 * `proportionStep` percent, then fine-tunes the best ones to whole percentages.
 */
export function searchPaintRecipes(
  paints: SpectralPaintDefinition[],
  targetHex: string,
  maxPaintCount = 3,
  proportionStep = 5,
  limit = 8,
): RecipeCandidate[] {
  if (!paints.length) {
    return [];
  }

  const targetLab = rgbToLab(hexToRgb(targetHex));
  const prepared: PreparedPaint[] = paints.map((paint) => ({
    paint,
    scattering: paint.scattering,
    absorption: reflectanceToKubelkaMunk(paint.reflectance).map((value) => value * paint.scattering),
  }));

  const evaluate = (selection: PreparedPaint[], percentages: number[]) => {
    let scattering = 0;
    for (let index = 0; index < selection.length; index += 1) {
      scattering += percentages[index] * selection[index].scattering;
    }

    let x = 0;
    let y = 0;
    let z = 0;
    for (let sample = 0; sample < SAMPLE_COUNT; sample += 1) {
      let absorption = 0;
      for (let index = 0; index < selection.length; index += 1) {
        absorption += percentages[index] * selection[index].absorption[sample];
      }
      const ks = absorption / scattering;
      const reflectance = 1 + ks - Math.sqrt(ks * ks + 2 * ks);
      x += reflectance * WEIGHTS.x[sample];
      y += reflectance * WEIGHTS.y[sample];
      z += reflectance * WEIGHTS.z[sample];
    }

    const lab = xyzToLabScaled({ x, y, z });
    return { xyz: { x, y, z }, deltaE: deltaE2000(targetLab, lab) };
  };

  // Mild preference for simpler recipes: an extra paint has to earn its place.
  const score = (deltaE: number, paintCount: number) => deltaE + 0.5 * (paintCount - 1);

  type Raw = { selection: PreparedPaint[]; percentages: number[]; deltaE: number; score: number };
  const raw: Raw[] = [];

  const largestCount = Math.min(Math.max(1, maxPaintCount), prepared.length, prepared.length > 16 ? 3 : 4);

  for (let count = 1; count <= largestCount; count += 1) {
    // Four-paint combinations use a coarser grid to stay fast.
    const step = count >= 4 ? Math.max(proportionStep, 10) : proportionStep;
    const units = Math.round(100 / step);

    for (const selection of combinationsOf(prepared, count)) {
      for (const composition of compositions(count, units, 1)) {
        const percentages = composition.map((value) => value * step);
        const { deltaE } = evaluate(selection, percentages);
        if (Number.isFinite(deltaE)) {
          raw.push({ selection, percentages, deltaE, score: score(deltaE, count) });
        }
      }
    }
  }

  // Keep the best raw candidates, then fine-tune each one to whole-percent precision.
  raw.sort((left, right) => left.score - right.score);
  const refined: Raw[] = [];

  for (const candidate of raw.slice(0, 40)) {
    const { selection } = candidate;
    let percentages = candidate.percentages.slice();
    let best = candidate.deltaE;

    for (let pass = 0; pass < 40 && selection.length > 1; pass += 1) {
      let move: { from: number; to: number; amount: number; deltaE: number } | null = null;

      for (let from = 0; from < selection.length; from += 1) {
        for (let to = 0; to < selection.length; to += 1) {
          if (from === to) continue;
          for (const amount of [5, 2, 1]) {
            if (percentages[from] - amount < 1) continue;
            const trial = percentages.slice();
            trial[from] -= amount;
            trial[to] += amount;
            const { deltaE } = evaluate(selection, trial);
            if (deltaE < best - 1e-6 && (!move || deltaE < move.deltaE)) {
              move = { from, to, amount, deltaE };
            }
          }
        }
      }

      if (!move) break;
      percentages[move.from] -= move.amount;
      percentages[move.to] += move.amount;
      best = move.deltaE;
    }

    // Drop paints that ended up as a negligible sliver.
    let finalSelection = selection;
    if (selection.length > 1 && percentages.some((value) => value < 3)) {
      const keep = percentages.map((value) => value >= 3);
      if (keep.some(Boolean)) {
        const removedShare = percentages.reduce((sum, value, index) => sum + (keep[index] ? 0 : value), 0);
        finalSelection = selection.filter((_, index) => keep[index]);
        percentages = percentages.filter((_, index) => keep[index]);
        percentages[percentages.indexOf(Math.max(...percentages))] += removedShare;
        best = evaluate(finalSelection, percentages).deltaE;
      }
    }

    refined.push({ selection: finalSelection, percentages, deltaE: best, score: score(best, finalSelection.length) });
  }

  // One result per distinct set of paints, best first.
  refined.sort((left, right) => left.score - right.score);
  const seen = new Set<string>();
  const results: RecipeCandidate[] = [];

  for (const candidate of refined) {
    // Variants that only differ by a sliver of an extra paint (< 10%) count as the same recipe.
    const key = candidate.selection
      .filter((_, index) => candidate.percentages[index] >= 10)
      .map((entry) => entry.paint.id)
      .sort()
      .join("|");
    if (seen.has(key)) continue;
    seen.add(key);

    // Largest share first, which is the order an artist squeezes paint out.
    const order = candidate.percentages.map((_, index) => index).sort((a, b) => candidate.percentages[b] - candidate.percentages[a]);
    const selection = order.map((index) => candidate.selection[index]);
    const percentages = order.map((index) => candidate.percentages[index]);

    const { xyz, deltaE } = evaluate(selection, percentages);
    const predictedRgb = xyzToRgb(xyz);

    // Find the simplest small-number ratio that is nearly as good as the exact percentages.
    let practical = { parts: selection.map(() => 1), deltaE: Number.POSITIVE_INFINITY, total: Number.POSITIVE_INFINITY };
    if (selection.length === 1) {
      practical = { parts: [1], deltaE, total: 1 };
    } else {
      const options: Array<{ parts: number[]; deltaE: number; total: number }> = [];
      for (let total = selection.length; total <= 12; total += 1) {
        for (const parts of compositions(selection.length, total, 1)) {
          options.push({ parts, deltaE: evaluate(selection, parts).deltaE, total });
        }
      }
      const bestOption = Math.min(...options.map((option) => option.deltaE));
      practical = options
        .filter((option) => option.deltaE <= Math.max(bestOption + 0.75, deltaE + 0.75))
        .sort((left, right) => left.total - right.total || left.deltaE - right.deltaE)[0];
    }

    results.push({
      recipe: selection.map((entry, index) => ({ paint: entry.paint, proportion: percentages[index] / 100 })),
      proportions: percentages.map((value) => value / 100),
      percentages,
      parts: practical.parts,
      partsDeltaE: practical.deltaE,
      predictedHex: rgbToHex(predictedRgb),
      predictedRgb,
      deltaE,
      source: selection.some((entry) => entry.paint.source === "measured") ? "measured" : "estimated",
    });

    if (results.length >= limit) break;
  }

  return results;
}
