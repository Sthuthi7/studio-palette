import Link from "next/link";
import { ArrowRight, Check, ImagePlus, Palette, Paintbrush2, Sparkles } from "lucide-react";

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
    icon: Paintbrush2,
  },
];

const steps = [
  "Upload a reference photograph or colour source.",
  "Choose a filter, palette extraction or mixing setup.",
  "Download the result and continue painting with more confidence.",
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-3xl border border-[#e7d9c7] bg-[#f7f1ea] p-5 shadow-sm sm:rounded-[32px] sm:p-8 lg:p-10">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#ddc1a0] bg-[#f2e5d5] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5e433b]">
              <Sparkles className="h-3.5 w-3.5" />
              Your creative companion for traditional painting
            </div>
            <h1 className="max-w-xl text-3xl font-semibold tracking-tight text-[#1d1a18] min-[400px]:text-4xl sm:text-5xl">
              Prepare your references, explore colour and test paint mixtures with clarity.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#524a46] sm:text-lg sm:leading-8">
              Studio Palette helps painters transform ordinary photographs into useful reference material and understand how colours behave before they hit the canvas.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/reference-studio" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#342724] px-5 py-3 font-medium text-[#f9f4f0] transition hover:bg-[#1f1816] sm:w-auto">
                Explore Reference Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/colour-studio" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#d8c1a4] bg-white px-5 py-3 font-medium text-[#332d2b] transition hover:bg-[#f5eee7] sm:w-auto">
                Open Colour Studio
              </Link>
            </div>
          </div>

          <div className="rounded-[28px] border border-[#e3d5c4] bg-[#f4efe9] p-5 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#e7d9c4] bg-[#e7d3b3] p-4">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f9f3ee] text-[#4d3a32]">
                  <ImagePlus className="h-5 w-5" />
                </div>
                <div className="text-sm font-medium text-[#2d2624]">Value study</div>
                <div className="mt-1 text-xs text-[#5a4a46]">Simplify light, midtone and shadow structure.</div>
              </div>
              <div className="rounded-2xl border border-[#dfc8b7] bg-[#efddd0] p-4">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f9f3ee] text-[#4d3a32]">
                  <Palette className="h-5 w-5" />
                </div>
                <div className="text-sm font-medium text-[#2d2624]">Palette extract</div>
                <div className="mt-1 text-xs text-[#5a4a46]">Pull usable colours from photographs.</div>
              </div>
              <div className="rounded-2xl border border-[#dfc7b7] bg-[#f7efe9] p-4 sm:col-span-2">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#efe0d0] text-[#4d3a32]">
                  <Paintbrush2 className="h-5 w-5" />
                </div>
                <div className="text-sm font-medium text-[#2d2624]">Paint mixing</div>
                <div className="mt-1 text-xs text-[#5a4a46]">Test approximate digital mixtures before committing to pigment choices.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-5 md:grid-cols-3">
        {featureCards.map(({ title, description, icon: Icon }) => (
          <article key={title} className="rounded-2xl border border-[#e2d4c4] bg-[#f8f4f0] p-5 shadow-sm">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#e8d7bc] text-[#493d38]">
              <Icon className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-semibold text-[#1f1a19]">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-[#554d49]">{description}</p>
          </article>
        ))}
      </section>

      <section className="mt-12 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#e2d4c4] bg-[#f7f3ee] p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7b645d]">Reference Studio</p>
          <h2 className="mt-2 text-2xl font-semibold text-[#1f1a19]">Prepare your scene for a cleaner painting plan.</h2>
          <ul className="mt-4 space-y-3 text-sm text-[#4d443f]">
            {[
              "Convert photographs into grayscale and value studies.",
              "Extract outlines and simplified colour regions.",
              "Apply watercolor, oil, pencil and charcoal-inspired treatments.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 text-[#67513d]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[#e2d4c4] bg-[#f7f3ee] p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7b645d]">Colour Studio</p>
          <h2 className="mt-2 text-2xl font-semibold text-[#1f1a19]">Understand colour and test mixtures before painting.</h2>
          <ul className="mt-4 space-y-3 text-sm text-[#4d443f]">
            {[
              "Sample any pixel from your reference image.",
              "Build a palette from photograph data using a quantized approach.",
              "Experiment with starter paints and approximate digital mixtures.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 text-[#67513d]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-12 rounded-2xl border border-[#e2d4c4] bg-[#f7f3ee] p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7b645d]">How it works</p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <div key={step} className="rounded-2xl border border-[#e4d3be] bg-[#fffdfb] p-4">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#eadac5] text-sm font-semibold text-[#3d2d29]">{index + 1}</div>
              <p className="text-sm leading-6 text-[#4b403d]">{step}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12 rounded-2xl border border-[#e2d4c4] bg-[#f1e9df] p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7b645d]">Privacy</p>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[#544b48]">
          Studio Palette keeps ordinary image processing in your browser. Uploaded photos are not sent to external services, and the app is designed to work locally for a simple, private creative workflow.
        </p>
      </section>
    </div>
  );
}
