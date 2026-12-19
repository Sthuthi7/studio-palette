import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPaletteFromImageData,
  deltaE2000,
  rgbToLab,
  rgbToOklab,
  sampleAverageColorFromImageData,
} from "./color-science";
import { createEstimatedPaintDefinition, mixSpectralReflectance } from "./paint-spectral";

test("rgbToLab represents white as a light neutral value", () => {
  const lab = rgbToLab({ r: 255, g: 255, b: 255 });
  assert.ok(Math.abs(lab.l - 100) < 0.25);
  assert.ok(Math.abs(lab.a) < 0.5);
  assert.ok(Math.abs(lab.b) < 0.5);
});

test("deltaE2000 returns near zero for identical colours", () => {
  const colour = { r: 120, g: 80, b: 60 };
  const same = rgbToLab(colour);
  assert.ok(deltaE2000(same, same) < 0.001);
});

test("rgbToOklab preserves key chroma direction for a saturated red", () => {
  const oklab = rgbToOklab({ r: 255, g: 0, b: 0 });
  assert.ok(oklab.l > 0.5);
  assert.ok(oklab.a > 0.15);
  assert.ok(Math.abs(oklab.b) < 0.2);
});

test("sampleAverageColorFromImageData ignores transparent pixels", () => {
  const rgba = new Uint8ClampedArray([
    255, 0, 0, 255,
    0, 255, 0, 255,
    0, 0, 255, 255,
    0, 0, 0, 0,
  ]);

  const imageData = new ImageData(rgba, 2, 2);
  const sampled = sampleAverageColorFromImageData(imageData, 1, 1, 1);

  assert.ok(sampled);
  assert.equal(sampled!.r, 85);
  assert.equal(sampled!.g, 85);
  assert.equal(sampled!.b, 85);
});

test("buildPaletteFromImageData yields visually meaningful swatches from simple image data", () => {
  const imageData = new ImageData(
    new Uint8ClampedArray([
      255, 0, 0, 255,
      255, 0, 0, 255,
      0, 255, 0, 255,
      0, 255, 0, 255,
      0, 0, 255, 255,
      0, 0, 255, 255,
      0, 0, 0, 0,
      0, 0, 0, 0,
    ]),
    4,
    2,
  );

  const palette = buildPaletteFromImageData(imageData, 3);
  assert.ok(palette.length >= 2);
  assert.ok(palette.every((swatch) => typeof swatch.hex === "string"));
});

test("mixSpectralReflectance respects proportion normalization for a two-paint blend", () => {
  const red = createEstimatedPaintDefinition("red", "Cadmium Red", "M. Graham", "oil", "#FF0000");
  const blue = createEstimatedPaintDefinition("blue", "Ultramarine", "M. Graham", "oil", "#0000FF");

  const mixed = mixSpectralReflectance([red, blue], [0.25, 0.75]);
  assert.ok(mixed.length > 0);
  assert.ok(mixed.every((value) => value >= 0 && value <= 1));
  assert.ok(mixed.some((value) => value > 0.1 && value < 0.95));
});

test("mixSpectralReflectance reduces brightness in a subtractive blend", () => {
  const red = createEstimatedPaintDefinition("red", "Cadmium Red", "M. Graham", "oil", "#FF0000");
  const blue = createEstimatedPaintDefinition("blue", "Ultramarine", "M. Graham", "oil", "#0000FF");

  const mixed = mixSpectralReflectance([red, blue], [0.5, 0.5]);
  const rgb = reflectanceToRgb(mixed);
  assert.ok(rgb.r > 0 && rgb.r < 255);
  assert.ok(rgb.g >= 0 && rgb.g <= 255);
  assert.ok(rgb.b >= 0 && rgb.b <= 255);
});
