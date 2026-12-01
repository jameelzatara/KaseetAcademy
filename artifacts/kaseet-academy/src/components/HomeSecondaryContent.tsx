import ConsultationSection from '@/components/ConsultationSection';
import FAQSection from '@/components/FAQSection';
import SiteFooter from '@/components/SiteFooter';
import TestimonialsSection from '@/components/TestimonialsSection';
import TracksSection from '@/components/TracksSection';
import StudentProjectsSection from '@/components/StudentProjectsSection';

export default function HomeSecondaryContent() {
  return (
    <>
      <div id="tracks"><TracksSection /></div>
      <div id="student-projects"><StudentProjectsSection /></div>
      <div id="testimonials"><TestimonialsSection /></div>
      <ConsultationSection />
      <FAQSection />
      <SiteFooter />
    </>
  );
}