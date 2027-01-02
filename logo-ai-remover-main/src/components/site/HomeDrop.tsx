"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { setPendingFiles } from "@/lib/pending-files";
import "@/home-drop.css";

const isVideo = (file: File) =>
  file.type.startsWith("video/") || /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(file.name);

/** The first-screen upload box: takes a file here and opens the matching tool with it. */
export function HomeDrop() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const send = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (!files.length) return;
    const video = isVideo(files[0]);
    setPendingFiles(files.filter((file) => isVideo(file) === video));
    router.push(video ? "/video" : "/image");
  };

  return (
    <div
      className="home-drop"
      data-dragging={over}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        send(event.dataTransfer.files);
      }}
    >
      <button type="button" onClick={() => input.current?.click()}>
        <Upload aria-hidden="true" />
        <span>Choose an image or video</span>
      </button>
      <p>or drop the file here</p>
      <input
        ref={input}
        type="file"
        accept="image/*,video/*,.mkv"
        multiple
        hidden
        onChange={(event) => {
          send(event.target.files);
          event.target.value = "";
        }}
      />
    </div>
  );
}
