import type { Metadata } from "next";
import { libraryMetadata } from "@/components/library/libraryMetadata";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ shelf?: string | string[] }>;
}): Promise<Metadata> {
  const [{ slug }, { shelf }] = await Promise.all([params, searchParams]);
  return slug === "library" ? libraryMetadata("/project/library", shelf) : {};
}

export default function Page() {
  return null;
}
