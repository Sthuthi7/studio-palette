import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPaletteFromImageData,
  deltaE2000,
  hexToRgb,
  mixPaints,
  oklabToRgb,
  rgbToHex,
  rgbToLab,
  rgbToOklab,
  sampleAverageColorFromImageData,
} from "./color-science.ts";
import {
  createEstimatedPaintDefinition,
  mixSpectralReflectance,
  predictSpectralMix,
  reflectanceToRgb,
  roundPercentages,
  searchPaintRecipes,
} from "./paint-spectral.ts";

// Node has no ImageData; this is the minimal shape the library functions use.
class TestImageData {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  constructor(data: Uint8ClampedArray, width: number, height: number) {
    this.data = data;
    this.width = width;
    this.height = height;
  }
}
const makeImageData = (data: number[], width: number, height: number) =>
  new TestImageData(new Uint8ClampedArray(data), width, height) as unknown as ImageData;

const paint = (id: string, name: string, hex: string) => createEstimatedPaintDefinition(id, name, "Test", "oil", hex);

const starterPaints = () => [
  paint("white", "Titanium White", "#F6F2ED"),
  paint("black", "Ivory Black", "#1E1B1A"),
  paint("red", "Cadmium Red", "#C5462D"),
  paint("crimson", "Alizarin Crimson", "#A62639"),
  paint("yellow", "Cadmium Yellow", "#E9B630"),
  paint("ochre", "Yellow Ochre", "#C79A45"),
  paint("ultramarine", "Ultramarine Blue", "#2D4D9C"),
  paint("sienna", "Burnt Sienna", "#A85535"),
];

/* ---------------------------- colour science ---------------------------- */

test("rgbToLab maps white to L=100 and pure red to the known Lab value", () => {
  const white = rgbToLab({ r: 255, g: 255, b: 255 });
  assert.ok(Math.abs(white.l - 100) < 0.25);
  assert.ok(Math.abs(white.a) < 0.5 && Math.abs(white.b) < 0.5);

  const red = rgbToLab({ r: 255, g: 0, b: 0 });
  assert.ok(Math.abs(red.l - 53.2) < 0.5);
  assert.ok(Math.abs(red.a - 80.1) < 0.5);
  assert.ok(Math.abs(red.b - 67.2) < 0.5);
});

test("deltaE2000 matches the published Sharma et al. reference pairs", () => {
  const lab = (l: number, a: number, b: number) => ({ l, a, b });
  const cases: Array<[ReturnType<typeof lab>, ReturnType<typeof lab>, number]> = [
    [lab(50, 2.6772, -79.7751), lab(50, 0, -82.7485), 2.0425],
    [lab(50, 3.1571, -77.2803), lab(50, 0, -82.7485), 2.8615],
    [lab(50, 2.5, 0), lab(50, 0, -2.5), 4.3065],
    [lab(60.2574, -34.0099, 36.2677), lab(60.4626, -34.1751, 39.4387), 1.2644],
    [lab(50, 2.5, 0), lab(73, 25, -18), 27.1492],
  ];
  for (const [first, second, expected] of cases) {
    assert.ok(Math.abs(deltaE2000(first, second) - expected) < 0.001, `expected ${expected}`);
    assert.ok(Math.abs(deltaE2000(second, first) - expected) < 0.001, "should be symmetric");
  }
});

test("deltaE2000 is zero for identical colours", () => {
  const same = rgbToLab({ r: 120, g: 80, b: 60 });
  assert.ok(deltaE2000(same, same) < 0.001);
});

test("rgbToOklab keeps chroma direction and oklabToRgb round-trips", () => {
  const red = rgbToOklab({ r: 255, g: 0, b: 0 });
  assert.ok(red.l > 0.5 && red.a > 0.15 && Math.abs(red.b) < 0.2);

  for (const hex of ["#C38757", "#2D4D9C", "#F6F2ED", "#1E1B1A"]) {
    assert.equal(rgbToHex(oklabToRgb(rgbToOklab(hexToRgb(hex)))), hex);
  }
});

test("sampleAverageColorFromImageData ignores transparent pixels", () => {
  const imageData = makeImageData([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 0, 0, 0, 0], 2, 2);
  const sampled = sampleAverageColorFromImageData(imageData, 1, 1, 1);
  assert.deepEqual(sampled, { r: 85, g: 85, b: 85 });
});

test("buildPaletteFromImageData returns dominant colours ordered by their share of the image", () => {
  // 6 red pixels, 3 blue pixels, 1 green pixel (plus one transparent pixel that must be ignored)
  const pixel = (r: number, g: number, b: number, a = 255) => [r, g, b, a];
  const pixels = [
    ...Array(6).fill(pixel(200, 30, 30)),
    ...Array(3).fill(pixel(30, 30, 200)),
    pixel(30, 200, 30),
    pixel(0, 0, 0, 0),
  ].flat();

  const palette = buildPaletteFromImageData(makeImageData(pixels, 11, 1), 3);
  assert.equal(palette.length, 3);
  assert.equal(palette[0].hex, "#C81E1E");
  assert.ok(Math.abs(palette[0].share - 0.6) < 1e-9);
  assert.ok(Math.abs(palette.reduce((sum, swatch) => sum + swatch.share, 0) - 1) < 1e-9);
  assert.ok(palette[0].share >= palette[1].share && palette[1].share >= palette[2].share);
});

