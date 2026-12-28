import type { Metadata } from "next";
import { Suspense } from "react";
import LibraryPage from "@/components/library/LibraryPage";
import { libraryMetadata } from "@/components/library/libraryMetadata";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ shelf?: string | string[] }>;
}): Promise<Metadata> {
  const { shelf } = await searchParams;
  return libraryMetadata("/library", shelf);
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <LibraryPage />
    </Suspense>
  );
}
