"use client";

import { Film, Images } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

const TABS = [
  { id: "images", label: "Images", icon: Images },
  { id: "videos", label: "Videos", icon: Film },
] as const;

/** Two buttons that switch the gallery between pictures and clips. Both stay in the page HTML. */
export function GalleryTabs({ images, videos }: { images: ReactNode; videos: ReactNode }) {
  const [active, setActive] = useState<(typeof TABS)[number]["id"]>("images");
  const panels = { images, videos };

  // /gallery#videos opens straight on the clips.
  useEffect(() => {
    const open = () => {
      if (window.location.hash === "#videos") setActive("videos");
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex justify-center gap-3" role="group" aria-label="Choose what to see">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={active === id}
            aria-controls={`gallery-${id}`}
            onClick={() => setActive(id)}
            // Own classes, not colour utilities: the site theme repaints those.
            className="bx-tab"
          >
            <Icon size={18} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
      {TABS.map(({ id }) => (
        <div key={id} id={`gallery-${id}`} hidden={active !== id}>
          {panels[id]}
        </div>
      ))}
    </div>
  );
}
