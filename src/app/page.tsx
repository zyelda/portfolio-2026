import Navbar from "@/components/shared/navbar";
import Footer from "@/components/shared/footer";
import ProjectSection from "@/components/sections/project-section";
import HeroSection from "@/components/sections/hero-section";
import AboutSection from "@/components/sections/about-section";
import CertificateSection from "@/components/sections/certificate-section";
import { GuestbookSection } from "@/components/sections/guestbook-section";
import ContactSection from "@/components/sections/contact-section";
import { ChatWidget } from "@/components/chat-widget";

export default function Home() {
  return (
    <>
      <Navbar />

      <HeroSection />
      <AboutSection />
      <ProjectSection />
      <CertificateSection />
      <GuestbookSection />
      <ContactSection />

      <Footer />
      <ChatWidget />
    </>
  );
}
