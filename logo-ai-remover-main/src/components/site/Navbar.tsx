"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, Home, ScanLine, Mail, Sparkles, BookOpen, Images } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { MusicToggle } from "./MusicToggle";
import { ThemeToggle } from "./ThemeToggle";

export interface NavItem {
  name: string;
  shortName?: string;
  path: string;
  icon: typeof Home;
  exact?: boolean;
  desc?: string;
}

export const NAVBAR_NAV_ITEMS: NavItem[] = [
  {
    name: "Home",
    shortName: "Home",
    path: "/",
    icon: Home,
    exact: true,
    desc: "Studio overview & workspace",
  },
  {
    name: "Image cleaner",
    shortName: "Image",
    path: "/image",
    icon: Sparkles,
    desc: "Clean a supported visible image mark",
  },
  {
    name: "Video cleaner",
    shortName: "Video",
    path: "/video",
    icon: ScanLine,
    desc: "Clean a supported visible video mark",
  },
  {
    name: "Guides",
    shortName: "Guides",
    path: "/guides",
    icon: BookOpen,
    desc: "Gemini and Veo watermark guides",
  },
  {
    name: "Gallery",
    shortName: "Gallery",
    path: "/gallery",
    icon: Images,
    desc: "Example images and videos",
  },
  {
    name: "Contact",
    shortName: "Contact",
    path: "/contact",
    icon: Mail,
    desc: "Support and inquiries",
  },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() || "/";

  const isItemActive = (path: string, exact?: boolean) => {
    if (exact) return pathname === path;
    return pathname === path || pathname.startsWith(path + "/");
  };

  const handleNavClick = () => {
    setOpen(false);
  };

  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-white border-b-[3px] border-[#0b0f0d] select-none">
      <nav
        className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 h-18 sm:h-[78px] flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] gap-2 lg:gap-4 xl:gap-6"
        aria-label="Main navigation"
      >
        {/* 1. BRAND LOGO */}
        <div className="shrink-0 flex items-center justify-self-start z-10" onClick={handleNavClick}>
          <BrandLogo href="/" variant="dark" />
        </div>

        {/* 2. DESKTOP NAV LINKS (Centered horizontally in the navbar) */}
        <div className="hidden lg:flex items-center justify-center justify-self-center gap-1.5 2xl:gap-2 min-w-0 px-2 overflow-x-auto no-scrollbar">
          {NAVBAR_NAV_ITEMS.map((item) => {
            const active = isItemActive(item.path, item.exact);
            const isContact = item.name === "Contact";

            return (
              <Link
                key={item.name}
                href={item.path}
                onClick={handleNavClick}
                className={`group inline-flex items-center gap-1.5 px-2.5 py-1.5 2xl:px-3.5 2xl:py-2 rounded-md text-xs 2xl:text-sm font-extrabold border-2 border-[#0b0f0d] transition-all duration-120 cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#d0f471] text-[#0b0f0d] shadow-[3px_3px_0px_#0b0f0d]"
                    : isContact
                      ? "bg-[#a8e6cf] text-[#0b0f0d] hover:bg-[#ffe500] shadow-[2px_2px_0px_#0b0f0d] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_#0b0f0d]"
                      : "bg-white text-[#0b0f0d] hover:bg-[#ffe500] shadow-[2px_2px_0px_#0b0f0d] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_#0b0f0d]"
                }`}
              >
                <item.icon size={14} className="shrink-0 text-[#0b0f0d] stroke-[2.4]" />
                <span className="hidden 2xl:inline text-[#0b0f0d]">{item.name}</span>
                <span className="lg:inline 2xl:hidden text-[#0b0f0d]">
                  {item.shortName || item.name}
                </span>
              </Link>
            );
          })}
        </div>

        {/* 3. RIGHT SIDE: MUSIC + THEME TOGGLES + MOBILE MENU */}
        <div className="flex items-center justify-end justify-self-end gap-1.5 sm:gap-2 shrink-0 z-10">
          <MusicToggle />
          <ThemeToggle />
          {/* Mobile hamburger menu toggle */}
          <button
            type="button"
            className="flex lg:hidden size-10 items-center justify-center rounded-md bg-[#d0f471] border-2 border-[#0b0f0d] text-[#0b0f0d] shadow-[2px_2px_0px_#0b0f0d] hover:bg-[#ffe500] transition-colors cursor-pointer"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? (
              <X size={20} className="text-[#0b0f0d] stroke-[2.5]" />
            ) : (
              <Menu size={20} className="text-[#0b0f0d] stroke-[2.5]" />
            )}
          </button>
        </div>
      </nav>

      {/* MOBILE DRAWER */}
      {open && (
        <>
          <div
            data-mobile-backdrop="true"
            aria-hidden="true"
            onClick={handleNavClick}
            className="lg:hidden fixed inset-0 top-0 bg-black/55 backdrop-blur-xs -z-10"
          />
          <div
            data-mobile-drawer="true"
            className="lg:hidden absolute inset-x-0 top-full bg-[#0a3a38] border-b-2 border-[#f7b538]/50 p-4 shadow-[0_18px_40px_rgba(0,0,0,0.45)] flex flex-col gap-2.5 z-50"
          >
            {NAVBAR_NAV_ITEMS.map((item) => {
              const active = isItemActive(item.path, item.exact);
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  onClick={handleNavClick}
                  data-active={active ? "true" : "false"}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-bold transition-colors ${
                    active
                      ? "bg-[#f7b538] border-[#f7b538] text-[#0f4c4a]"
                      : "bg-white/10 border-white/25 text-[#fcfdf4] hover:bg-white/20"
                  }`}
                >
                  <item.icon
                    size={18}
                    className={`stroke-[2.3] shrink-0 ${active ? "text-[#0f4c4a]" : "text-[#fcfdf4]"}`}
                  />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </header>
  );
}
