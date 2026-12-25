"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, ImageUp, Palette, Plus, Trash2 } from "lucide-react";
import {
  buildPaletteFromImageData,
  deltaE2000,
  getColorName,
  hexToRgb,
  mixPaints,
  rgbToHex,
  rgbToHsl,
  rgbToLab,
  rgbToOklab,
  sampleAverageColorFromImageData,
  type PaintIngredient,
  type PaletteSwatch,
} from "@/lib/color-science";
import {
  createEstimatedPaintDefinition,
  describeDeltaE,
  predictSpectralMix,
  roundPercentages,
  searchPaintRecipes,
  type RecipeCandidate,
} from "@/lib/paint-spectral";

const starterPalette = [
  { id: "titanium-white", name: "Titanium White", hex: "#F6F2ED" },
  { id: "ivory-black", name: "Ivory Black", hex: "#1E1B1A" },
  { id: "cadmium-red", name: "Cadmium Red", hex: "#C5462D" },
  { id: "alizarin-crimson", name: "Alizarin Crimson", hex: "#A62639" },
  { id: "cadmium-yellow", name: "Cadmium Yellow", hex: "#E9B630" },
  { id: "yellow-ochre", name: "Yellow Ochre", hex: "#C79A45" },
  { id: "ultramarine-blue", name: "Ultramarine Blue", hex: "#2D4D9C" },
  { id: "cerulean-blue", name: "Cerulean Blue", hex: "#4E8CC7" },
  { id: "phthalo-blue", name: "Phthalo Blue", hex: "#1C5AA6" },
  { id: "burnt-sienna", name: "Burnt Sienna", hex: "#A85535" },
  { id: "burnt-umber", name: "Burnt Umber", hex: "#6A3D2B" },
  { id: "raw-umber", name: "Raw Umber", hex: "#6D5B42" },
  { id: "sap-green", name: "Sap Green", hex: "#5E7B47" },
  { id: "viridian", name: "Viridian", hex: "#2B7A62" },
];

const starterHexes = new Set(starterPalette.map((paint) => paint.hex.toUpperCase()));

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Unable to load the image."));
    image.src = src;
  });
}

/**
 * Maps a click to a canvas pixel. The canvas is drawn with `object-contain`, so when the image's
 * aspect ratio differs from the box there is empty letterbox space that must not count.
 */
function getCanvasPoint(canvas: HTMLCanvasElement, event: React.MouseEvent<HTMLCanvasElement>) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / canvas.width, rect.height / canvas.height);
  const drawnWidth = canvas.width * scale;
  const drawnHeight = canvas.height * scale;
  const offsetX = (rect.width - drawnWidth) / 2;
  const offsetY = (rect.height - drawnHeight) / 2;

  const localX = event.clientX - rect.left - offsetX;
  const localY = event.clientY - rect.top - offsetY;
  if (localX < 0 || localY < 0 || localX >= drawnWidth || localY >= drawnHeight) {
    return null;
  }

  return {
    x: Math.min(canvas.width - 1, Math.floor((localX / drawnWidth) * canvas.width)),
    y: Math.min(canvas.height - 1, Math.floor((localY / drawnHeight) * canvas.height)),
  };
}

function createColourState(hex: string) {
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb);
  const lab = rgbToLab(rgb);
  const oklab = rgbToOklab(rgb);

  return {
    hex: rgbToHex(rgb),
    rgb,
    hsl,
    lab,
    oklab,
    label: getColorName(rgbToHex(rgb)),
  };
}

