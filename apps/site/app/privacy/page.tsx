import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "How the DigiSkye public website handles information, and how the Digiprint MVP treats identity, vault, and permission data.",
};

export default function PrivacyPage() {
  return (
    <main className="container-site py-16">
      <p className="section-kicker">Privacy</p>
      <h1 className="font-display text-4xl tracking-[-0.05em] sm:text-5xl">Privacy policy</h1>
      <p className="mt-4 text-sm text-[#9d90b3]">Last updated: December 24, 2026</p>

      <div className="prose-legal mt-8 max-w-3xl">
        <p>
          This policy describes the public DigiSkye company website and, at a
          high level, the Digiprint MVP documented in the product repository. It
          is written for reviewers and visitors. It is not a substitute for a
          later production privacy notice if DigiSkye launches a hosted consumer
          service.
        </p>

        <h2>Who we are</h2>
        <p>
          DigiSkye is a founder-led company building a permission-based digital
          communications identity. The public website is an informational
          company footprint.
        </p>

        <h2>What this website collects</h2>
        <p>
          The marketing site does not create user accounts, set advertising
          cookies, or run a third-party analytics tag in this release. The
          early-access form validates input in the browser and shows a local
          confirmation. It does not transmit names, emails, or messages to a
          DigiSkye server.
        </p>
        <p>
          Hosting providers may collect standard request logs such as IP
          address, user agent, and requested URL as part of delivering the
          site. Those logs are controlled by the hosting platform, not by a
          DigiSkye application database.
        </p>

        <h2>What the Digiprint MVP stores</h2>
        <p>
          The current MVP is a first-party identity service. When used, it
          stores:
        </p>
        <ul>
          <li>Digiprint identifiers, display names, and Ed25519 public keys.</li>
          <li>Short-lived challenges, sessions, and invitation tokens.</li>
          <li>Connection status and per-capability permission flags.</li>
          <li>Vault ciphertext, IVs, and KDF parameters — not vault passphrases or plaintext.</li>
          <li>Audit events for account and authorization actions.</li>
        </ul>
        <p>
          Private keys are generated in the browser. The server is designed to
          keep only public JWK fields. Vault content is encrypted on the device
          with PBKDF2-SHA256 and AES-256-GCM before upload.
        </p>

        <h2>How information is used</h2>
        <p>
          MVP data is used to register identities, authenticate signed
          challenges, enforce connection permissions, return a user’s own vault
          ciphertext, and show that user their recent audit events. DigiSkye
          does not sell personal information.
        </p>

        <h2>Sharing</h2>
        <p>
          Public identity lookup can return a Digiprint, display name, and
          creation time. Invitation links reveal the inviting identity’s public
          details to someone who holds the token. DigiSkye does not publish
          customer lists or share MVP records for advertising.
        </p>

        <h2>Retention and security</h2>
        <p>
          Challenges expire after 60 seconds. Invitations expire after 15
          minutes. Sessions expire after 15 minutes. Deployment of the MVP
          requires HTTPS. Browser and device security remain the user’s
          responsibility.
        </p>

        <h2>Children</h2>
        <p>
          The public website and MVP are not directed at children under 13.
        </p>

        <h2>Changes</h2>
        <p>
          If DigiSkye later operates a hosted production service, collects
          contact-form submissions, or adds analytics, this policy will be
          updated before those practices begin.
        </p>

        <h2>Contact</h2>
        <p>
          Use the early-access section on the homepage to prepare a note for
          the founder. That form currently confirms locally and does not send
          email.
        </p>
      </div>
    </main>
  );
}
