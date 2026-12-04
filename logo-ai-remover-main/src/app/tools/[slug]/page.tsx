import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ImageToolPage } from "@/routes/tools.$slug";
import { getImageTool } from "@/lib/imageTools/catalog";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tool = getImageTool(slug);
  if (!tool) return { title: "Image tool not found | Bellix" };
  const title = `${tool.title} Online — Free Image Editor`;
  const description = `${tool.description} Edit and preview your image with Bellix before downloading.`;
  const url = `https://www.bellix.us/tools/${tool.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", url, title, description, images: [{ url: tool.image }] },
    twitter: { card: "summary_large_image", title, description, images: [tool.image] },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const tool = getImageTool(slug);
  if (!tool) notFound();
  return <ImageToolPage />;
}
