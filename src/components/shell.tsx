"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { brand } from "@config/brand";
import { copy } from "@/lib/copy";
import { BrandMark } from "./icons";
import { Button, Dialog } from "./ui";

const links = [
  ["/", "Markets"],
  ["/compare", "Compare"],
  ["/alerts", "Alerts"],
  ["/methodology", "Methodology"],
  ["/risk", "Risk"],
] as const;

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const current = (href: string) => (href === "/" ? path === "/" || path.startsWith("/market") : path.startsWith(href));
  return (
    <nav className="nav" aria-label="Main">
      {links.map(([href, label]) => (
        <Link key={href} href={href} aria-current={current(href) ? "page" : undefined} onClick={onNavigate}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator && window.isSecureContext) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  return (
    <header>
      <div className="preview">
        <p className="wrap">{copy.preview}</p>
      </div>
      <div className="masthead">
        <div className="wrap">
          <Link href="/" className="brand">
            <BrandMark />
            {brand.name}
          </Link>
          <Nav />
          <Button className="nav-toggle" icon="menu" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            Menu
          </Button>
        </div>
      </div>
      <Dialog open={open} title="Menu" className="drawer" onClose={() => setOpen(false)}>
        <Nav onNavigate={() => setOpen(false)} />
      </Dialog>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <p className="prose">{copy.disclaimer}</p>
        <nav aria-label="Footer">
          <Link href="/methodology">Methodology and sources</Link>
          <Link href="/risk">Risk and disclaimer</Link>
          <Link href="/risk#privacy">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
