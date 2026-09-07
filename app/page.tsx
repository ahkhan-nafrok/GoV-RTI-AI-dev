import { SiteFooter, SiteHeader } from "@/components/site-shell";
import { HeroSection } from "@/components/home/hero-section";
import { RtiQueryCard } from "@/components/home/rti-query-card";
import { HowItWorks } from "@/components/home/how-it-works";
import { RtiTimeline } from "@/components/home/rti-timeline";
import { TrustSection, DisclaimerBanner } from "@/components/home/trust-section";
import { AskSuchiWidget } from "@/components/home/ask-suchi-widget";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <HeroSection>
          <RtiQueryCard />
        </HeroSection>
        <HowItWorks />
        <RtiTimeline />
        <TrustSection />
        <DisclaimerBanner />
      </main>
      <SiteFooter />
      <AskSuchiWidget />
    </>
  );
}