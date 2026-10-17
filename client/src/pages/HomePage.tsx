import ComplianceStrip from "@/components/home/ComplianceStrip"
import CounterWorkflow from "@/components/home/CounterWorkflow"
import CTASection from "@/components/home/CtaSection"
import FeaturesSection from "@/components/home/FeaturesSection"
import HeroSection from "@/components/home/HeroSection"
import ModulesSection from "@/components/home/ModulesSection"
import PricingSection from "@/components/home/PricingSection"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <HeroSection />
      <ComplianceStrip />
      <FeaturesSection />
      <ModulesSection />
      <CounterWorkflow />
      <PricingSection />
      <CTASection />
    </div>
  )
}