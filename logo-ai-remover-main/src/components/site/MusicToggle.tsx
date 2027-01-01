"use client";

import { Music, Pause } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const TRACKS = [
  { title: "Sneaky Snitch", src: "/music/sneaky-snitch.mp3" },
  { title: "Inspired", src: "/music/inspired.mp3" },
];

/**
 * Optional background music. The file is only downloaded after the visitor presses
 * the button. Both tunes are by Kevin MacLeod, CC BY 4.0: the credit below is required.
 */
export function MusicToggle() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [track, setTrack] = useState(0);

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = () => {
    if (!audio.current) {
      const player = new Audio(TRACKS[0].src);
      audio.current = player;
      // Play the tunes one after the other, then start again.
      let index = 0;
      player.onended = () => {
        index = (index + 1) % TRACKS.length;
        setTrack(index);
        player.src = TRACKS[index].src;
        void player.play().catch(() => setPlaying(false));
      };
      audio.current.volume = 0.6;
      audio.current.onplay = () => setPlaying(true);
      audio.current.onpause = () => setPlaying(false);
    }
    if (audio.current.paused) void audio.current.play().catch(() => setPlaying(false));
    else audio.current.pause();
  };

  return (
    <div className="relative flex items-center">
      <button
        type="button"
        className="px-nav-icon px-nav-music"
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? "Pause music" : "Play music"}
        title={playing ? "Pause music" : "Play music"}
      >
        {playing ? <Pause size={17} strokeWidth={2.2} /> : <Music size={17} strokeWidth={2.2} />}
      </button>
      {playing && (
        <a
          className="px-music-credit hidden sm:inline-block"
          href="https://incompetech.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          &ldquo;{TRACKS[track].title}&rdquo; by Kevin MacLeod (CC BY 4.0)
        </a>
      )}
    </div>
  );
}
