import Link from "next/link";

// Real demonstration images for the video tool. Every caption states only what was observed in one test clip.
export function VideoDemo() {
  return (
    <section
      className="mx-auto max-w-5xl px-4 sm:px-6 pb-12"
      aria-label="Gemini and Veo video watermark cleanup example"
    >
      <div className="rounded-xl border-[2.5px] border-[#0b0f0d] bg-white p-6 sm:p-10 shadow-[6px_6px_0px_#0b0f0d] space-y-6 text-[#0b0f0d]">
        <div className="space-y-2">
          <h2 className="text-2xl font-black">A real before and after from the video tool</h2>
          <p className="text-sm sm:text-base text-[#26302b] font-medium leading-relaxed">
            This is one frame of an 8-second Veo test clip (720 by 1280, 192 frames) cleaned with
            the same engine as the tool above. The output kept the same size, the same 192 frames
            and an AAC audio track of the same length. One clip is not a guarantee: results depend
            on your source video, so compare the original and the cleaned file before you use it.
          </p>
        </div>

        <figure className="space-y-2">
          <img
            src="/seo/veo-watermark-removal-before-after.webp"
            alt="Before and after Veo video watermark cleanup"
            width={1200}
            height={520}
            loading="lazy"
            decoding="async"
            className="w-full h-auto rounded-lg border-2 border-[#0b0f0d]"
          />
          <figcaption className="text-xs font-semibold text-[#26302b]">
            Zoomed bottom-right corner: the small Veo mark before cleanup and after.
          </figcaption>
        </figure>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
          <figure className="space-y-2">
            <img
              src="/seo/gemini-video-cleaner-preview.webp"
              alt="Gemini and Veo video watermark cleanup preview of a cleaned frame"
              width={506}
              height={900}
              loading="lazy"
              decoding="async"
              className="w-full h-auto rounded-lg border-2 border-[#0b0f0d]"
            />
            <figcaption className="text-xs font-semibold text-[#26302b]">
              The full cleaned frame, uncropped.
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <img
              src="/seo/bellix-video-watermark-tool.webp"
              alt="Bellix online video watermark removal tool"
              width={1200}
              height={769}
              loading="lazy"
              decoding="async"
              className="w-full h-auto rounded-lg border-2 border-[#0b0f0d]"
            />
            <figcaption className="text-xs font-semibold text-[#26302b]">
              The upload screen of the video tool.
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <img
              src="/seo/gemini-video-watermark-remover.webp"
              alt="Gemini video watermark remover by Bellix"
              width={1200}
              height={630}
              loading="lazy"
              decoding="async"
              className="w-full h-auto rounded-lg border-2 border-[#0b0f0d]"
            />
            <figcaption className="text-xs font-semibold text-[#26302b]">
              Before and after of the Gemini sparkle on another test video.
            </figcaption>
          </figure>
        </div>

        <p className="text-sm text-[#26302b] font-medium">
          Also see the{" "}
          <Link href="/image" className="underline font-bold">
            Gemini Image Watermark Remover
          </Link>{" "}
          or go back to the{" "}
          <Link href="/" className="underline font-bold">
            Bellix homepage
          </Link>
          . Only edit videos you own or have permission to edit. Bellix is not affiliated with
          Google and does not remove invisible SynthID marks.
        </p>
      </div>
    </section>
  );
}
