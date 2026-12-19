"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, ImageUp, Palette, Plus, Trash2 } from "lucide-react";
import {
  buildPaletteFromImageData,
  getColorName,
  hexToRgb,
  mixPaints,
  rgbToHex,
  rgbToHsl,
  rgbToLab,
  rgbToOklab,
  sampleAverageColorFromImageData,
  type PaintIngredient,
} from "@/lib/color-science";
import { createEstimatedPaintDefinition, searchPaintRecipes } from "@/lib/paint-spectral";

const starterPalette = [
  { name: "Titanium White", hex: "#F6F2ED" },
  { name: "Ivory Black", hex: "#1E1B1A" },
  { name: "Cadmium Red", hex: "#C5462D" },
  { name: "Alizarin Crimson", hex: "#A62639" },
  { name: "Cadmium Yellow", hex: "#E9B630" },
  { name: "Yellow Ochre", hex: "#C79A45" },
  { name: "Ultramarine Blue", hex: "#2D4D9C" },
  { name: "Cerulean Blue", hex: "#4E8CC7" },
  { name: "Phthalo Blue", hex: "#1C5AA6" },
  { name: "Burnt Sienna", hex: "#A85535" },
  { name: "Burnt Umber", hex: "#6A3D2B" },
  { name: "Raw Umber", hex: "#6D5B42" },
  { name: "Sap Green", hex: "#5E7B47" },
  { name: "Viridian", hex: "#2B7A62" },
];

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Unable to load the image."));
    image.src = src;
  });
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
  const [palette, setPalette] = useState<{ hex: string; rgb: { r: number; g: number; b: number }; label: string }[]>([]);
  const [targetHex, setTargetHex] = useState("#C38757");
  const [sampleRadius, setSampleRadius] = useState(0);
  const [mixIngredients, setMixIngredients] = useState<PaintIngredient[]>([
    { id: "1", name: "Titanium White", hex: "#F6F2ED", quantity: 50 },
    { id: "2", name: "Alizarin Crimson", hex: "#A62639", quantity: 30 },
    { id: "3", name: "Cadmium Yellow", hex: "#E9B630", quantity: 20 },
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

    const url = URL.createObjectURL(file);
    setSourceUrl(url);
    setStatus(`${file.name} uploaded. Click the image to pick a colour.`);
  };

  const handlePickColour = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = Math.min(canvas.width - 1, Math.max(0, ((event.clientX - rect.left) / rect.width) * canvas.width));
    const y = Math.min(canvas.height - 1, Math.max(0, ((event.clientY - rect.top) / rect.height) * canvas.height));

    const context = canvas.getContext("2d");
    if (!context) return;

    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const sample = sampleAverageColorFromImageData(imageData, x, y, sampleRadius === 0 ? 0 : sampleRadius === 1 ? 2 : 7);
    const rgb = sample ?? { r: 0, g: 0, b: 0 };
    const hex = rgbToHex(rgb);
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
        id: `${Date.now()}`,
        name: `Custom ${prev.length + 1}`,
        hex: "#DDAA6A",
        quantity: 15,
      },
    ]);
  };

  const totalQuantity = mixIngredients.reduce((sum, item) => sum + Math.max(item.quantity, 0), 0);
  const simulatedMix = mixPaints(
    mixIngredients.map((paint) => ({ hex: paint.hex, quantity: paint.quantity })),
    targetHex,
  );
  const candidatePaints = mixIngredients.map((ingredient) =>
    createEstimatedPaintDefinition(ingredient.id, ingredient.name, "Studio Palette", "oil", ingredient.hex),
  );
  const recipeCandidates = searchPaintRecipes(candidatePaints, targetHex, 3, 10);
  const topRecipes = recipeCandidates.slice(0, 3);
  const activePrediction = mixMode === "approximate" ? simulatedMix.hex : topRecipes[0]?.predictedHex ?? targetHex;
  const activePredictionLabel =
    mixMode === "approximate" ? "Approximate digital mix" : topRecipes[0] ? "Top spectral recommendation" : "No spectral match yet";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 rounded-2xl border border-[#e4d6c7] bg-[#f7f3ee] p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#7a685d]">Colour Studio</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#201b1a]">Discover and mix colour</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={() => inputRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-[#d4b391] bg-[#f1e6d9] px-3 py-2 text-sm font-medium text-[#2a231f]">
              <ImageUp className="h-4 w-4" />
              Upload image
            </button>
            <button onClick={addIngredient} className="inline-flex items-center gap-2 rounded-xl bg-[#2f2421] px-3 py-2 text-sm font-medium text-[#f5f1ed]">
              <Plus className="h-4 w-4" />
              Add paint
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr,0.85fr]">
        <section className="space-y-4 rounded-2xl border border-[#e5d8c6] bg-[#f8f4f0] p-4 shadow-sm">
          <div className="rounded-xl border border-dashed border-[#d6c0a7] bg-[#faf7f3] p-4 text-center">
            <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleUpload} />
            <p className="text-sm text-[#554c47]">{status}</p>
          </div>

          {sourceUrl ? (
            <div className="space-y-3">
              <div className="h-[360px] overflow-hidden rounded-2xl border border-[#e0d0bb] bg-[#f3eee8]">
                <canvas ref={canvasRef} onClick={handlePickColour} className="h-full w-full cursor-crosshair object-contain" />
              </div>

              <div className="rounded-xl border border-[#e5d7c6] bg-[#fffdfb] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7b6055]">Selected colour</div>
                  <button onClick={() => copyValue(selectedColour.hex)} className="inline-flex items-center gap-2 rounded-lg border border-[#d9c7b5] bg-[#f6efe7] px-2 py-1 text-xs font-medium text-[#382d2a]">
                    {copied === selectedColour.hex ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy HEX
                  </button>
                </div>
                <div className="flex items-center gap-4">
                  <div className="h-20 w-20 rounded-2xl border border-[#e5d6c4] shadow-inner" style={{ background: selectedColour.hex }} />
                  <div className="space-y-1 text-sm text-[#352f2d]">
                    <div><span className="font-medium">HEX:</span> {selectedColour.hex}</div>
                    <div><span className="font-medium">RGB:</span> {selectedColour.rgb.r}, {selectedColour.rgb.g}, {selectedColour.rgb.b}</div>
                    <div><span className="font-medium">HSL:</span> {selectedColour.hsl.h}°, {selectedColour.hsl.s}%, {selectedColour.hsl.l}%</div>
                    <div><span className="font-medium">Name:</span> {selectedColour.label}</div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#d8c3aa] bg-[#faf6f2] p-10 text-center text-[#5b4d48]">
              No photograph loaded yet.
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-[#e5d8c6] bg-[#f8f4f0] p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a645c]">Palette extractor</div>
              <div className="rounded-full border border-[#d9c6b3] bg-[#f5eadb] px-2 py-1 text-xs text-[#4a3a36]">{palette.length} swatches</div>
            </div>
            <div className="mb-3">
              <label htmlFor="sampling-radius" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7a645c]">
                Picker sampling
              </label>
              <select
                id="sampling-radius"
                value={sampleRadius}
                onChange={(event) => setSampleRadius(Number(event.target.value))}
                className="w-full rounded-lg border border-[#e3d4c2] bg-[#fffdfb] px-2 py-2 text-sm text-[#352f2d]"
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
                    className="rounded-xl border border-[#e2d1ba] bg-[#fffdfb] p-2 text-left transition hover:border-[#b88262]"
                  >
                    <div className="mb-2 h-16 rounded-lg border border-[#e4d5c5]" style={{ background: swatch.hex }} />
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-medium text-[#312a29]">{swatch.hex}</div>
                        <div className="text-[11px] text-[#685d5a]">{swatch.label}</div>
                      </div>
                      <Copy className="h-3.5 w-3.5 text-[#625553]" />
                    </div>
                  </button>
                ))
              ) : (
                <div className="col-span-2 rounded-xl border border-dashed border-[#decab0] bg-[#faf7f4] p-5 text-sm text-[#5f5450]">
                  Extracted colours will appear here after uploading an image.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#e5d8c6] bg-[#f8f4f0] p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a645c]">Virtual paint mixer</div>
              <div className="flex items-center gap-2 rounded-full border border-[#d9c6b3] bg-[#f5eadb] p-1 text-[10px] font-medium uppercase tracking-[0.15em] text-[#4a3a36]">
                <button
                  type="button"
                  onClick={() => setMixMode("approximate")}
                  className={`rounded-full px-2 py-1 transition ${mixMode === "approximate" ? "bg-[#fffdfb] text-[#2e2523] shadow-sm" : "text-[#655b57]"}`}
                >
                  Quick
                </button>
                <button
                  type="button"
                  onClick={() => setMixMode("spectral")}
                  className={`rounded-full px-2 py-1 transition ${mixMode === "spectral" ? "bg-[#fffdfb] text-[#2e2523] shadow-sm" : "text-[#655b57]"}`}
                >
                  Spectral
                </button>
              </div>
            </div>

            <div className="mb-4 space-y-3">
              <div className="rounded-xl border border-[#e5d6c7] bg-[#fffdfb] p-3">
                <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.15em] text-[#776c66]">
                  <span>Target</span>
                  <button onClick={() => copyValue(targetHex)} className="inline-flex items-center gap-1 text-[#4d403d]">
                    {copied === targetHex ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {targetHex}
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl border border-[#e3d4c4]" style={{ background: targetHex }} />
                  <div className="flex-1 text-sm text-[#3a312f]">{createColourState(targetHex).label}</div>
                </div>
              </div>

              <div className="rounded-xl border border-[#e5d6c7] bg-[#fffdfb] p-3">
                <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.15em] text-[#776c66]">
                  <span>Result</span>
                  <button onClick={() => copyValue(activePrediction)} className="inline-flex items-center gap-1 text-[#4d403d]">
                    {copied === activePrediction ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {activePrediction}
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl border border-[#e3d4c4]" style={{ background: activePrediction }} />
                  <div className="flex-1 text-sm text-[#3a312f]">{activePredictionLabel}</div>
                </div>
              </div>

              {topRecipes.length > 0 ? (
                <div className="rounded-xl border border-[#d8c5b2] bg-[#f8f3ee] p-3">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#685d59]">
                    Spectral recipe matches
                  </div>
                  <div className="mb-2 text-[10px] uppercase tracking-[0.16em] text-[#7a645c]">
                    Estimated reflectance model • not lab-measured pigment data
                  </div>
                  <div className="space-y-2 text-sm text-[#372f2d]">
                    {topRecipes.map((recipe, index) => (
                      <div key={`${recipe.predictedHex}-${index}`} className="rounded-lg border border-[#ead7c4] bg-[#fffdfb] p-2">
                        <div className="font-medium">
                          {recipe.recipe
                            .map((entry) => `${entry.paint.name} ${Math.round(entry.proportion * 100)}%`)
                            .join(" + ")}
                        </div>
                        <div className="mt-1 text-[10px] uppercase tracking-[0.12em] text-[#6a5f5b]">
                          Exact proportions: {recipe.recipe.map((entry) => `${entry.paint.name} ${(entry.proportion * 100).toFixed(0)}%`).join(" • ")}
                        </div>
                        <div className="mt-1 text-[11px] text-[#655d5a]">
                          Predicted {recipe.predictedHex} • ΔE00 {recipe.deltaE.toFixed(1)} • {recipe.source}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="space-y-3">
              {mixIngredients.map((ingredient) => (
                <div key={ingredient.id} className="rounded-xl border border-[#e6d6c7] bg-[#fffdfb] p-3">
                  <div className="mb-2 flex items-center gap-2">
                    <input type="color" value={ingredient.hex} onChange={(event) => updateIngredient(ingredient.id, "hex", event.target.value)} className="h-10 w-12 rounded-md border border-[#d7c1a4] bg-white p-0" />
                    <input value={ingredient.name} onChange={(event) => updateIngredient(ingredient.id, "name", event.target.value)} className="w-full rounded-lg border border-[#e6d7ca] bg-[#fbf7f5] px-2 py-1.5 text-sm" />
                    <button onClick={() => removeIngredient(ingredient.id)} className="rounded-lg border border-[#d8c0ab] p-1.5 text-[#634d43]">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-[1fr,70px] gap-2">
                    <input type="range" min={1} max={100} value={ingredient.quantity} onChange={(event) => updateIngredient(ingredient.id, "quantity", Number(event.target.value))} className="w-full accent-[#6d4335]" />
                    <input type="number" min={1} max={100} value={ingredient.quantity} onChange={(event) => updateIngredient(ingredient.id, "quantity", Number(event.target.value || 0))} className="rounded-lg border border-[#e7d7ca] bg-[#fbf7f5] px-2 py-1.5 text-sm" />
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] uppercase tracking-[0.15em] text-[#665d5a]">
                    <span>{Math.round((ingredient.quantity / Math.max(totalQuantity, 1)) * 100)}%</span>
                    <span>{ingredient.hex}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#e5d8c6] bg-[#f8f4f0] p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#7a645c]">
              <Palette className="h-3.5 w-3.5" />
              Starter palette
            </div>
            <div className="grid grid-cols-2 gap-2">
              {starterPalette.map((paint) => (
                <button
                  key={paint.name}
                  onClick={() => {
                    setMixIngredients((prev) => [{ ...prev[0], name: paint.name, hex: paint.hex, quantity: 35 }, ...prev.slice(1)]);
                    setTargetHex(paint.hex);
                  }}
                  className="flex items-center gap-2 rounded-lg border border-[#e5d5c6] bg-[#fffdfb] p-2 text-left text-xs text-[#352d2d]"
                >
                  <div className="h-8 w-8 rounded-md border border-[#e2d1bd]" style={{ background: paint.hex }} />
                  <span>{paint.name}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
