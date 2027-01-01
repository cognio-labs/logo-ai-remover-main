import { LegalPage } from "@/components/site/LegalPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/privacy-policy",
  "Privacy Policy",
  "What Bellix collects, how it is used, which services process it and how to ask for deletion.",
  true,
);

const sections = [
  {
    heading: "Files you edit",
    body: [
      "The Gemini image cleaner runs in your browser; if that fails, the image is sent to Bellix's processing service. Some video modes and formats send the file to a Bellix video worker.",
      "Most editing runs in your browser, and those files stay on your device. Some features, such as text detection or removal, background processing and integrations you choose to connect, send the file to a processing service so the result can be produced.",
      "Do not upload files you are not allowed to share with such a service.",
    ],
    link: { href: "/chrome-extension-privacy", label: "Privacy policy for the Chrome extension" },
  },
  {
    heading: "Information we collect",
    body: [
      "Account: when you sign in with Google we receive your email address, name and profile picture.",
      "Activity: usage counts for daily limits, saved projects, sign-in events and your country code.",
      "Messages: what you send through the contact form or the support chat.",
      "Processing alerts: when an image or video finishes processing, the site owner gets an email with the tool name, time and country. Your file is not attached.",
      "Payments: order and subscription records. Card details are entered with the payment provider, not stored by Bellix.",
      "Technical: cookies and browser storage for sign-in, limits, preferences and local history, plus analytics about pages visited.",
    ],
  },
  {
    heading: "How we use it",
    body: [
      "To run the service, apply usage limits, keep accounts secure, answer you, handle payments and understand which features are used.",
    ],
  },
  {
    heading: "Services that process data for us",
    body: [
      "Vercel (hosting), Supabase (accounts and database), Google (sign-in, Analytics and Tag Manager), DataFast (analytics), Crisp (support chat), Resend (email), Razorpay (payments) and, only if you connect it, Canva.",
      "These providers may process data outside your country.",
    ],
  },
  {
    heading: "Connected apps, including ChatGPT and Claude",
    body: [
      "You can connect an app such as ChatGPT or Claude to your Bellix account. It can act on your account with your permission, for example to read your profile, projects and subscription or to create a project. What you type into that app is handled under that app's own privacy policy.",
      "You can disconnect an app at any time at bellix.us/oauth/consent.",
    ],
  },
  {
    heading: "Keeping and deleting data",
    body: [
      "Account data is kept while your account exists. Records needed for payments, security or legal duties may be kept longer.",
      "To get a copy of your data, correct it or delete your account, write to us from the email address on the account.",
    ],
  },
  {
    heading: "Changes",
    body: ["We will update the date above when this policy changes."],
  },
];

export default function Page() {
  return <LegalPage title="Privacy Policy" updated="1 January 2027" sections={sections} />;
}
