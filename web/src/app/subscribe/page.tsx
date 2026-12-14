import type { Metadata } from "next";
import { CopyFeedLink } from "@/components/CopyFeedLink";
import { PageHeader } from "@/components/PageHeader";
import { ARCHIVE_LIST_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Subscribe • The Island",
  description:
    "Subscribe to The Island's podcast feed — get every new episode in your podcast app automatically.",
};

const steps = [
  {
    label: "Copy the link",
    body: "Tap the copy button above, or select the link and copy it.",
  },
  {
    label: "Open your podcast app",
    body: 'Apple Podcasts, Overcast, Pocket Casts, and most others all have a way to add a show — look for "Add Show by URL" or "Follow a Show."',
  },
  {
    label: "Paste it in",
    body: "New episodes of The Island will show up in your app automatically from here on.",
  },
];

export default function SubscribePage() {
  return (
    <div>
      <PageHeader title="Subscribe" />

      {/* Page body */}
      <div style={{ background: 'var(--gold)', padding: 44, maxWidth: 720 }}>
        <p style={{ fontSize: 16, lineHeight: 1.6, color: 'var(--gold-dark)', marginTop: 0 }}>
          New episodes land here the moment they&apos;re archived — full mixes, tracklists,
          and all the dub, reggae, and dancehall from WART 95.5 FM. Add the link below to
          your podcast app and every future show shows up automatically.
        </p>

        <CopyFeedLink />

        <h2 style={{
          fontWeight: 900, fontSize: 22,
          color: 'var(--gold-dark)', marginTop: 40, marginBottom: 20,
        }}>
          How to add it
        </h2>

        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {steps.map((step, i) => (
            <li
              key={step.label}
              style={{
                display: 'flex',
                gap: 16,
                background: 'var(--gold-cream)',
                borderLeft: '4px solid var(--green)',
                padding: '16px 20px',
              }}
            >
              <span style={{
                fontWeight: 900, fontSize: 22,
                color: 'var(--gold-deep)', lineHeight: 1.3, flexShrink: 0,
              }}>
                {i + 1}
              </span>
              <div>
                <p style={{ fontWeight: 600, fontSize: 15, color: 'var(--gold-dark)', margin: '0 0 4px' }}>
                  {step.label}
                </p>
                <p style={{ fontSize: 14, color: 'var(--gold-mid)', margin: 0 }}>
                  {step.body}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <p style={{ fontSize: 15, color: 'var(--gold-dark)', marginTop: 40 }}>
          Prefer to browse by hand? Every episode is also archived on{" "}
          <a
            href={ARCHIVE_LIST_URL}
            target="_blank"
            rel="noreferrer noopener"
            style={{ color: 'var(--gold-dark)' }}
          >
            archive.org
          </a>
          , or view the{" "}
          <a href="/podcast.xml" style={{ color: 'var(--gold-dark)' }}>
            raw feed
          </a>.
        </p>
      </div>
    </div>
  );
}
