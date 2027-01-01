import { LegalPage } from "@/components/site/LegalPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/terms-and-conditions",
  "Terms of Service",
  "The rules for using Bellix: permitted use, your content, accounts, payments and availability.",
  true,
);

const sections = [
  {
    heading: "Using Bellix",
    body: [
      "By using Bellix you agree to these terms. If you do not agree, do not use the service.",
    ],
  },
  {
    heading: "Your files and permitted use",
    body: [
      "You keep the rights to your files. Only edit content that you own or have permission to change.",
      "Do not use Bellix to remove watermarks, credits or ownership marks from other people's work without their permission, to infringe any right, to deceive others or to break the law.",
    ],
  },
  {
    heading: "Accounts and connected apps",
    body: [
      "Keep your sign-in secure. You are responsible for what happens through your account, including through apps you connect to it.",
      "Do not bypass usage limits, attack the service or access other people's data. Accounts that do may be limited or closed.",
    ],
  },
  {
    heading: "Price and limits",
    body: [
      "Bellix is free to use. There are no paid plans and no checkout. Technical limits, such as file size, apply, and we may limit use to prevent abuse.",
    ],
  },
  {
    heading: "Availability and liability",
    body: [
      "The service is provided as is. Results vary with the file, features may change or be unavailable, and you should keep your original files and check every result.",
      "To the extent the law allows, Bellix is not liable for indirect losses from using or being unable to use the service.",
    ],
  },
  {
    heading: "Privacy and changes",
    body: [
      "Our Privacy Policy at bellix.us/privacy-policy explains how data is handled. We may update these terms; the date above shows the latest version.",
    ],
  },
];

export default function Page() {
  return <LegalPage title="Terms of Service" updated="1 January 2027" sections={sections} />;
}
