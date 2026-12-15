import { LegalPage } from "@/components/site/LegalPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/chrome-extension-privacy",
  "Bellix Chrome Extension Privacy Policy",
  "How the Bellix Chrome extension handles your files: processed on your device, never uploaded, with no accounts and no tracking.",
  true,
);

const sections = [
  {
    heading: "What the extension does",
    body: [
      "The Bellix Chrome extension removes the visible Gemini sparkle watermark from an image or video that you choose. It is free to use, needs no account or sign-in, and has no credits, plans or usage limits.",
    ],
  },
  {
    heading: "File uploads and processing",
    body: [
      "Your files are not uploaded. The extension reads the file you pick, removes the watermark and creates the result entirely inside your browser, using code that ships inside the extension. No image, video, file name or file detail is sent to Bellix or to any other server.",
      "Because nothing is sent, the extension does not use Bellix servers or any third-party processing service.",
    ],
  },
  {
    heading: "Storage and retention",
    body: [
      "While you work, the original and the result are held in your browser's memory. They are discarded when you choose another file, press Process another, or close the extension page. Nothing is kept on Bellix servers, because nothing reaches them.",
      "Videos open in a full browser tab, because the small popup closes when it loses focus. To pass your video to that tab, the extension briefly stores one copy in its own local browser storage (IndexedDB). It is deleted as soon as the tab has read it, and any copy left behind is removed after 5 minutes at the latest.",
      "The extension saves one preference, your light or dark theme, in local browser storage. Uninstalling the extension removes its stored data.",
      "The result is saved to your computer only when you press Download.",
    ],
  },
  {
    heading: "Information we collect",
    body: [
      "The extension does not collect, transmit or sell personal information, usage data, analytics or device information. It makes no network requests of its own and requests no browser permissions.",
    ],
  },
  {
    heading: "Links to Bellix.us",
    body: [
      "The Open Bellix website button and the logo open bellix.us in a new tab. The address includes campaign tags (utm_source=chrome_extension and similar) that say only which button was used. They never include file information. Once you are on bellix.us, the main Bellix privacy policy applies, including its use of analytics.",
    ],
  },
  {
    heading: "Responsible use",
    body: [
      "Use the extension only on content you own or are allowed to edit. It removes the visible Gemini sparkle only. It does not remove invisible SynthID or other provenance marks, and Bellix does not claim that it does.",
    ],
  },
  {
    heading: "Changes and questions",
    body: [
      "If the extension ever starts collecting data or contacting a server, this policy will be updated first and the change will appear in the extension's Chrome Web Store listing. The main site policy is at bellix.us/privacy-policy.",
    ],
  },
];

export default function Page() {
  return (
    <LegalPage title="Chrome Extension Privacy Policy" updated="15 December 2026" sections={sections} />
  );
}
