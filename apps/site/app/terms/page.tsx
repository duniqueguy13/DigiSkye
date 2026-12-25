import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms",
  description:
    "Terms of use for the DigiSkye public website and a description of current MVP limitations.",
};

export default function TermsPage() {
  return (
    <main className="container-site py-16">
      <p className="section-kicker">Terms</p>
      <h1 className="font-display text-4xl tracking-[-0.05em] sm:text-5xl">Terms of use</h1>
      <p className="mt-4 text-sm text-[#9d90b3]">Last updated: December 24, 2026</p>

      <div className="prose-legal mt-8 max-w-3xl">
        <p>
          These terms apply to the public DigiSkye website. By using the site,
          you agree to them. If you do not agree, do not use the site.
        </p>

        <h2>Informational site</h2>
        <p>
          The website describes DigiSkye’s mission, working MVP, security model,
          and roadmap. Interactive elements, including the permission matrix,
          are product previews. They are not live Digiprint accounts and do not
          create a customer relationship.
        </p>

        <h2>No carrier or emergency service</h2>
        <p>
          DigiSkye does not currently provide cellular service, satellite
          internet, public telephone network connectivity, or emergency calling.
          The MVP does not replace 911 or any other emergency number. Keep using
          existing emergency services.
        </p>

        <h2>Roadmap statements</h2>
        <p>
          Native apps, WebRTC communications, business identities, and global
          connectivity are future work. Roadmap items are not offers, service
          levels, or partnership announcements.
        </p>

        <h2>Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Attempt to disrupt, probe, or overload the website.</li>
          <li>Misrepresent an affiliation with DigiSkye.</li>
          <li>Use the site to distribute malware or unlawful material.</li>
          <li>Copy the site’s branding or materials except as allowed by law.</li>
        </ul>

        <h2>Intellectual property</h2>
        <p>
          DigiSkye names, logos, Digiprint materials, and site content are
          proprietary. The DigiSkye software repository is separately licensed
          as proprietary software. No license is granted by viewing this site.
        </p>

        <h2>Disclaimer</h2>
        <p>
          The site is provided as-is. DigiSkye does not warrant that the site
          will be uninterrupted or error-free. Security documentation describes
          design intent and current MVP controls; it is not an independent
          certification.
        </p>

        <h2>Limitation of liability</h2>
        <p>
          To the fullest extent permitted by law, DigiSkye is not liable for
          indirect, incidental, or consequential damages arising from use of
          this informational website.
        </p>

        <h2>Privacy</h2>
        <p>
          See the <Link href="/privacy">privacy policy</Link> for how this site
          and the MVP treat information.
        </p>

        <h2>Changes</h2>
        <p>
          DigiSkye may update these terms as the company and product evolve.
          Continued use of the site after an update constitutes acceptance of
          the revised terms.
        </p>
      </div>
    </main>
  );
}
