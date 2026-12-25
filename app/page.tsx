import Link from "next/link";
import { ArrowRight, Check, ImagePlus, Palette, Paintbrush2, ShieldCheck, Sparkles } from "lucide-react";
import { PaintDabs, Wash } from "@/components/watercolor";

const featureCards = [
  {
    title: "Reference Studio",
    description: "Turn a photograph into a cleaner value study, edge map, or simplified colour block for painting preparation.",
    icon: ImagePlus,
  },
  {
    title: "Colour Studio",
    description: "Sample pixels, extract palette harmonies and test digital paint mixtures with a clear visual workflow.",
    icon: Palette,
  },
  {
    title: "Local-first workflow",
    description: "Every transformation and colour calculation runs locally in your browser without sending captures to external services.",
    icon: ShieldCheck,
  },
];

const steps = [
  "Upload a reference photograph or colour source.",
  "Choose a filter, palette extraction or mixing setup.",
  "Download the result and continue painting with more confidence.",
];

const stepPigments = ["#2f55a8", "#c0577a", "#2f8f86"];

const panel = "rounded-2xl border border-[#dbe4f3] bg-white/85 p-6 shadow-[0_18px_36px_-28px_rgba(47,85,168,0.5)] backdrop-blur-sm";
const eyebrow = "text-xs font-semibold uppercase tracking-[0.2em] text-[#2f55a8]";

