import { AiArenaSection } from '../components/landing/AiArenaSection';
import { HeroSection } from '../components/landing/HeroSection';
import { LandingNavbar } from '../components/landing/LandingNavbar';
import { LiveCampaignsSection } from '../components/landing/LiveCampaignsSection';
import { StackingStepsSection } from '../components/landing/StackingStepsSection';
import { TrustAndFaqSection } from '../components/landing/TrustAndFaqSection';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#111111] overflow-x-clip">
      <LandingNavbar />
      <main>
        <HeroSection />
        <StackingStepsSection />
        <AiArenaSection />
        <LiveCampaignsSection />
        <TrustAndFaqSection />
      </main>
    </div>
  );
}
