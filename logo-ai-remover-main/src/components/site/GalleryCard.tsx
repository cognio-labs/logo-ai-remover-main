"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** A gallery card. Its border light only runs while the card is on screen. */
export function GalleryCard({ children }: { children: ReactNode }) {
  const card = useRef<HTMLLIElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!card.current) return;
    const observer = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting));
    observer.observe(card.current);
    return () => observer.disconnect();
  }, []);

  return (
    <li ref={card} className="bx-card" data-live={live}>
      <div className="bx-card-body">{children}</div>
    </li>
  );
}
