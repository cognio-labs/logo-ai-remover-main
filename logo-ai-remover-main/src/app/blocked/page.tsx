import Link from "next/link";
export default function BlockedPage() {
  return (
    <main className="grid min-h-[65vh] place-items-center bg-[#f7f5ee] p-5">
      <div className="max-w-lg rounded-xl border-[3px] border-[#0b0f0d] bg-white p-8 text-center shadow-[6px_6px_0_#0b0f0d]">
        <h1 className="text-3xl font-black">Account access paused</h1>
        <p className="mt-4 leading-relaxed">
          This Bellix account is temporarily blocked. If you think this is a mistake, contact{" "}
          <a className="font-bold underline" href="mailto:support@bellix.us">
            support@bellix.us
          </a>
          .
        </p>
        <Link href="/" className="mt-6 inline-block font-extrabold underline">
          Return home
        </Link>
      </div>
    </main>
  );
}
