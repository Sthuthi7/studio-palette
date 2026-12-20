import type { ReactNode } from "react";
import Link from "next/link";
import { PaintBucket, Palette, Sparkles, Info } from "lucide-react";
import { MobileNav } from "@/components/mobile-nav";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/reference-studio", label: "Reference Studio" },
  { href: "/colour-studio", label: "Colour Studio" },
  { href: "/about", label: "About" },
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f3efe9] text-[#1d1a18]">
      <header className="sticky top-0 z-50 border-b border-[#e4d8ca] bg-[#f7f3ee]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d8c1a4] bg-[#efe3d2] text-[#5d3d2e] shadow-sm">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <div className="whitespace-nowrap text-lg font-semibold tracking-tight">Studio Palette</div>
              <div className="hidden whitespace-nowrap text-[11px] uppercase tracking-[0.2em] text-[#76655d] min-[400px]:block">Traditional tools</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#4a413d] transition hover:bg-[#efe5d9] hover:text-[#1d1a18]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <MobileNav items={navItems} />

          <div className="hidden items-center gap-2 lg:flex">
            <Link
              href="/reference-studio"
              className="inline-flex items-center gap-2 rounded-xl border border-[#d2b28d] bg-[#e9dcc5] px-3 py-2 text-sm font-medium text-[#2f241f] transition hover:bg-[#e2d1b8]"
            >
              <PaintBucket className="h-4 w-4" />
              Reference
            </Link>
            <Link
              href="/colour-studio"
              className="inline-flex items-center gap-2 rounded-xl bg-[#3a2b27] px-3 py-2 text-sm font-medium text-[#f4eee7] transition hover:bg-[#251d1b]"
            >
              <Sparkles className="h-4 w-4" />
              Colour
            </Link>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="border-t border-[#e4d8ca] bg-[#f7f3ee]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-[#625853] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4" />
            <span>All image processing happens locally in your browser.</span>
          </div>
          <div>© 2026 Studio Palette</div>
        </div>
      </footer>
    </div>
  );
}
