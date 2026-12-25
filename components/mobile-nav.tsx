"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

type NavItem = { href: string; label: string };

/**
 * Navigation for screens below `md`, where the desktop nav is hidden.
 * The menu closes on its own when the route changes (it is only "open" for the page it was opened on),
 * when a link is tapped, and when Escape is pressed.
 */
export function MobileNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenOn(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpenOn(open ? null : pathname)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#B0BDD6] bg-[#E3EBF7] text-[#242C43] transition active:bg-[#D4DEEF]"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open ? (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="absolute inset-x-0 top-full border-b border-[#D3DDEE] bg-[#F6F9FD] px-4 pb-4 pt-2 shadow-lg"
        >
          <ul className="mx-auto flex max-w-6xl flex-col gap-1">
            {items.map((item) => {
              const active = item.href === pathname;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpenOn(null)}
                    className={`flex min-h-12 items-center rounded-xl px-4 text-base font-medium transition ${
                      active ? "bg-[#D7E1F1] text-[#242C43]" : "text-[#363F5B] active:bg-[#E2EAF7]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
