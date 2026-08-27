import { SiteFooter, SiteHeader } from "@/components/site-shell";
import { HeroSection } from "@/components/home/hero-section";
import { RtiQueryCard } from "@/components/home/rti-query-card";
import { ExampleCategories } from "@/components/home/example-categories";
import { HowItWorks } from "@/components/home/how-it-works";
import { TrustSection, DisclaimerBanner } from "@/components/home/trust-section";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <HeroSection>
          <RtiQueryCard />
        </HeroSection>
        <ExampleCategories />
        <HowItWorks />
        <TrustSection />
        <DisclaimerBanner />
      </main>
      <SiteFooter />
    </>
  );
}