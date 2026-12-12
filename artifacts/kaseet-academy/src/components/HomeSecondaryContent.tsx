import ClosingCta from '@/components/ClosingCta';
import ConsultationSection from '@/components/ConsultationSection';
import FAQSection from '@/components/FAQSection';
import SiteFooter from '@/components/SiteFooter';
import TestimonialsSection from '@/components/TestimonialsSection';
import MasterclassStage from '@/components/MasterclassStage';
import GradStage from '@/components/GradStage';

export default function HomeSecondaryContent() {
  return (
    <>
      <div id="tracks"><MasterclassStage /></div>
      <div id="student-projects"><GradStage /></div>
      <div id="testimonials"><TestimonialsSection /></div>
      <ConsultationSection />
      <FAQSection />
      <ClosingCta />
      <SiteFooter />
    </>
  );
}