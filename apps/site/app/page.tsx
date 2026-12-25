import Link from "next/link";
import { EarlyAccessForm } from "@/components/early-access-form";
import { LogoMark } from "@/components/logo";
import { PermissionPreview } from "@/components/permission-preview";

const pillars = [
  {
    title: "Cryptographic Digiprint",
    body: "Each identity is a Digiprint such as DGP-XXXX-XXXX-XXXX. The browser generates an Ed25519 key pair, the server stores only the public key, and registration requires a signed proof of possession.",
  },
  {
    title: "Permission-based connections",
    body: "People connect through QR invitations and an approval workflow. Messages, voice, video, and files start denied. You can pause, revoke, or block a connection at any time.",
  },
  {
    title: "Client-side encrypted vault",
    body: "Vault notes and contacts are encrypted in the browser with PBKDF2-SHA256 and AES-256-GCM. DigiSkye stores ciphertext, IV, and KDF parameters — never the passphrase or plaintext.",
  },
  {
    title: "Portable .dsky files",
    body: "Key backups, vault exports, and contact cards use a versioned encrypted .dsky container. Account activity is recorded in an audit log the identity owner can review.",
  },
];

const builtToday = [
  "Digiprint creation and public identity lookup",
  "Browser-generated Ed25519 keys with signed ownership proof",
  "Short-lived challenge-response sessions",
  "QR invitations and connection approval",
  "Per-connection Messages, Voice, Video, and Files permissions",
  "Pause, revoke, and block controls",
  "Encrypted vault and .dsky import/export",
  "Account audit logging",
];

const roadmap = [
  {
    title: "Native mobile apps",
    body: "Android and iOS clients for Digiprint identity, invitations, and permission controls.",
  },
  {
    title: "WebRTC and E2EE communications",
    body: "Private messaging plus voice and video that use established protocols. These channels are not production features today.",
  },
  {
    title: "Business identities",
    body: "Organization Digiprints and a permission protocol so businesses can control who reaches staff.",
  },
  {
    title: "Global connectivity",
    body: "Long-term exploration of 5G, Wi-Fi, and related access. DigiSkye does not operate a carrier, satellite, or PSTN network today.",
  },
];

