import type { Metadata } from "next";
import { libraryMetadata } from "@/components/library/libraryMetadata";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; mode: string }>;
  searchParams: Promise<{ shelf?: string | string[] }>;
}): Promise<Metadata> {
  const [{ slug, mode }, { shelf }] = await Promise.all([params, searchParams]);
  return slug === "library" ? libraryMetadata(`/project/library/${mode}`, shelf) : {};
}

export default function Page() {
  return null;
}
