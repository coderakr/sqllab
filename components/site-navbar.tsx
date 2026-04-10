"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Sparkles, X } from "lucide-react";
import { useState } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/practice", label: "Practice" },
  { href: "/schemas", label: "Schemas" },
  { href: "/guide", label: "Guide" },
];

export function SiteNavbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-8">
        <div className="flex items-center gap-3">
          <Link
            className="group inline-flex items-center gap-3 rounded-full border border-border/70 bg-card/80 px-4 py-2 shadow-sm transition hover:border-primary/30 hover:bg-card"
            href="/"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-primary/12 text-primary">
              <Sparkles className="size-4" />
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight">
                SQL Lab
              </span>
              <span className="text-xs text-muted-foreground">
                Practice SQL in your browser
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 rounded-full border border-border/70 bg-card/70 p-1 md:flex">
            {navItems.map((item) => {
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-medium transition",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                  href={item.href}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          <Button asChild className="rounded-full px-5">
            <Link href="/practice">Open Lab</Link>
          </Button>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <Button
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            size="icon"
            variant="outline"
            onClick={() => setMenuOpen((current) => !current)}
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </Button>
        </div>
      </div>

      {menuOpen ? (
        <div className="border-t border-border/60 bg-background/95 px-4 py-4 md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-2">
            {navItems.map((item) => {
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  className={cn(
                    "rounded-2xl px-4 py-3 text-sm font-medium transition",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-card/80 text-foreground hover:bg-accent"
                  )}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </Link>
              );
            })}
            <Button asChild className="mt-2 w-full rounded-2xl">
              <Link href="/practice" onClick={() => setMenuOpen(false)}>
                Open Lab
              </Link>
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
