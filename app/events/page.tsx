import type { Metadata } from "next";
import EventsPage from "@/components/events/EventsPage";

const title = "Events | michelle liu";
const description = "Design meetups, dinners, workshops, and coworking hosted by Michelle Liu.";

const ogImage = {
  url: "https://www.liumichelle.com/og-image.jpg?v=6",
  width: 1200,
  height: 628,
  alt: title,
};

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
    url: "https://www.liumichelle.com/events",
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    site: "@michelletliu",
    creator: "@michelletliu",
    title,
    description,
    images: [ogImage.url],
  },
};

export default function Page() {
  return <EventsPage />;
}
