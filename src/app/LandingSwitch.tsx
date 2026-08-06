'use client';
import { useIsMobile } from '@/hooks/use-device';
import { SceneWrapper } from '@/components/landing/scene/SceneWrapper';
import { Navbar } from '@/components/landing/navbar';
import { HeroSection } from '@/components/landing/hero-section';
import { FeaturesSection } from '@/components/landing/features-section';
import { ModelsSection } from '@/components/landing/models-section';
import { RoiCalculatorSection } from '@/components/landing/roi-calculator-section';
import { HowItWorksSection } from '@/components/landing/how-it-works';
import { PricingSection } from '@/components/landing/pricing-section';
import { TestimonialsSection } from '@/components/landing/testimonials-section';
import { ValidationSection } from '@/components/landing/validation-section';
import { Footer } from '@/components/landing/footer';
import { MobileLanding } from '@/components/mobile/landing/MobileLanding';

export function LandingSwitch() {
  const isMobile = useIsMobile();
  if (isMobile) return <MobileLanding />;
  return (
    <main id="main-content" className="relative min-h-screen overflow-hidden bg-transparent selection:bg-cyan-500/30">
      <SceneWrapper />
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <ModelsSection />
      <RoiCalculatorSection />
      <HowItWorksSection />
      <PricingSection />
      <TestimonialsSection />
      <ValidationSection />
      <Footer />
    </main>
  );
}
