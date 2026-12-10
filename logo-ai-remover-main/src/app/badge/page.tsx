import { pageMetadata } from "@/lib/seo";
import { CopyButton } from "@/components/site/CopyButton";

export const metadata = pageMetadata(
  "/badge",
  "Powered by Bellix Badge — Embed Code for Your Site",
  "Used Bellix to clean a background or watermark? Add a small Powered by Bellix badge to your site or portfolio with this copy-paste HTML snippet.",
  true,
  { keywords: ["powered by bellix", "bellix badge", "bellix embed"] },
);

const variants = [
  { id: "light", label: "Light badge", file: "bellix-badge-light.svg", bg: "bg-white" },
  { id: "dark", label: "Dark badge", file: "bellix-badge-dark.svg", bg: "bg-[#e9ece4]" },
] as const;

function snippet(file: string) {
  return `<a href="https://www.bellix.us" title="Bellix — background and watermark remover">\n  <img src="https://www.bellix.us/badge/${file}" alt="Powered by Bellix" width="160" height="40" />\n</a>`;
}

export default function BadgePage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-12 sm:py-20 text-[#0b0f0d]">
      <h1 className="text-4xl sm:text-5xl font-black tracking-tight">Powered by Bellix badge</h1>
      <p className="mt-4 text-lg leading-relaxed">
        If you used Bellix for your images, a badge is a simple way to credit the tool. It is entirely optional.
        Paste the snippet into your footer, credits page or portfolio. It is a normal link to{" "}
        <a href="https://www.bellix.us" className="underline font-bold">bellix.us</a>.
      </p>
      <div className="mt-8 grid gap-6">
        {variants.map((v) => (
          <section key={v.id} className="rounded-xl border-2 border-[#0b0f0d] bg-white p-5 shadow-[3px_3px_0_#0b0f0d]">
            <h2 className="text-xl font-black">{v.label}</h2>
            <div className={`mt-3 inline-block rounded-lg p-4 ${v.bg}`}>
              <a href="https://www.bellix.us" title="Bellix — background and watermark remover">
                <img src={`/badge/${v.file}`} alt="Powered by Bellix" width={160} height={40} />
              </a>
            </div>
            <pre className="mt-4 overflow-x-auto rounded-lg bg-[#0b0f0d] p-4 text-xs text-[#d0f471]">
              <code>{snippet(v.file)}</code>
            </pre>
            <div className="mt-3">
              <CopyButton text={snippet(v.file)} label="Copy HTML" />
            </div>
          </section>
        ))}
      </div>
      <p className="mt-8 text-sm leading-relaxed">
        The badge image is an SVG, so it stays sharp at any size. Please keep the link visible and unaltered.
      </p>
    </article>
  );
}
