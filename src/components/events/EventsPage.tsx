"use client";

import { useHeroAnimation } from "../../hooks/useHeroAnimation";
import Footer from "../layout/Footer";
import NavigationTabs from "../layout/NavigationTabs";
import PageHeader from "../layout/PageHeader";
import EventsGrid from "./EventsGrid";

export default function EventsPage() {
  const heroAnimationPlayed = useHeroAnimation();

  return (
    <div className="bg-white flex flex-col items-center relative size-full min-h-screen">
      <PageHeader variant="events" heroAnimationPlayed={heroAnimationPlayed}>
        <p>Bringing good people together,</p>
        <p>one polaroid at a time.</p>
      </PageHeader>
      <NavigationTabs activeTab="events" heroAnimationPlayed={heroAnimationPlayed} />
      <main className="w-full px-16 pt-4 pb-16 max-md:px-6">
        <EventsGrid className="lg:grid-cols-4" />
      </main>
      <Footer />
    </div>
  );
}
