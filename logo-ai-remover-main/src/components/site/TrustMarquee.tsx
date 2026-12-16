import { Check } from "lucide-react";

// Every line here is a statement about the product, not a customer quote.
// Do not add names, quotes or star ratings unless they come from real users who agreed to be shown.
const POINTS = [
  { title: "Free to use", text: "No paid plan and no checkout.", image: 1 },
  { title: "No sign-up", text: "Open a tool, add your file and start.", image: 2 },
  { title: "Stays in your browser", text: "Images are cleaned on your own device.", image: 3 },
  { title: "Same size out", text: "Your image keeps its pixel dimensions.", image: 5 },
  { title: "Check before you save", text: "Compare before and after, then download.", image: 7 },
  { title: "Video too", text: "MP4, MOV, WebM and MKV in, MP4 out.", image: 6 },
  { title: "Honest limits", text: "Visible marks only. SynthID is not removed.", image: 9 },
];

const CSS = `
.trust-track{display:flex;width:max-content;animation:trust-scroll 40s linear infinite}
.trust-row:hover .trust-track,.trust-row:focus-within .trust-track{animation-play-state:paused}
@keyframes trust-scroll{to{transform:translateX(-50%)}}
@media (prefers-reduced-motion: reduce){.trust-row{overflow-x:auto}.trust-track{animation:none}}
`;

export function TrustMarquee() {
  return (
    <section aria-labelledby="trust-title" className="py-16">
      <style>{CSS}</style>
      <div className="px-4 text-center">
        <h2 id="trust-title" className="text-3xl sm:text-5xl font-black tracking-tight text-[#0b0f0d]">
          Trust what you can check yourself
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-base font-medium text-zinc-600">
          Clear about what Bellix does, and what it does not.
        </p>
      </div>

      <div className="trust-row mt-10 overflow-hidden">
        <div className="trust-track">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1} className="flex gap-5 pr-5 pb-2">
              {POINTS.map((point) => (
                <li
                  key={point.title}
                  className="w-[280px] shrink-0 rounded-xl border-[2.5px] border-[#0b0f0d] bg-white p-4 shadow-[4px_4px_0px_#0b0f0d]"
                >
                  <img
                    src={`/sphere/${point.image}.webp`}
                    alt=""
                    width={480}
                    height={480}
                    loading="lazy"
                    className="aspect-[4/3] w-full rounded-lg object-cover"
                  />
                  <p className="mt-4 flex items-center gap-2 text-lg font-black text-[#0b0f0d]">
                    <Check className="size-5 shrink-0 rounded bg-[#d0f471] p-0.5 stroke-[3]" />
                    {point.title}
                  </p>
                  <p className="mt-1 text-sm font-medium text-zinc-600">{point.text}</p>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
