import Link from "next/link";
import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-white/5 py-12">
      <div className="container-site grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-6 text-[#b7abc9]">
            Permission-based communications identity. DigiSkye is a founder-led
            company building a working Digiprint MVP. Cellular service, satellite
            internet, and production voice or video are not live products today.
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c4b5fd]">
            Company
          </p>
          <ul className="mt-4 space-y-2 text-sm text-[#d7ccea]">
            <li>
              <Link href="/security" className="hover:text-white">
                Security
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-white">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-white">
                Terms
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c4b5fd]">
            Product
          </p>
          <ul className="mt-4 space-y-2 text-sm text-[#d7ccea]">
            <li>
              <Link href="/#product" className="hover:text-white">
                Digiprint MVP
              </Link>
            </li>
            <li>
              <Link href="/#preview" className="hover:text-white">
                Permission preview
              </Link>
            </li>
            <li>
              <Link href="/#roadmap" className="hover:text-white">
                Roadmap
              </Link>
            </li>
            <li>
              <Link href="/#early-access" className="hover:text-white">
                Early access
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="container-site mt-10 flex flex-col gap-2 border-t border-white/5 pt-6 text-xs text-[#8f82a6] sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} DigiSkye. All rights reserved.</p>
        <p>Connect without limits.</p>
      </div>
    </footer>
  );
}
