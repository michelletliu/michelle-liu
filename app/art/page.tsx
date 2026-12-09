import type { Metadata } from "next";
import ArtPage from "@/components/art/ArtPage";

const artDescription =
  "Paintings, drawings, graphite, sketchbooks, and murals by Michelle Liu.";

const artOgImage = {
  url: "https://www.liumichelle.com/og-image.jpg?v=6",
  width: 1200,
  height: 628,
  alt: "Art | michelle liu",
};

export const metadata: Metadata = {
  title: "Art | michelle liu",
  description: artDescription,
  openGraph: {
    title: "Art | michelle liu",
    description: artDescription,
    type: "website",
    url: "https://www.liumichelle.com/art",
    images: [artOgImage],
  },
  twitter: {
    card: "summary_large_image",
    site: "@michelletliu",
    creator: "@michelletliu",
    title: "Art | michelle liu",
    description: artDescription,
    images: [artOgImage.url],
  },
};

export default function Page() {
  return <ArtPage />;
}
