import type { Metadata } from "next";
import AboutPage from "@/components/about/AboutPage";

const aboutDescription =
  "Hi, I'm Michelle! I love art, business, technology, & the ways that they can work together to create extraordinary products for people. I obsess over crafting beautiful tools for creation & human connection. I view myself as an artist at heart, designing where beauty meets tactile utility. I like to think of it as my ikigai: the constant pursuit of an intersection between passion, profession, & personal mission. 3 words to describe me: Golden Retriever Energy (even on the bad days)";

const ogImage = {
  url: "https://www.liumichelle.com/og-image.jpg?v=6",
  width: 1200,
  height: 628,
  alt: "About | michelle liu",
};

export const metadata: Metadata = {
  title: "About | michelle liu",
  description: aboutDescription,
  openGraph: {
    title: "About | michelle liu",
    description: aboutDescription,
    url: "https://www.liumichelle.com/about",
    images: [ogImage],
  },
  twitter: {
    title: "About | michelle liu",
    description: aboutDescription,
    images: [ogImage.url],
  },
};

export default function Page() {
  return <AboutPage />;
}