export default function HomePage() {
  return (
    <main>
      <section className="container-site grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
        <div>
          <p className="section-kicker">Permission-based communications identity</p>
          <h1 className="font-display max-w-3xl text-[clamp(2.6rem,7vw,5.4rem)] leading-[0.92] tracking-[-0.06em]">
            Connect without limits.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-[#cfc3e4]">
            DigiSkye replaces the phone number with a cryptographic Digiprint.
            You decide who can reach you and how — so spam and unwanted contact
            start denied, not open.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/#preview" className="btn-primary">
              Try the permission preview
            </Link>
            <Link href="/security" className="btn-secondary">
              Read the security model
            </Link>
          </div>
          <p className="mt-6 max-w-xl text-sm leading-6 text-[#9d90b3]">
            Current stage: working identity and permission MVP. DigiSkye is not a
            telephone carrier, emergency calling service, or live satellite
            network.
          </p>
        </div>

        <div className="glass relative overflow-hidden rounded-[32px] p-6 sm:p-8">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="flex items-center justify-between">
            <LogoMark className="h-12 w-12" />
            <span className="rounded-full border border-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[#c4b5fd]">
              Example identity
            </span>
          </div>
          <p className="mt-8 text-xs uppercase tracking-[0.18em] text-[#9d90b3]">Digiprint</p>
          <p className="mt-2 font-mono text-[clamp(1.4rem,4vw,2rem)] tracking-[0.08em]">
            DGP-7K2M-9QPL-4XWH
          </p>
          <div className="mt-8 grid grid-cols-2 gap-3">
            {["Messages", "Voice", "Video", "Files"].map((label) => (
              <div
                key={label}
                className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3"
              >
                <p className="text-sm font-semibold">{label}</p>
                <p className="mt-1 text-xs uppercase tracking-wide text-[#c4b5fd]">Denied by default</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm leading-6 text-[#b7abc9]">
            A Digiprint can be shared. Reachability cannot. Approval and explicit
            permission are required before a capability becomes usable.
          </p>
        </div>
      </section>

      <section id="product" className="container-site py-16">
        <p className="section-kicker">Built today</p>
        <h2 className="font-display max-w-2xl text-4xl tracking-[-0.05em] sm:text-5xl">
          The MVP is an identity and permission system.
        </h2>
        <p className="mt-4 max-w-2xl text-base leading-7 text-[#b7abc9]">
          DigiSkye’s first release proves that a person can own a communications
          identity, approve connections, and keep every channel closed until they
          choose otherwise.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {pillars.map((pillar) => (
            <article key={pillar.title} className="glass rounded-[24px] p-6">
              <h3 className="font-display text-2xl tracking-[-0.04em]">{pillar.title}</h3>
              <p className="mt-3 text-sm leading-7 text-[#b7abc9]">{pillar.body}</p>
            </article>
          ))}
        </div>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {builtToday.map((item) => (
            <li
              key={item}
              className="flex items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.02] px-4 py-3 text-sm text-[#e6dcf6]"
            >
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-400" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section id="preview" className="container-site py-16">
        <p className="section-kicker">Product preview</p>
        <h2 className="font-display max-w-3xl text-4xl tracking-[-0.05em] sm:text-5xl">
          See deny-by-default permissions in action.
        </h2>
        <p className="mt-4 max-w-2xl text-base leading-7 text-[#b7abc9]">
          Toggle Messages, Voice, Video, or Files. Pause or revoke the sample
          connection. The preview follows the same rule as the MVP: a capability
          is usable only when it is allowed and the connection is approved.
        </p>
        <div className="mt-8">
          <PermissionPreview />
        </div>
      </section>

      <section className="container-site py-16">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="section-kicker">Architecture</p>
            <h2 className="font-display text-4xl tracking-[-0.05em] sm:text-5xl">
              Private keys stay on the device.
            </h2>
            <p className="mt-4 text-base leading-7 text-[#b7abc9]">
              DigiSkye’s trust boundary is deliberate. The browser performs key
              generation, signing, and vault encryption. The server stores public
              identity records, authorization state, and ciphertext.
            </p>
            <Link href="/security" className="btn-secondary mt-6">
              Open the security page
            </Link>
          </div>
          <div className="grid gap-4">
            {[
              ["01", "Generate", "The client creates an Ed25519 key pair and signs a registration proof."],
              ["02", "Challenge", "Login uses a one-time server challenge that expires in 60 seconds."],
              ["03", "Authorize", "Every protected action is checked on the server. Missing permission fails closed."],
              ["04", "Encrypt", "Vault content is sealed with AES-256-GCM before it leaves the browser."],
            ].map(([step, title, body]) => (
              <div key={step} className="glass flex gap-4 rounded-[22px] p-5">
                <span className="font-display text-xl text-[#c4b5fd]">{step}</span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-6 text-[#b7abc9]">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="roadmap" className="container-site py-16">
        <p className="section-kicker">Roadmap</p>
        <h2 className="font-display max-w-3xl text-4xl tracking-[-0.05em] sm:text-5xl">
          Built today, and what comes next.
        </h2>
        <div className="mt-10 grid items-start gap-6 lg:grid-cols-2">
          <article className="glass rounded-[28px] p-7">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-200">
              Built today · MVP
            </p>
            <h3 className="font-display mt-3 text-3xl tracking-[-0.04em]">
              Digiprint identity and control
            </h3>
            <p className="mt-3 text-sm leading-7 text-[#b7abc9]">
              The current product is a browser MVP for identity, invitations,
              connection approval, granular permissions, encrypted vault storage,
              .dsky files, and audit history.
            </p>
          </article>
          <article className="glass rounded-[28px] p-7">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c4b5fd]">
              In development · Roadmap
            </p>
            <div className="mt-4 space-y-5">
              {roadmap.map((item) => (
                <div key={item.title}>
                  <h3 className="font-semibold text-white">{item.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-[#b7abc9]">{item.body}</p>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>

      <section id="early-access" className="container-site grid gap-10 py-16 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="section-kicker">Early access</p>
          <h2 className="font-display text-4xl tracking-[-0.05em] sm:text-5xl">
            Talk with the founder.
          </h2>
          <p className="mt-4 text-base leading-7 text-[#b7abc9]">
            DigiSkye is founder-led and pre-seed. This page is the public company
            footprint for product reviewers, startup programs, and people who
            want to follow the Digiprint MVP.
          </p>
          <ul className="mt-6 space-y-3 text-sm leading-6 text-[#d7ccea]">
            <li>No customer logos, usage metrics, or funding claims are published here.</li>
            <li>No carrier, satellite, or cloud partnership is claimed.</li>
            <li>The form below confirms locally and does not transmit data.</li>
          </ul>
        </div>
        <EarlyAccessForm />
      </section>
    </main>
  );
}
