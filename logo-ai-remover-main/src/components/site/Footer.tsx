import { SubscribeForm } from "@/components/marketing/SubscribeForm";
import TuckPileFooter from "@/components/ui/tuck-pile-footer";

// The sign-up band stays hidden until the owner has finished provider setup and sets
// NEXT_PUBLIC_MARKETING_SIGNUP_ENABLED=true.
const SIGNUP_ENABLED = process.env.NEXT_PUBLIC_MARKETING_SIGNUP_ENABLED === "true";

export function Footer() {
  return (
    <>
      {SIGNUP_ENABLED && <SubscribeForm />}
      <TuckPileFooter />
    </>
  );
}
