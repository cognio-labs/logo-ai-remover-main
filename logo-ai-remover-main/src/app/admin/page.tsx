import AdminPage from "@/routes/admin";

export const metadata = {
  title: "Private Admin | Bellix",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminPage />;
}