test("mixPaints blends by the quantities given and ignores scale", () => {
  const a = mixPaints([{ hex: "#FF0000", quantity: 1 }, { hex: "#FFFFFF", quantity: 1 }]);
  const b = mixPaints([{ hex: "#FF0000", quantity: 50 }, { hex: "#FFFFFF", quantity: 50 }]);
  assert.equal(a.hex, b.hex);
  assert.ok(Math.abs(a.breakdown[0].proportion - 0.5) < 1e-9);
  assert.notEqual(a.hex, mixPaints([{ hex: "#FF0000", quantity: 90 }, { hex: "#FFFFFF", quantity: 10 }]).hex);
});

/* ------------------------------ spectral model ------------------------------ */

test("every estimated paint reproduces its own colour (and they are not all identical)", () => {
  const hexes = ["#F6F2ED", "#1E1B1A", "#C5462D", "#E9B630", "#2D4D9C", "#5E7B47"];
  const seen = new Set<string>();
  for (const hex of hexes) {
    const rendered = rgbToHex(reflectanceToRgb(paint("p", "p", hex).reflectance));
    assert.equal(rendered, hex);
    seen.add(rendered);
  }
  assert.equal(seen.size, hexes.length);
});

test("spectral mixing behaves like paint: yellow + blue is green, white lightens, red + yellow is orange", () => {
  const [white, , red, , yellow, , ultramarine] = starterPaints();

  const green = predictSpectralMix([yellow, ultramarine], [50, 50])!.rgb;
  assert.ok(green.g > green.r && green.g > green.b, "yellow + blue should be green");

  const orange = predictSpectralMix([red, yellow], [50, 50])!.rgb;
  assert.ok(orange.r > orange.g && orange.g > orange.b, "red + yellow should be orange");

  const pink = predictSpectralMix([white, red], [90, 10])!.rgb;
  const pure = predictSpectralMix([white, red], [10, 90])!.rgb;
  assert.ok(pink.g > pure.g + 60, "more white should be much lighter");
});

test("the mix responds to quantities, and only to their ratio", () => {
  const [white, , red] = starterPaints();
  const light = predictSpectralMix([white, red], [80, 20])!.hex;
  const dark = predictSpectralMix([white, red], [20, 80])!.hex;
  assert.notEqual(light, dark);
  assert.equal(predictSpectralMix([white, red], [1, 1])!.hex, predictSpectralMix([white, red], [40, 40])!.hex);
  assert.equal(predictSpectralMix([white, red], [0, 0]), null);
});

test("mixSpectralReflectance stays within 0-1 and darkens a subtractive blend", () => {
  const red = paint("red", "Red", "#FF0000");
  const blue = paint("blue", "Blue", "#0000FF");
  const mixed = mixSpectralReflectance([red, blue], [0.5, 0.5]);
  assert.ok(mixed.length > 0 && mixed.every((value) => value >= 0 && value <= 1));
  assert.ok(mixed.some((value) => value > 0.05 && value < 0.95));
});

test("roundPercentages always adds up to exactly 100", () => {
  for (const input of [[1, 1, 1], [50, 30, 20], [33, 33, 34], [7, 5, 3, 1], [100], [0.2, 0.7]]) {
    assert.equal(roundPercentages(input).reduce((sum, value) => sum + value, 0), 100);
  }
});

/* ------------------------------ recipe search ------------------------------ */

test("searchPaintRecipes returns a tube straight from the box when the target is that tube", () => {
  const [best] = searchPaintRecipes(starterPaints(), "#C5462D");
  assert.equal(best.recipe.length, 1);
  assert.equal(best.recipe[0].paint.name, "Cadmium Red");
  assert.ok(best.deltaE < 0.5);
});

test("searchPaintRecipes finds sensible, valid recipes for a mixed colour", () => {
  const results = searchPaintRecipes(starterPaints(), "#C38757");
  assert.ok(results.length >= 2);

  for (const recipe of results) {
    assert.equal(recipe.percentages.reduce((sum, value) => sum + value, 0), 100, "percentages must total 100");
    assert.ok(recipe.percentages.every((value) => Number.isInteger(value) && value > 0));
    assert.equal(recipe.recipe.length, recipe.percentages.length);
    assert.ok(Number.isFinite(recipe.deltaE));
  }

  assert.ok(results[0].deltaE < 3, `best match should be close, got ΔE ${results[0].deltaE}`);
  for (let index = 1; index < results.length; index += 1) {
    // sorted best-first once the small preference for simpler recipes is accounted for
    assert.ok(results[index].deltaE + 0.5 * results[index].recipe.length >= results[0].deltaE);
  }
});

test("a recipe's reported prediction is what mixing those percentages actually gives", () => {
  const [best] = searchPaintRecipes(starterPaints(), "#C38757");
  const mixed = predictSpectralMix(best.recipe.map((entry) => entry.paint), best.percentages)!;
  assert.equal(mixed.hex, best.predictedHex);
});

test("recipes only use the paints they were given", () => {
  const limited = starterPaints().filter((entry) => ["white", "red", "yellow"].includes(entry.id));
  for (const recipe of searchPaintRecipes(limited, "#F2A65A")) {
    assert.ok(recipe.recipe.every((entry) => ["white", "red", "yellow"].includes(entry.paint.id)));
  }
  assert.deepEqual(searchPaintRecipes([], "#F2A65A"), []);
});
