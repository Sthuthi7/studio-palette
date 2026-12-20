"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ImageUp, RotateCcw, Sparkles, Wand2 } from "lucide-react";
import {
  drawGridOverlay,
  processImageData,
  type FilterKey,
  type FilterSettings,
} from "@/lib/image-processing";

const defaultSettings: FilterSettings = {
  toneLevels: 5,
  colourLevels: 8,
  detail: 50,
  posterizeLevels: 6,
  edgeSensitivity: 1.2,
  lineThickness: 1,
  gridRows: 6,
  gridColumns: 8,
  gridColour: "#2b2a29",
  gridOpacity: 0.5,
  gridThickness: 1,
  brushIntensity: 50,
};

const filterDefinitions: {
  key: FilterKey;
  label: string;
  category: "Painting Preparation" | "Artistic Transformations";
}[] = [
  { key: "grayscale", label: "Grayscale", category: "Painting Preparation" },
  { key: "valueStudy", label: "Value Study", category: "Painting Preparation" },
  { key: "colorBlocking", label: "Colour Blocking", category: "Painting Preparation" },
  { key: "posterize", label: "Posterization", category: "Painting Preparation" },
  { key: "outline", label: "Outline Extraction", category: "Painting Preparation" },
  { key: "grid", label: "Grid Overlay", category: "Painting Preparation" },
  { key: "watercolor", label: "Watercolor", category: "Artistic Transformations" },
  { key: "oil", label: "Oil Painting", category: "Artistic Transformations" },
  { key: "impressionist", label: "Impressionist", category: "Artistic Transformations" },
  { key: "pencil", label: "Pencil Sketch", category: "Artistic Transformations" },
  { key: "charcoal", label: "Charcoal", category: "Artistic Transformations" },
  { key: "gouache", label: "Gouache", category: "Artistic Transformations" },
];

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The image could not be read."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Unable to load the image."));
    image.src = src;
  });
}

