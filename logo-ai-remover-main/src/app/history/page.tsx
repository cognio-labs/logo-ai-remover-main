import { pageMetadata } from "@/lib/seo";
import HistoryPage from "@/routes/history";

export const metadata = pageMetadata(
  "/history",
  "Private Project History",
  "Review your Bellix editing history in this browser tab.",
  false,
);

export default function Page() {
  return <HistoryPage />;
}
