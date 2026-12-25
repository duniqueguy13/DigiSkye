import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Security",
  description:
    "DigiSkye security model: Ed25519 Digiprint identity, deny-by-default permissions, client-side vault encryption, and the .dsky container format.",
};

const threats = [
  ["Key theft or accidental export", "Private keys stay in the browser except for an explicit user backup."],
  ["Key impersonation", "Registration requires a signed ownership proof."],
  ["Duplicate public keys", "The server rejects a public JWK that is already registered."],
  ["Challenge replay", "Challenges are independent, expire after 60 seconds, and are consumed once."],
  ["Oversized requests", "JSON bodies are limited to 16 KB."],
  ["Brute force and abuse", "The API applies a per-address rate limit."],
  ["Session theft", "Sessions use HTTP-only, SameSite cookies with a 15-minute expiry."],
  ["Cross-site and script attacks", "Responses include CSP and related security headers."],
  ["Private JWK leakage", "Only public JWK fields kty, crv, and x are stored."],
  ["Invalid authorization", "Permissions default to deny and are enforced on the server."],
];

export default function SecurityPage() {
  return (
    <main className="container-site py-16">
      <p className="section-kicker">Security</p>
      <h1 className="font-display max-w-3xl text-4xl tracking-[-0.05em] sm:text-6xl">
        Cryptographic identity, fail-closed authorization.
      </h1>
      <p className="mt-5 max-w-3xl text-base leading-8 text-[#b7abc9]">
        This page describes the DigiSkye MVP as implemented and documented. It is
        not an independent audit, certification, or claim of production
        end-to-end encrypted calling.
      </p>

      <section className="mt-12 grid gap-4 md:grid-cols-2">
        {[
          [
            "Digiprint identity",
            "A Digiprint is a public identifier in the form DGP-XXXX-XXXX-XXXX. The alphabet omits easily confused characters. The identifier is discoverable and is not a password.",
          ],
          [
            "Ed25519 proof of possession",
            "The browser generates the key pair. Registration signs digiskye:v1|register|<publicKey.x>|<displayName>. Login signs a one-time challenge. The server verifies signatures and never receives the private key during normal use.",
          ],
          [
            "Sessions",
            "A successful challenge creates a digiskye_session cookie that is HTTP-only and SameSite=Strict. Sessions expire after 15 minutes.",
          ],
          [
            "Deny-by-default permissions",
            "Messages, voice, video, and files each default to deny. A capability is usable only when it is allowed and the connection status is approved. Pause, revoke, and block are checked when an action occurs.",
          ],
        ].map(([title, body]) => (
          <article key={title} className="glass rounded-[24px] p-6">
            <h2 className="font-display text-2xl tracking-[-0.04em]">{title}</h2>
            <p className="mt-3 text-sm leading-7 text-[#b7abc9]">{body}</p>
          </article>
        ))}
      </section>

      <section className="mt-16">
        <h2 className="font-display text-3xl tracking-[-0.04em]">Zero-knowledge vault posture</h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[#b7abc9]">
          Vault encryption happens on the user’s device. The browser derives a
          256-bit AES key with PBKDF2-SHA256 and encrypts plaintext with
          AES-256-GCM. The server stores ciphertext, IV, KDF salt, and iteration
          count. Iteration counts must be at least 100,000; the current client
          uses 210,000. DigiSkye does not store vault passphrases or plaintext
          vault content. Vault items are returned only to their owner.
        </p>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-3xl tracking-[-0.04em]">.dsky container</h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[#b7abc9]">
          The .dsky format is an encrypted, versioned container. It begins with
          ASCII magic DSKY, a format version, a payload type, and KDF metadata.
          Payload types are key backup (1), vault export (2), and contact
          card (3). PBKDF2-SHA256 derives the AES key from the user passphrase
          and a random 16-byte salt. AES-256-GCM encrypts the payload and
          detects tampering. Wrong passphrases and altered files fail
          decryption. The format stores no plaintext private keys or vault data.
        </p>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-3xl tracking-[-0.04em]">Trust boundaries</h2>
        <ol className="mt-5 grid gap-3 md:grid-cols-2">
          {[
            "Browser and device: private-key operations and vault encryption happen here.",
            "Network: requests may contain malicious or replayed data.",
            "API server: authorization decisions and public identity records live here.",
            "Storage: encrypted user data should never expose plaintext.",
          ].map((item) => (
            <li key={item} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4 text-sm leading-6 text-[#d7ccea]">
              {item}
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-3xl tracking-[-0.04em]">Threats and controls</h2>
        <div className="mt-6 overflow-x-auto rounded-[24px] border border-white/8">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-white/[0.04] text-[#c4b5fd]">
              <tr>
                <th className="px-4 py-3 font-semibold">Threat</th>
                <th className="px-4 py-3 font-semibold">Control</th>
              </tr>
            </thead>
            <tbody>
              {threats.map(([threat, control]) => (
                <tr key={threat} className="border-t border-white/8">
                  <td className="px-4 py-3 align-top text-white">{threat}</td>
                  <td className="px-4 py-3 align-top text-[#b7abc9]">{control}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-16 glass rounded-[28px] p-7">
        <h2 className="font-display text-3xl tracking-[-0.04em]">Review assumptions</h2>
        <ul className="mt-4 space-y-2 text-sm leading-7 text-[#b7abc9]">
          <li>HTTPS is required in any deployment.</li>
          <li>Browser storage and device security sit outside the server trust boundary.</li>
          <li>The server must fail closed if permission state is missing or invalid.</li>
          <li>Revocation cannot erase information a peer already copied or saved.</li>
          <li>The MVP does not provide emergency calling, PSTN replacement, or production E2EE voice and video.</li>
        </ul>
        <Link href="/#preview" className="btn-secondary mt-6">
          Return to the permission preview
        </Link>
      </section>
    </main>
  );
}