export default function HomePage() {
  return (
    <div className="overflow-x-clip">
      {/* ------------------------------ Hero ------------------------------ */}
      <section className="relative">
        <Wash
          id="hero-a"
          seed={3}
          className="pointer-events-none absolute -right-28 top-2 h-[420px] w-[420px] sm:-right-20 sm:h-[600px] sm:w-[600px]"
          tones={[
            { color: "#f4a9bf", cx: 250, cy: 130, rx: 122, ry: 95, opacity: 0.8 },
            { color: "#a9c0ec", cx: 175, cy: 215, rx: 150, ry: 105, opacity: 0.85, rotate: -18 },
            { color: "#8fa3e3", cx: 290, cy: 260, rx: 85, ry: 68, opacity: 0.7 },
            { color: "#8fd3cb", cx: 105, cy: 150, rx: 58, ry: 46, opacity: 0.6 },
          ]}
        />
        <Wash
          id="hero-b"
          seed={9}
          className="pointer-events-none absolute -left-40 top-64 hidden h-[420px] w-[420px] opacity-50 md:block"
          tones={[
            { color: "#cfe0f5", cx: 200, cy: 200, rx: 140, ry: 100, opacity: 0.6, rotate: 25 },
            { color: "#f6d3de", cx: 130, cy: 250, rx: 80, ry: 60, opacity: 0.45 },
          ]}
        />

        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-16 lg:px-8 lg:pb-20 lg:pt-16">
          <div>
            <div className="pill mb-5">
              <Sparkles className="h-3.5 w-3.5" />
              Your creative companion for traditional painting
            </div>
            <h1 className="max-w-xl text-[2.1rem] font-semibold leading-[1.1] tracking-tight text-[#1b2236] min-[400px]:text-4xl sm:text-5xl lg:text-[3.3rem]">
              Prepare your references, explore colour and test paint mixtures with clarity.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-[#55607c] sm:text-lg sm:leading-8">
              Studio Palette helps painters transform ordinary photographs into useful reference material and understand how colours behave before they hit the canvas.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/reference-studio" className="btn-cobalt">
                Explore Reference Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/colour-studio" className="btn-outline">
                Open Colour Studio
              </Link>
            </div>
          </div>

          <div className="relative mx-2 sm:mx-0">
            <div className="sketch-frame rounded-[6px] p-4 sm:p-5">
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                <div className="rounded-xl border border-[#cddcf1] bg-[#dce8f8] p-4">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 text-[#2f55a8] shadow-sm">
                    <ImagePlus className="h-5 w-5" />
                  </div>
                  <div className="text-sm font-semibold text-[#1b2236]">Value study</div>
                  <div className="mt-1 text-xs leading-5 text-[#4a5775]">Simplify light, midtone and shadow structure.</div>
                </div>
                <div className="rounded-xl border border-[#f0cdd8] bg-[#f8e0e8] p-4">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 text-[#b8466a] shadow-sm">
                    <Palette className="h-5 w-5" />
                  </div>
                  <div className="text-sm font-semibold text-[#1b2236]">Palette extract</div>
                  <div className="mt-1 text-xs leading-5 text-[#6b4452]">Pull usable colours from photographs.</div>
                </div>
                <div className="relative overflow-hidden rounded-xl border border-[#d3def2] bg-[#eef3fb] p-4 sm:col-span-2">
                  <Wash
                    id="tile-wash"
                    seed={6}
                    className="pointer-events-none absolute -right-10 -top-16 h-56 w-72 opacity-80"
                    tones={[
                      { color: "#b6caf0", cx: 200, cy: 190, rx: 130, ry: 80, opacity: 0.6 },
                      { color: "#f2b3c6", cx: 290, cy: 200, rx: 80, ry: 60, opacity: 0.5 },
                    ]}
                  />
                  <div className="relative">
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 text-[#2f55a8] shadow-sm">
                      <Paintbrush2 className="h-5 w-5" />
                    </div>
                    <div className="text-sm font-semibold text-[#1b2236]">Paint mixing</div>
                    <div className="mt-1 max-w-xs text-xs leading-5 text-[#4a5775]">Test approximate digital mixtures before committing to pigment choices.</div>
                  </div>
                </div>
              </div>
            </div>
            <PaintDabs className="drift ml-auto mt-9 h-9 w-[158px]" />
          </div>
        </div>
      </section>

      {/* --------------------------- Feature band --------------------------- */}
      <section className="relative border-y border-[#dbe4f3] bg-[#eaf0fa]/80">
        <Wash
          id="band-a"
          seed={5}
          className="pointer-events-none absolute -bottom-24 -left-24 h-[360px] w-[360px] opacity-80"
          tones={[
            { color: "#f2b3c6", cx: 150, cy: 250, rx: 95, ry: 75, opacity: 0.55 },
            { color: "#b6caf0", cx: 220, cy: 200, rx: 120, ry: 85, opacity: 0.6, rotate: 20 },
            { color: "#9ed6d0", cx: 120, cy: 160, rx: 55, ry: 45, opacity: 0.45 },
          ]}
        />
        <Wash
          id="band-b"
          seed={12}
          className="pointer-events-none absolute -right-28 -top-24 hidden h-[360px] w-[360px] opacity-70 sm:block"
          tones={[
            { color: "#b6caf0", cx: 200, cy: 200, rx: 130, ry: 90, opacity: 0.55, rotate: -20 },
            { color: "#9daee6", cx: 260, cy: 150, rx: 70, ry: 55, opacity: 0.4 },
          ]}
        />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-3 md:gap-7 lg:px-8 lg:py-16">
          {featureCards.map(({ title, description, icon: Icon }) => (
            <article key={title} className="sketch-frame mx-2 rounded-[6px] p-6 sm:mx-0">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#d3def2] bg-[#e6eefb] text-[#2f55a8]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-semibold text-[#1b2236]">{title}</h2>
              <p className="mt-3 text-sm leading-6 text-[#55607c]">{description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ----------------------------- Details ----------------------------- */}
      <div className="relative">
        <Wash
          id="details-a"
          seed={21}
          className="pointer-events-none absolute -right-32 top-[26%] hidden h-[420px] w-[420px] opacity-70 md:block"
          tones={[
            { color: "#a9c0ec", cx: 200, cy: 200, rx: 135, ry: 95, opacity: 0.7, rotate: 15 },
            { color: "#f4a9bf", cx: 130, cy: 150, rx: 70, ry: 55, opacity: 0.55 },
          ]}
        />
        <Wash
          id="details-b"
          seed={30}
          className="pointer-events-none absolute -left-36 bottom-10 hidden h-[380px] w-[380px] opacity-70 md:block"
          tones={[
            { color: "#8fd3cb", cx: 200, cy: 210, rx: 120, ry: 85, opacity: 0.6, rotate: -25 },
            { color: "#a9c0ec", cx: 250, cy: 160, rx: 80, ry: 60, opacity: 0.55 },
          ]}
        />
      <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <section className="grid gap-6 lg:grid-cols-2">
          <div className={panel}>
            <p className={eyebrow}>Reference Studio</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1b2236]">Prepare your scene for a cleaner painting plan.</h2>
            <ul className="mt-5 space-y-3 text-sm text-[#44506b]">
              {[
                "Convert photographs into grayscale and value studies.",
                "Extract outlines and simplified colour regions.",
                "Apply watercolor, oil, pencil and charcoal-inspired treatments.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2f55a8]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className={panel}>
            <p className={eyebrow}>Colour Studio</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1b2236]">Understand colour and test mixtures before painting.</h2>
            <ul className="mt-5 space-y-3 text-sm text-[#44506b]">
              {[
                "Sample any pixel from your reference image.",
                "Build a palette from photograph data using a quantized approach.",
                "Experiment with starter paints and approximate digital mixtures.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2f55a8]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={`${panel} mt-10`}>
          <p className={eyebrow}>How it works</p>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <div key={step} className="rounded-2xl border border-[#dbe4f3] bg-[#f5f8fd] p-4">
                <div
                  className="mb-3 flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-white shadow-[0_8px_14px_-8px_rgba(27,34,54,0.6)]"
                  style={{ backgroundColor: stepPigments[index] }}
                >
                  {index + 1}
                </div>
                <p className="text-sm leading-6 text-[#44506b]">{step}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={`${panel} mt-10`}>
          <p className={eyebrow}>Privacy</p>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[#55607c]">
            Studio Palette keeps ordinary image processing in your browser. Uploaded photos are not sent to external services, and the app is designed to work locally for a simple, private creative workflow.
          </p>
        </section>
      </div>
      </div>
    </div>
  );
}
