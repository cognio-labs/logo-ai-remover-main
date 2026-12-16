import { Eye, Gauge, MonitorSmartphone, Ruler } from "lucide-react";

const REASONS = [
  {
    icon: MonitorSmartphone,
    title: "Nothing to install",
    text: "Open a tool, add your file and preview the edit online.",
    color: "bg-[#d0f471]",
  },
  {
    icon: Gauge,
    title: "Quick results",
    text: "Most images are ready in seconds, and cleaning runs in your browser where possible.",
    color: "bg-[#ffe500]",
  },
  {
    icon: Ruler,
    title: "Clear limits",
    text: "Every tool shows its supported file types and size limits before you start.",
    color: "bg-[#a8e6cf]",
  },
  {
    icon: Eye,
    title: "Honest scope",
    text: "Visible marks only. Invisible data such as SynthID stays. Edit only files you own or may change.",
    color: "bg-[#bae6fd]",
  },
];

const card = "rounded-2xl border-[2.5px] border-[#0b0f0d] bg-white shadow-[5px_5px_0px_#0b0f0d]";

export function HomeAbout() {
  return (
    <section id="about-bellix" aria-labelledby="home-seo-title" className="px-4 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <header className="text-center">
          <p className="inline-block rounded-full border-2 border-[#0b0f0d] bg-[#d0f471] px-4 py-1.5 text-xs font-black uppercase tracking-wider text-[#0b0f0d]">
            About Bellix
          </p>
          <h2
            id="home-seo-title"
            className="mx-auto mt-4 max-w-3xl text-4xl sm:text-6xl font-black leading-[1.08] tracking-tight text-[#0b0f0d]"
          >
            Remove visible watermarks.{" "}
            <span className="inline-block rounded-lg bg-[#0b0f0d] px-3 text-[#d0f471]">
              Keep your picture.
            </span>
          </h2>
        </header>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <article className={`${card} p-7`}>
            <h3 className="text-2xl font-black text-[#0b0f0d]">What is Bellix?</h3>
            <p className="mt-3 text-base leading-relaxed text-zinc-700">
              Bellix is a web-based editing suite with two tools: an image watermark remover for
              visible corner sparkle marks and a video watermark remover for Gemini and Veo clips.
              It is free to use and runs in the browser with nothing to install. It removes visible
              marks only, not invisible watermarks such as SynthID.
            </p>
          </article>
          <article className={`${card} p-7`}>
            <h3 className="text-2xl font-black text-[#0b0f0d]">
              AI watermark remover for images and videos
            </h3>
            <p className="mt-3 text-base leading-relaxed text-zinc-700">
              The image cleaner works in your browser, keeps the original dimensions and supports
              batch queues. The video cleaner accepts MP4, MOV, WebM and MKV clips up to 500 MB and
              gives you Restore and Crop modes, with a side-by-side player to compare before you
              export.
            </p>
          </article>
        </div>

        <h3 className="mt-14 text-center text-3xl font-black text-[#0b0f0d]">What makes it easy</h3>
        <ul className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {REASONS.map(({ icon: Icon, title, text, color }) => (
            <li key={title} className={`${card} p-5`}>
              <span
                className={`flex size-12 items-center justify-center rounded-xl border-2 border-[#0b0f0d] ${color}`}
              >
                <Icon className="size-6 text-[#0b0f0d]" />
              </span>
              <p className="mt-4 text-lg font-black text-[#0b0f0d]">{title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
