import type { ReactNode } from "react";
import Link from "next/link";
import { ImagePlus, Info, Pipette } from "lucide-react";
import { MobileNav } from "@/components/mobile-nav";
import { LogoMark } from "@/components/watercolor";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/reference-studio", label: "Reference Studio" },
  { href: "/colour-studio", label: "Colour Studio" },
  { href: "/about", label: "About" },
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen text-[#1b2236]">
      <header className="sticky top-0 z-50 border-b border-[#dbe4f3] bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <LogoMark className="h-10 w-10 shrink-0" />
            <div>
              <div className="whitespace-nowrap text-lg font-semibold tracking-tight">Studio Palette</div>
              <div className="hidden whitespace-nowrap text-[11px] uppercase tracking-[0.2em] text-[#6b7894] min-[400px]:block">Traditional tools</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#3a4560] transition hover:bg-[#eef3fb] hover:text-[#2f55a8]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <MobileNav items={navItems} />

          <div className="hidden items-center gap-2 lg:flex">
            <Link href="/reference-studio" className="btn-outline min-h-10 px-3.5 text-sm">
              <ImagePlus className="h-4 w-4" />
              Reference
            </Link>
            <Link href="/colour-studio" className="btn-cobalt min-h-10 px-3.5 text-sm">
              <Pipette className="h-4 w-4" />
              Colour
            </Link>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="border-t border-[#dbe4f3] bg-white/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-[#55607c] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-[#2f55a8]" />
            <span>All image processing happens locally in your browser.</span>
          </div>
          <div>© 2026 Studio Palette</div>
        </div>
      </footer>
    </div>
  );
}
