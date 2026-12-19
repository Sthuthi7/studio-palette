export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-[#e5d8c6] bg-[#f8f4f0] p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#7a655d]">About</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1a18]">Built for painters, not dashboards.</h1>
        <p className="mt-4 text-base leading-8 text-[#4d443f]">
          Studio Palette is a free collection of browser-based tools for traditional painters. It is designed to help artists prepare image references, simplify colour relationships and test paint blending ideas before committing to a palette on the actual painting surface.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#e5d8c6] bg-[#fffdfb] p-4">
            <h2 className="text-lg font-semibold text-[#201b1a]">Our focus</h2>
            <p className="mt-2 text-sm leading-7 text-[#544c49]">
              The tools are intentionally simple, practical and locally processed so artists can get useful feedback without added friction or cloud dependence.
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5d8c6] bg-[#fffdfb] p-4">
            <h2 className="text-lg font-semibold text-[#201b1a]">Limitations</h2>
            <p className="mt-2 text-sm leading-7 text-[#544c49]">
              The paint mixer is an approximate digital preview. It is useful for experimentation, but it does not claim to reproduce exact physical pigment behaviour.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
