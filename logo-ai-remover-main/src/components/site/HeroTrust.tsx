import { Eye, Gift, Lock, Ruler } from "lucide-react";

const POINTS = [
  {
    icon: Gift,
    title: "Free, no sign-up",
    text: "Open a tool and add your file. No account, plan or checkout.",
  },
  {
    icon: Lock,
    title: "Images stay with you",
    text: "Image cleanup runs in your browser on your own device.",
  },
  {
    icon: Ruler,
    title: "Original size",
    text: "Your cleaned image keeps the same pixel dimensions.",
  },
  {
    icon: Eye,
    title: "Honest limits",
    text: "Visible marks only. Invisible SynthID is not removed.",
  },
];

/** Plain facts about the tools, shown under the hero buttons. */
export function HeroTrust() {
  return (
    <div className="px-trust">
      <h2>Preview before you export</h2>
      <p>Compare before and after, and download only when you are happy with it.</p>
      <ul>
        {POINTS.map(({ icon: Icon, title, text }) => (
          <li key={title}>
            <span aria-hidden="true">
              <Icon size={22} />
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
