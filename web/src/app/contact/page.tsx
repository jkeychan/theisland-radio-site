import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = {
  title: "Contact • The Island",
  description:
    "Get in touch with DJ Dub Tractor and The Island radio show on WART 95.5 FM.",
};

export default function ContactPage() {
  return (
    <>
      <PageHeader title="Contact" />

      {/* Page body */}
      <div style={{ background: "var(--gold)", padding: 44 }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
          <ContactForm />
        </div>
      </div>
    </>
  );
}
