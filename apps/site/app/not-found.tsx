import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container-site py-24">
      <p className="section-kicker">404</p>
      <h1 className="font-display text-4xl tracking-[-0.05em]">Page not found</h1>
      <p className="mt-4 max-w-xl text-[#b7abc9]">
        That route is not part of the DigiSkye public site.
      </p>
      <Link href="/" className="btn-primary mt-8">
        Return home
      </Link>
    </main>
  );
}