export default function ColourStudioClient() {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [selectedColour, setSelectedColour] = useState(createColourState("#A65D3D"));
  const [palette, setPalette] = useState<PaletteSwatch[]>([]);
  const [enabledPaints, setEnabledPaints] = useState<string[]>(starterPalette.map((paint) => paint.id));
  const [targetHex, setTargetHex] = useState("#C38757");
  const [sampleRadius, setSampleRadius] = useState(0);
  const [mixIngredients, setMixIngredients] = useState<PaintIngredient[]>([
    { id: "titanium-white", name: "Titanium White", hex: "#F6F2ED", quantity: 50 },
    { id: "alizarin-crimson", name: "Alizarin Crimson", hex: "#A62639", quantity: 30 },
    { id: "cadmium-yellow", name: "Cadmium Yellow", hex: "#E9B630", quantity: 20 },
  ]);
  const [copied, setCopied] = useState<string | null>(null);
  const [status, setStatus] = useState("Upload an image and click a pixel to pick a colour.");
  const [mixMode, setMixMode] = useState<"approximate" | "spectral">("spectral");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!sourceUrl) return;

    let cancelled = false;

    async function renderImage() {
      const currentSourceUrl = sourceUrl;
      if (!currentSourceUrl) return;

      const image = await loadImage(currentSourceUrl);
      if (cancelled) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const maxWidth = 780;
      const scale = Math.min(maxWidth / image.width, 1);
      const width = Math.max(1, Math.round(image.width * scale));
      const height = Math.max(1, Math.round(image.height * scale));

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, 0, 0, width, height);

      const data = ctx.getImageData(0, 0, width, height);
      const extracted = buildPaletteFromImageData(data, 5);
      setPalette(extracted);
    }

    renderImage();
    return () => {
      cancelled = true;
    };
  }, [sourceUrl]);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setStatus("Please upload a valid image file.");
      return;
    }

    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    const url = URL.createObjectURL(file);
    setSourceUrl(url);
    setStatus(`${file.name} uploaded. Click the image to pick a colour.`);
    event.target.value = "";
  };

  const handlePickColour = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const point = getCanvasPoint(canvas, event);
    if (!point) return;

    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;

    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const sample = sampleAverageColorFromImageData(imageData, point.x, point.y, sampleRadius === 0 ? 0 : sampleRadius === 1 ? 2 : 7);
    if (!sample) {
      setStatus("That spot is transparent. Pick another point.");
      return;
    }

    const hex = rgbToHex(sample);
    const next = createColourState(hex);
    setSelectedColour(next);
    setTargetHex(hex);
    setStatus(`${next.label} selected from the image.`);
  };

  const copyValue = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      window.setTimeout(() => setCopied(null), 900);
    } catch {
      setCopied(value);
      window.setTimeout(() => setCopied(null), 900);
    }
  };

  const updateIngredient = (id: string, field: "hex" | "name" | "quantity", value: string | number) => {
    setMixIngredients((prev) => prev.map((ingredient) => (ingredient.id === id ? { ...ingredient, [field]: value } : ingredient)));
  };

  const removeIngredient = (id: string) => {
    setMixIngredients((prev) => (prev.length > 1 ? prev.filter((ingredient) => ingredient.id !== id) : prev));
  };

  const addIngredient = () => {
    setMixIngredients((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        name: `Custom ${prev.length + 1}`,
        hex: "#DDAA6A",
        quantity: 15,
      },
    ]);
  };

  const togglePaint = (id: string) => {
    setEnabledPaints((prev) => (prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id]));
  };

  const loadRecipe = (recipe: RecipeCandidate) => {
    setMixIngredients(
      recipe.recipe.map((entry, index) => ({
        id: entry.paint.id,
        name: entry.paint.name,
        hex: entry.paint.hex,
        quantity: recipe.percentages[index],
      })),
    );
  };

  // --- Recipe search: every enabled paint in the box, plus any custom paints added to the mixer ---
  const deferredTarget = useDeferredValue(targetHex);
  const customPaints = mixIngredients.filter((ingredient) => !starterHexes.has(ingredient.hex.toUpperCase()));
  const paintBoxSpec = JSON.stringify([
    ...starterPalette.filter((paint) => enabledPaints.includes(paint.id)),
    ...customPaints.map(({ id, name, hex }) => ({ id, name, hex })),
  ]);

  const recipes = useMemo(() => {
    const box = JSON.parse(paintBoxSpec) as { id: string; name: string; hex: string }[];
    const paints = box.map((paint) => createEstimatedPaintDefinition(paint.id, paint.name, "Studio Palette", "oil", paint.hex));
    return searchPaintRecipes(paints, deferredTarget, 3, 5).slice(0, 3);
  }, [paintBoxSpec, deferredTarget]);
  const isSearching = deferredTarget !== targetHex;

  // --- Mixer: predicts the colour of the quantities set below (this is what the sliders control) ---
  const quantities = mixIngredients.map((ingredient) => Math.max(ingredient.quantity, 0));
  const mixPercentages = roundPercentages(quantities);
  const spectralMix = predictSpectralMix(
    mixIngredients.map((ingredient) => createEstimatedPaintDefinition(ingredient.id, ingredient.name, "Studio Palette", "oil", ingredient.hex)),
    quantities,
  );
  const quickMix = mixPaints(mixIngredients.map((ingredient) => ({ hex: ingredient.hex, quantity: ingredient.quantity })));
  const mixResultHex = mixMode === "spectral" ? (spectralMix?.hex ?? quickMix.hex) : quickMix.hex;
  const mixDeltaE = deltaE2000(rgbToLab(hexToRgb(targetHex)), rgbToLab(hexToRgb(mixResultHex)));
  const bestRecipe = recipes[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 rounded-2xl border border-[#D1DBED] bg-[#F6F9FD] p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#536180]">Colour Studio</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1E253A] sm:text-3xl">Discover and mix colour</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={() => inputRef.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#9AA8C6] bg-[#E3EBF7] px-3 py-2 text-sm font-medium text-[#232B41]">
              <ImageUp className="h-4 w-4" />
              Upload image
            </button>
            <button onClick={addIngredient} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#2F55A8] px-3 py-2 text-sm font-medium text-[#F2F6FC]">
              <Plus className="h-4 w-4" />
              Add paint
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="space-y-4 rounded-2xl border border-[#D3DDEE] bg-[#F8FAFD] p-4 shadow-sm">
          <div className="rounded-xl border border-dashed border-[#AEBBD5] bg-[#FCFDFE] p-4 text-center">
            <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleUpload} />
            <p className="text-sm text-[#3D4864]">{status}</p>
          </div>

          {sourceUrl ? (
            <div className="space-y-3">
              <div className="h-[300px] overflow-hidden rounded-2xl border border-[#CAD5E9] bg-[#EDF2FA] sm:h-[360px]">
                <canvas ref={canvasRef} onClick={handlePickColour} className="h-full w-full cursor-crosshair object-contain" />
              </div>

              <div className="rounded-xl border border-[#D2DCEE] bg-[#FFFFFF] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4F5C7B]">Selected colour</div>
                  <button onClick={() => copyValue(selectedColour.hex)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#BBC6DE] bg-[#EFF4FB] px-3 py-2 text-xs font-medium text-[#2A324B]">
                    {copied === selectedColour.hex ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy HEX
                  </button>
                </div>
                <div className="flex items-center gap-4">
                  <div className="h-20 w-20 rounded-2xl border border-[#D1DBED] shadow-inner" style={{ background: selectedColour.hex }} />
                  <div className="space-y-1 text-sm text-[#2A334B]">
                    <div><span className="font-medium">HEX:</span> {selectedColour.hex}</div>
                    <div><span className="font-medium">RGB:</span> {selectedColour.rgb.r}, {selectedColour.rgb.g}, {selectedColour.rgb.b}</div>
                    <div><span className="font-medium">HSL:</span> {selectedColour.hsl.h}°, {selectedColour.hsl.s}%, {selectedColour.hsl.l}%</div>
                    <div><span className="font-medium">Name:</span> {selectedColour.label}</div>
                  </div>
                </div>
                <a
                  href="#recipe-finder"
                  className="mt-4 flex min-h-11 items-center justify-center rounded-xl bg-[#2F55A8] px-4 py-2 text-sm font-medium text-[#F2F6FC] lg:hidden"
                >
                  See how to mix this colour ↓
                </a>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#B4C0D8] bg-[#FBFCFE] p-10 text-center text-[#3F4A67]">
              No photograph loaded yet.
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-[#D3DDEE] bg-[#F8FAFD] p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#515E7D]">Palette extractor</div>
              <div className="rounded-full border border-[#B9C5DC] bg-[#E8EFF9] px-2 py-1 text-xs text-[#333C56]">{palette.length} swatches</div>
            </div>
            <div className="mb-3">
              <label htmlFor="sampling-radius" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.2em] text-[#515E7D]">
                Picker sampling
              </label>
              <select
                id="sampling-radius"
                value={sampleRadius}
                onChange={(event) => setSampleRadius(Number(event.target.value))}
                className="w-full rounded-lg border border-[#CFD9EC] bg-[#FFFFFF] px-2 py-2 text-sm text-[#2A334B]"
              >
                <option value={0}>1×1 pixel</option>
                <option value={1}>5×5 average</option>
                <option value={2}>15×15 average</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {palette.length > 0 ? (
                palette.map((swatch) => (
                  <button
                    key={`${swatch.hex}-${swatch.label}`}
                    onClick={() => {
                      setTargetHex(swatch.hex);
                      setSelectedColour(createColourState(swatch.hex));
                    }}
                    className="rounded-xl border border-[#CBD6E9] bg-[#FFFFFF] p-2 text-left transition hover:border-[#72809F]"
                  >
                    <div className="mb-2 h-16 rounded-lg border border-[#D0DAEC]" style={{ background: swatch.hex }} />
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-medium text-[#283047]">{swatch.hex}</div>
                        <div className="text-[11px] text-[#4A5675]">{swatch.label} · {Math.max(1, Math.round(swatch.share * 100))}% of image</div>
                      </div>
                      <Copy className="h-3.5 w-3.5 text-[#45506E]" />
                    </div>
                  </button>
                ))
              ) : (
                <div className="col-span-2 rounded-xl border border-dashed border-[#C0CCE2] bg-[#FCFDFE] p-5 text-sm text-[#444F6C]">
                  Extracted colours will appear here after uploading an image.
                </div>
              )}
            </div>
          </div>

          <div id="recipe-finder" className="rounded-2xl border border-[#D3DDEE] bg-[#F8FAFD] p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#515E7D]">Recipe finder</div>
              {isSearching ? <div className="text-[11px] text-[#536180]">Searching…</div> : null}
            </div>

            <div className="mb-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#D1DBED] bg-[#FFFFFF] p-3">
                <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.15em] text-[#556382]">
                  <span>Target</span>
                  <button onClick={() => copyValue(targetHex)} className="-my-2 inline-flex min-h-10 items-center gap-1 px-1 text-[#363F5B]">
                    {copied === targetHex ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {targetHex}
                  </button>
                </div>
                <div className="h-14 rounded-lg border border-[#CFD9EC]" style={{ background: targetHex }} />
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[#2C354E]">
                  <span>{createColourState(targetHex).label}</span>
                  <input
                    type="color"
                    aria-label="Choose target colour"
                    value={targetHex.toLowerCase()}
                    onChange={(event) => {
                      setTargetHex(event.target.value.toUpperCase());
                      setSelectedColour(createColourState(event.target.value));
                    }}
                    className="h-10 w-11 shrink-0 rounded border border-[#B0BCD6] bg-white p-0"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#D1DBED] bg-[#FFFFFF] p-3">
                <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.15em] text-[#556382]">
                  <span>Best mix</span>
                  <span className="text-[#363F5B]">{bestRecipe?.predictedHex ?? "—"}</span>
                </div>
                <div className="h-14 rounded-lg border border-[#CFD9EC]" style={{ background: bestRecipe?.predictedHex ?? "#EFE8E0" }} />
                <div className="mt-2 text-xs text-[#2C354E]">
                  {bestRecipe ? `${describeDeltaE(bestRecipe.deltaE)} · ΔE ${bestRecipe.deltaE.toFixed(1)}` : "Select at least one paint"}
                </div>
              </div>
            </div>

            {recipes.length > 0 ? (
              <div className="space-y-2 text-sm text-[#2B334C]">
                {recipes.map((recipe, recipeIndex) => {
                  const partsAreFaithful = recipe.recipe.length > 1 && recipe.partsDeltaE <= recipe.deltaE + 1.5;
                  return (
                    <div key={recipe.recipe.map((entry) => entry.paint.id).join("|")} className="rounded-xl border border-[#D3DDEF] bg-[#FFFFFF] p-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#4C5876]">
                          {recipeIndex === 0 ? "Best recipe" : `Alternative ${recipeIndex}`}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-[#4A5674]">
                          <span className="h-4 w-4 rounded border border-[#CFD9EC]" style={{ background: recipe.predictedHex }} />
                          ΔE {recipe.deltaE.toFixed(1)}
                        </div>
                      </div>

                      <div className="mb-2 flex h-3 overflow-hidden rounded-full border border-[#CFD9EC]">
                        {recipe.recipe.map((entry, index) => (
                          <div key={entry.paint.id} style={{ background: entry.paint.hex, width: `${recipe.percentages[index]}%` }} title={`${entry.paint.name} ${recipe.percentages[index]}%`} />
                        ))}
                      </div>

                      <ul className="space-y-1">
                        {recipe.recipe.map((entry, index) => (
                          <li key={entry.paint.id} className="flex items-center gap-2">
                            <span className="h-3.5 w-3.5 shrink-0 rounded border border-[#CFD9EC]" style={{ background: entry.paint.hex }} />
                            <span className="flex-1">{entry.paint.name}</span>
                            <span className="font-medium tabular-nums">{recipe.percentages[index]}%</span>
                          </li>
                        ))}
                      </ul>

                      {partsAreFaithful ? (
                        <div className="mt-2 text-[11px] text-[#4A5674]">
                          Easy measuring: <span className="font-medium">{recipe.parts.join(" : ")}</span> parts
                          {recipe.partsDeltaE > recipe.deltaE + 0.3 ? ` (ΔE ${recipe.partsDeltaE.toFixed(1)})` : ""}
                        </div>
                      ) : null}

                      <button
                        onClick={() => loadRecipe(recipe)}
                        className="mt-3 min-h-11 w-full rounded-lg border border-[#9AA8C6] bg-[#E3EBF7] px-3 py-2 text-sm font-medium text-[#232B41] sm:w-auto"
                      >
                        Load into mixer
                      </button>
                    </div>
                  );
                })}
                <p className="text-[10px] uppercase tracking-[0.12em] text-[#515E7D]">
                  Percentages are by volume. Pigment spectra are estimated from on-screen colour, so treat the recipe as a starting point and adjust on the palette.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#C0CCE2] bg-[#FCFDFE] p-4 text-sm text-[#444F6C]">
                Turn on at least one paint in your paint box below to get a recipe.
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#D3DDEE] bg-[#F8FAFD] p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#515E7D]">Virtual paint mixer</div>
              <div className="flex items-center gap-1 rounded-full border border-[#B9C5DC] bg-[#E8EFF9] p-1 text-[10px] font-medium uppercase tracking-[0.15em] text-[#333C56]">
                <button
                  type="button"
                  onClick={() => setMixMode("approximate")}
                  className={`min-h-9 rounded-full px-3 py-2 transition ${mixMode === "approximate" ? "bg-[#FFFFFF] text-[#252D43] shadow-sm" : "text-[#495572]"}`}
                >
                  Quick
                </button>
                <button
                  type="button"
                  onClick={() => setMixMode("spectral")}
                  className={`min-h-9 rounded-full px-3 py-2 transition ${mixMode === "spectral" ? "bg-[#FFFFFF] text-[#252D43] shadow-sm" : "text-[#495572]"}`}
                >
                  Spectral
                </button>
              </div>
            </div>

            <div className="mb-4 rounded-xl border border-[#D1DBED] bg-[#FFFFFF] p-3">
              <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.15em] text-[#556382]">
                <span>Result of your mix</span>
                <button onClick={() => copyValue(mixResultHex)} className="-my-2 inline-flex min-h-10 items-center gap-1 px-1 text-[#363F5B]">
                  {copied === mixResultHex ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {mixResultHex}
                </button>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl border border-[#CFD9EC]" style={{ background: mixResultHex }} />
                <div className="h-12 w-12 rounded-xl border border-[#CFD9EC]" style={{ background: targetHex }} title="Target" />
                <div className="flex-1 text-sm text-[#2C354E]">
                  {describeDeltaE(mixDeltaE)}
                  <div className="text-[11px] text-[#4A5674]">ΔE {mixDeltaE.toFixed(1)} from target · {mixMode === "spectral" ? "pigment model" : "quick RGB blend"}</div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {mixIngredients.map((ingredient, index) => (
                <div key={ingredient.id} className="rounded-xl border border-[#D1DCED] bg-[#FFFFFF] p-3">
                  <div className="mb-2 flex items-center gap-2">
                    <input type="color" value={ingredient.hex.toLowerCase()} onChange={(event) => updateIngredient(ingredient.id, "hex", event.target.value.toUpperCase())} className="h-10 w-12 shrink-0 rounded-md border border-[#B0BCD6] bg-white p-0" />
                    <input value={ingredient.name} onChange={(event) => updateIngredient(ingredient.id, "name", event.target.value)} className="min-w-0 w-full rounded-lg border border-[#D2DCEE] bg-[#FDFDFE] px-2 py-2 text-sm" />
                    <button onClick={() => removeIngredient(ingredient.id)} aria-label={`Remove ${ingredient.name}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#B0BCD6] text-[#404B68]">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-[1fr_70px] gap-2">
                    <input type="range" min={1} max={100} value={ingredient.quantity} onChange={(event) => updateIngredient(ingredient.id, "quantity", Number(event.target.value))} className="h-10 w-full accent-[#2F55A8]" />
                    <input type="number" min={1} max={100} value={ingredient.quantity} onChange={(event) => updateIngredient(ingredient.id, "quantity", Math.min(100, Math.max(0, Number(event.target.value) || 0)))} className="min-w-0 rounded-lg border border-[#D3DDEE] bg-[#FDFDFE] px-2 py-2 text-sm" />
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] uppercase tracking-[0.15em] text-[#4A5674]">
                    <span>{mixPercentages[index] ?? 0}% of mix</span>
                    <span>{ingredient.hex}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#D3DDEE] bg-[#F8FAFD] p-4 shadow-sm">
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#515E7D]">
              <Palette className="h-3.5 w-3.5" />
              Your paint box
            </div>
            <p className="mb-3 text-[11px] text-[#536180]">Recipes only use the paints that are switched on. Turn off any tubes you don&apos;t own.</p>
            <div className="grid grid-cols-2 gap-2">
              {starterPalette.map((paint) => {
                const enabled = enabledPaints.includes(paint.id);
                return (
                  <button
                    key={paint.id}
                    type="button"
                    aria-pressed={enabled}
                    onClick={() => togglePaint(paint.id)}
                    className={`flex items-center gap-2 rounded-lg border p-2 text-left text-xs text-[#2A324A] transition ${enabled ? "border-[#72809F] bg-[#FFFFFF]" : "border-[#D0DAED] bg-[#EBF1FA] opacity-50"}`}
                  >
                    <div className="h-8 w-8 shrink-0 rounded-md border border-[#CBD6EA]" style={{ background: paint.hex }} />
                    <span className="flex-1">{paint.name}</span>
                    {enabled ? <Check className="h-3.5 w-3.5 shrink-0 text-[#2F55A8]" /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
