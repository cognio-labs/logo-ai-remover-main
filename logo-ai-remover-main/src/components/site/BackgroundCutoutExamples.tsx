import Link from "next/link";

const imageDirectory = "/examples/background-removal";
const examples = [
  {
    slug: "amber-bottle-product",
    title: "Product photo background removal",
    subject: "An amber pump bottle",
    background: "a blue tabletop",
    tip: "Check the edge around the pump and the base of the bottle. Preview the cutout on the color you plan to use in your listing.",
  },
  {
    slug: "curly-hair-portrait",
    title: "Portrait and hair cutouts",
    subject: "A person with curly hair and an ivory sweater",
    background: "a sunlit studio wall",
    tip: "Zoom in around the curls before using the cutout in a profile image. Hair similar in color to the background can be harder to separate.",
  },
  {
    slug: "golden-retriever-pet",
    title: "Pet photo cutouts",
    subject: "A golden retriever",
    background: "a shaded garden",
    tip: "Check the edges around the ears, paws and fur. A transparent PNG lets you test the cutout on both light and dark backgrounds.",
  },
];

export function BackgroundCutoutExamples() {
  return (
    <section
      aria-labelledby="cutout-examples"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6"
    >
      <h2 id="cutout-examples" className="text-3xl font-black tracking-tight sm:text-4xl">
        Background removal before and after
      </h2>
      <p className="mt-3 max-w-3xl">
        Compare three sample images with the transparent PNGs exported by Bellix. The checkerboard
        shows the transparent area.
      </p>
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {examples.map(({ slug, title, subject, background, tip }) => (
          <figure key={slug} className="rounded-xl border-2 border-[#0b0f0d] bg-white p-4">
            <h3 className="text-lg font-black">{title}</h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div>
                <p className="mb-1 text-sm font-bold">Original</p>
                <img
                  src={`${imageDirectory}/${slug}-original.jpg`}
                  alt={`${subject} against ${background}`}
                  width={512}
                  height={1024}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full rounded-md"
                />
              </div>
              <div>
                <p className="mb-1 text-sm font-bold">Cutout</p>
                <img
                  src={`${imageDirectory}/${slug}-cutout.png`}
                  alt={`${subject} isolated on a transparent background`}
                  width={512}
                  height={1024}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full rounded-md bg-[#efefeb]"
                  style={{
                    backgroundImage:
                      "repeating-conic-gradient(#d9ded8 0% 25%, transparent 0% 50%)",
                    backgroundSize: "16px 16px",
                  }}
                />
              </div>
            </div>
            <figcaption className="mt-3 text-sm leading-relaxed">{tip}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-5 font-bold underline">
        <Link href="/watch/product-photo-cutout">Watch the product photo demo</Link>
        <Link href="/background-remover/sample-images">Browse more sample images</Link>
      </div>
    </section>
  );
}
