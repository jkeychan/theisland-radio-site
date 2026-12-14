"use client";

import { useState, useEffect } from "react";
import Script from "next/script";

const RECAPTCHA_SITE_KEY =
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ??
  "6LdDWMErAAAAAHXrUTKEYmc_WpT_VQPdG0mCnBTy";
const FORMSPREE_ENDPOINT =
  process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT ??
  (process.env.NEXT_PUBLIC_FORMSPREE_FORM_ID
    ? `https://formspree.io/f/${process.env.NEXT_PUBLIC_FORMSPREE_FORM_ID}`
    : "https://formspree.io/f/movnkqbe");

export function ContactForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [recaptchaReady, setRecaptchaReady] = useState(false);
  const [loadRecaptcha, setLoadRecaptcha] = useState(false);

  // Cleanup reCAPTCHA elements when component unmounts
  useEffect(() => {
    return () => {
      document.querySelector(".grecaptcha-badge")?.remove();
      document
        .querySelectorAll(
          'iframe[src*="recaptcha"], script[src*="recaptcha"], [id*="recaptcha"]',
        )
        .forEach((el) => el.remove());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).grecaptcha = undefined;
    };
  }, []);

  const handleRecaptchaLoad = () => {
    window.grecaptcha?.ready(() => setRecaptchaReady(true));
  };

  const startRecaptcha = () => setLoadRecaptcha(true);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Read the fields now: they are disabled while submitting, and disabled
    // fields are left out of FormData.
    const form = event.currentTarget;
    const formData = new FormData(form);
    setIsSubmitting(true);
    setSubmitStatus("idle");

    try {
      if (!window.grecaptcha || !recaptchaReady) {
        console.error("reCAPTCHA not ready");
        setSubmitStatus("error");
        return;
      }

      const token = await window.grecaptcha.execute(RECAPTCHA_SITE_KEY, {
        action: "contact_form",
      });
      formData.append("g-recaptcha-response", token);

      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        body: formData,
        headers: { Accept: "application/json" },
      });

      if (response.ok) {
        setSubmitStatus("success");
        form.reset();
      } else {
        console.error("Formspree error response:", await response.text());
        setSubmitStatus("error");
      }
    } catch (error) {
      console.error("Form submission error:", error);
      setSubmitStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const notReady = isSubmitting || !recaptchaReady;

  return (
    <>
      {loadRecaptcha && (
        <Script
          src={`https://www.google.com/recaptcha/api.js?render=${RECAPTCHA_SITE_KEY}`}
          strategy="afterInteractive"
          onLoad={handleRecaptchaLoad}
        />
      )}

      <form
        onSubmit={handleSubmit}
        onFocus={startRecaptcha}
        onPointerDown={startRecaptcha}
      >
        <div className="form-field">
          <label htmlFor="contact-name" className="form-label">
            Name
          </label>
          <input
            id="contact-name"
            name="name"
            required
            disabled={isSubmitting}
            className="form-input"
          />
        </div>

        <div className="form-field">
          <label htmlFor="contact-email" className="form-label">
            Email
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            disabled={isSubmitting}
            className="form-input"
          />
        </div>

        <div className="form-field">
          <label htmlFor="contact-subject" className="form-label">
            Subject
          </label>
          <input
            id="contact-subject"
            name="subject"
            required
            disabled={isSubmitting}
            className="form-input"
          />
        </div>

        <div className="form-field">
          <label htmlFor="contact-message" className="form-label">
            Message
          </label>
          <textarea
            id="contact-message"
            name="message"
            required
            rows={6}
            disabled={isSubmitting}
            className="form-input"
          />
        </div>

        {submitStatus === "success" && (
          <div
            style={{
              background: "var(--gold-cream)",
              borderLeft: "6px solid var(--green)",
              padding: "16px 20px",
              fontSize: 15,
              color: "var(--green)",
              marginBottom: 20,
            }}
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            Message sent successfully! We&apos;ll get back to you soon.
          </div>
        )}
        {submitStatus === "error" && (
          <div
            style={{
              background: "var(--gold-cream)",
              borderLeft: "6px solid var(--red)",
              padding: "16px 20px",
              fontSize: 15,
              color: "var(--red)",
              marginBottom: 20,
            }}
            role="alert"
            aria-live="assertive"
            aria-atomic="true"
          >
            There was an error sending your message. Please try again.
          </div>
        )}

        <button
          type="submit"
          disabled={notReady}
          onPointerEnter={startRecaptcha}
          style={{
            background: "var(--red)",
            color: "var(--gold-cream)",
            fontSize: 11,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            border: "none",
            borderRadius: 0,
            padding: "12px 28px",
            cursor: notReady ? "not-allowed" : "pointer",
            opacity: notReady ? 0.6 : 1,
          }}
        >
          {isSubmitting ? "Sending..." : !recaptchaReady ? "Loading..." : "Send"}
        </button>

        {/* Hidden fields for Formspree */}
        <input
          type="hidden"
          name="_subject"
          value="Contact Form Submission — The Island"
        />
        <input type="hidden" name="_gotcha" />
      </form>
    </>
  );
}
