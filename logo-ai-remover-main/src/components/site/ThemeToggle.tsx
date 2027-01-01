"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

/** Light is the default. The choice is remembered in this browser only. */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => setDark(document.documentElement.dataset.theme === "dark"), []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem("bellix-theme", next ? "dark" : "light");
    } catch {
      // Private mode: the choice just lasts for this visit.
    }
  };

  return (
    <button
      type="button"
      className="px-nav-icon"
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
    >
      {dark ? <Sun size={17} strokeWidth={2.2} /> : <Moon size={17} strokeWidth={2.2} />}
    </button>
  );
}
