export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-[#D3DDEE] bg-[#F8FAFD] p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#525F7E]">About</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1D2439]">Built for painters, not dashboards.</h1>
        <p className="mt-4 text-base leading-8 text-[#37415D]">
          Studio Palette is a free collection of browser-based tools for traditional painters. It is designed to help artists prepare image references, simplify colour relationships and test paint blending ideas before committing to a palette on the actual painting surface.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#D3DDEE] bg-[#FFFFFF] p-4">
            <h2 className="text-lg font-semibold text-[#1E253A]">Our focus</h2>
            <p className="mt-2 text-sm leading-7 text-[#3D4864]">
              The tools are intentionally simple, practical and locally processed so artists can get useful feedback without added friction or cloud dependence.
            </p>
          </div>
          <div className="rounded-2xl border border-[#D3DDEE] bg-[#FFFFFF] p-4">
            <h2 className="text-lg font-semibold text-[#1E253A]">Limitations</h2>
            <p className="mt-2 text-sm leading-7 text-[#3D4864]">
              The paint mixer is an approximate digital preview. It is useful for experimentation, but it does not claim to reproduce exact physical pigment behaviour.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