export default function ReferenceStudioClient() {
  const [selectedFilter, setSelectedFilter] = useState<FilterKey>("grayscale");
  const [settings, setSettings] = useState<FilterSettings>(defaultSettings);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [status, setStatus] = useState("Upload a reference photograph to begin.");
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState("No file selected");
  const originalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const processedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const activeFilter = filterDefinitions.find((item) => item.key === selectedFilter) ?? filterDefinitions[0];

  useEffect(() => {
    if (!sourceUrl) return;

    let cancelled = false;

    async function renderPreview() {
      try {
        const currentSourceUrl = sourceUrl;
        if (!currentSourceUrl) return;

        const image = await loadImage(currentSourceUrl);
        if (cancelled) return;

        const maxDimension = 960;
        const scale = Math.min(maxDimension / image.width, maxDimension / image.height, 1);
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));

        const originalCanvas = originalCanvasRef.current;
        const processedCanvas = processedCanvasRef.current;

        if (!originalCanvas || !processedCanvas) return;

        originalCanvas.width = width;
        originalCanvas.height = height;
        processedCanvas.width = width;
        processedCanvas.height = height;

        const originalCtx = originalCanvas.getContext("2d");
        const processedCtx = processedCanvas.getContext("2d");

        if (!originalCtx || !processedCtx) return;

        originalCtx.clearRect(0, 0, width, height);
        processedCtx.clearRect(0, 0, width, height);

        originalCtx.drawImage(image, 0, 0, width, height);

        const sourceData = originalCtx.getImageData(0, 0, width, height);
        const processed = processImageData(sourceData, selectedFilter, settings);
        processedCtx.putImageData(processed, 0, 0);

        if (selectedFilter === "grid") {
          drawGridOverlay(processedCtx, width, height, settings);
        }

        setStatus(`${activeFilter.label} preview ready.`);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Unable to process the image.");
      }
    }

    renderPreview();
    return () => {
      cancelled = true;
    };
  }, [activeFilter.label, selectedFilter, settings, sourceUrl]);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please choose a valid image file.");
      return;
    }

    if (file.size > 18 * 1024 * 1024) {
      setError("Please keep your image under 18MB for smooth browser processing.");
      return;
    }

    setError(null);
    setFileName(file.name);

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setSourceUrl(dataUrl);
      setStatus(`${file.name} uploaded successfully.`);
    } catch (readError) {
      setError(readError instanceof Error ? readError.message : "The file could not be processed.");
    }
  };

  const resetToOriginal = () => {
    if (!sourceUrl) return;
    setSelectedFilter("grayscale");
    setSettings(defaultSettings);
    setStatus("Original image restored and settings reset.");
  };

  const downloadImage = () => {
    const canvas = processedCanvasRef.current;
    if (!canvas) return;

    const link = document.createElement("a");
    link.download = `studio-palette-${selectedFilter}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const updateSetting = <K extends keyof FilterSettings>(key: K, value: FilterSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const renderControl = () => {
    switch (selectedFilter) {
      case "valueStudy":
        return (
          <label className="space-y-2 text-sm text-[#483d39]">
            <span className="flex items-center justify-between"><strong>Tonal levels</strong><span>{settings.toneLevels}</span></span>
            <input type="range" min={3} max={7} step={2} value={settings.toneLevels} onChange={(event) => updateSetting("toneLevels", Number(event.target.value))} className="h-10 w-full accent-[#5b4038]" />
          </label>
        );
      case "colorBlocking":
        return (
          <label className="space-y-2 text-sm text-[#483d39]">
            <span className="flex items-center justify-between"><strong>Colour count</strong><span>{settings.colourLevels}</span></span>
            <input type="range" min={4} max={16} step={2} value={settings.colourLevels} onChange={(event) => updateSetting("colourLevels", Number(event.target.value))} className="h-10 w-full accent-[#5b4038]" />
          </label>
        );
      case "posterize":
        return (
          <label className="space-y-2 text-sm text-[#483d39]">
            <span className="flex items-center justify-between"><strong>Posterize levels</strong><span>{settings.posterizeLevels}</span></span>
            <input type="range" min={3} max={12} step={1} value={settings.posterizeLevels} onChange={(event) => updateSetting("posterizeLevels", Number(event.target.value))} className="h-10 w-full accent-[#5b4038]" />
          </label>
        );
      case "outline":
        return (
          <>
            <label className="space-y-2 text-sm text-[#483d39]">
              <span className="flex items-center justify-between"><strong>Edge sensitivity</strong><span>{settings.edgeSensitivity.toFixed(1)}</span></span>
              <input type="range" min={0.5} max={2.5} step={0.1} value={settings.edgeSensitivity} onChange={(event) => updateSetting("edgeSensitivity", Number(event.target.value))} className="h-10 w-full accent-[#5b4038]" />
            </label>
            <label className="space-y-2 text-sm text-[#483d39]">
              <span className="flex items-center justify-between"><strong>Line thickness</strong><span>{settings.lineThickness}</span></span>
              <input type="range" min={1} max={4} step={1} value={settings.lineThickness} onChange={(event) => updateSetting("lineThickness", Number(event.target.value))} className="h-10 w-full accent-[#5b4038]" />
            </label>
          </>
        );
      case "grid":
        return (
          <>
            <label className="space-y-2 text-sm text-[#483d39]">
              <span className="flex items-center justify-between"><strong>Rows</strong><span>{settings.gridRows}</span></span>
              <input type="range" min={4} max={12} step={1} value={settings.gridRows} onChange={(event) => updateSetting("gridRows", Number(event.target.value))} className="h-10 w-full accent-[#5b4038]" />
            </label>
            <label className="space-y-2 text-sm text-[#483d39]">
              <span className="flex items-center justify-between"><strong>Columns</strong><span>{settings.gridColumns}</span></span>
              <input type="range" min={4} max={16} step={1} value={settings.gridColumns} onChange={(event) => updateSetting("gridColumns", Number(event.target.value))} className="h-10 w-full accent-[#5b4038]" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-2 text-sm text-[#483d39]">
                <span>Grid colour</span>
                <input type="color" value={settings.gridColour} onChange={(event) => updateSetting("gridColour", event.target.value)} className="h-10 w-full rounded-md border border-[#d7c3af] bg-transparent p-1" />
              </label>
              <label className="space-y-2 text-sm text-[#483d39]">
                <span>Opacity</span>
                <input type="range" min={0.1} max={1} step={0.05} value={settings.gridOpacity} onChange={(event) => updateSetting("gridOpacity", Number(event.target.value))} className="h-10 w-full accent-[#5b4038]" />
              </label>
            </div>
          </>
        );
      case "oil":
        return (
          <label className="space-y-2 text-sm text-[#483d39]">
            <span className="flex items-center justify-between"><strong>Brush intensity</strong><span>{settings.brushIntensity}</span></span>
            <input type="range" min={10} max={90} step={5} value={settings.brushIntensity} onChange={(event) => updateSetting("brushIntensity", Number(event.target.value))} className="h-10 w-full accent-[#5b4038]" />
          </label>
        );
      default:
        return (
          <div className="rounded-xl border border-dashed border-[#ddc2a9] bg-[#fbf7f3] p-4 text-sm text-[#504540]">
            This effect updates live as you adjust the image source and preview.
          </div>
        );
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#e3d2ba] bg-[#f9f4ee] p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#7b685f]">Reference Studio</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#201b1a] sm:text-3xl">Prepare photos for painting</h1>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
          <button className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#d4b391] bg-[#f2e7d9] px-3 py-2 text-sm font-medium text-[#2d241f]" onClick={() => inputRef.current?.click()}>
            <ImageUp className="hidden h-4 w-4 shrink-0 min-[430px]:block" />
            <span>Replace<span className="hidden sm:inline">&nbsp;Photo</span></span>
          </button>
          <button className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#d4b391] bg-white px-3 py-2 text-sm font-medium text-[#2d241f]" onClick={resetToOriginal}>
            <RotateCcw className="hidden h-4 w-4 shrink-0 min-[430px]:block" />
            Reset
          </button>
          <button className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#2e221f] px-3 py-2 text-sm font-medium text-[#f5f1ed]" onClick={downloadImage}>
            <Download className="hidden h-4 w-4 shrink-0 min-[430px]:block" />
            Download
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="min-w-0 space-y-4 rounded-2xl border border-[#e5d8c6] bg-[#f6f0ea] p-4 shadow-sm">
          <div className="rounded-xl border border-dashed border-[#d8c2a7] bg-[#fbf8f4] p-3">
            <label className="flex min-h-11 cursor-pointer flex-row items-center justify-center gap-3 rounded-xl border border-transparent p-2 text-left sm:flex-col sm:p-4 sm:text-center">
              <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleUpload} />
              <ImageUp className="h-6 w-6 shrink-0 text-[#734b3c] sm:h-8 sm:w-8" />
              <div>
                <div className="text-sm font-medium text-[#2c2421]">Upload image</div>
                <div className="text-xs text-[#726663]">JPG, PNG or WebP</div>
              </div>
            </label>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a6052]">Painting preparation</p>
            <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
            {filterDefinitions.filter((item) => item.category === "Painting Preparation").map((item) => (
              <button
                key={item.key}
                onClick={() => setSelectedFilter(item.key)}
                className={`flex min-h-11 shrink-0 snap-start items-center justify-between gap-2 whitespace-nowrap rounded-xl border px-3 py-2 text-left text-sm transition lg:w-full ${
                  selectedFilter === item.key
                    ? "border-[#b98362] bg-[#efe1d3] text-[#2b211d]"
                    : "border-[#e3d0ba] bg-white text-[#594b46] hover:bg-[#f8f0ea]"
                }`}
              >
                <span>{item.label}</span>
                <Sparkles className="h-4 w-4" />
              </button>
            ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a6052]">Artistic transformations</p>
            <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
            {filterDefinitions.filter((item) => item.category === "Artistic Transformations").map((item) => (
              <button
                key={item.key}
                onClick={() => setSelectedFilter(item.key)}
                className={`flex min-h-11 shrink-0 snap-start items-center justify-between gap-2 whitespace-nowrap rounded-xl border px-3 py-2 text-left text-sm transition lg:w-full ${
                  selectedFilter === item.key
                    ? "border-[#b98362] bg-[#efe1d3] text-[#2b211d]"
                    : "border-[#e3d0ba] bg-white text-[#594b46] hover:bg-[#f8f0ea]"
                }`}
              >
                <span>{item.label}</span>
                <Wand2 className="h-4 w-4" />
              </button>
            ))}
            </div>
          </div>
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-[#e5d8c6] bg-[#f8f4f0] p-4 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#7b6358]">Selected effect</p>
                <h2 className="text-xl font-semibold text-[#201b1a]">{activeFilter.label}</h2>
              </div>
              <div className="rounded-full border border-[#dcc3ad] bg-[#f3e5d6] px-2 py-1 text-xs font-medium text-[#4b3b39]">
                {activeFilter.category}
              </div>
            </div>

            <div className="rounded-xl border border-[#e0d0bb] bg-[#fffdfb] p-4">{renderControl()}</div>
          </div>

          <div className="rounded-2xl border border-[#e5d8c6] bg-[#f8f4f0] p-4 shadow-sm">
            <div className="mb-3 flex flex-col gap-1 text-sm text-[#534741] sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <span className="min-w-0 break-words">{status}</span>
              <span className="min-w-0 break-all text-xs text-[#7b6a62] sm:text-sm sm:text-[#534741]">{fileName}</span>
            </div>
            {error && <div className="mb-3 rounded-lg border border-[#d5b5a5] bg-[#fff3ee] p-3 text-sm text-[#683f2e]">{error}</div>}

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#806e66]">Original</div>
                <canvas ref={originalCanvasRef} className="h-[260px] w-full rounded-xl border border-[#e3d4c2] bg-[#f4eee8] object-contain sm:h-[320px]" />
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#806e66]">Processed</div>
                <canvas ref={processedCanvasRef} className="h-[260px] w-full rounded-xl border border-[#e3d4c2] bg-[#f4eee8] object-contain sm:h-[320px]" />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
