import { fontVariables } from "@/app/fonts";
import "@/app/controls.css";
import { StatusScreen } from "@/components/status-screen";
import { missingPageMetadata } from "@/lib/site";
import Link from "next/link";
import { AppImage } from "@/components/app-image";

export const metadata = missingPageMetadata;

export default function GlobalNotFound() {
  return <html lang="en">
    <body className={`rivalry-status-standalone ${fontVariables}`}>
      <header className="rivalry-status-header">
        <Link href="/" prefetch={false} aria-label="The Rivalry home">
          <AppImage src="/images/brand/the-rivalry-mark-lime.svg" width={38} height={38} alt="" />
          THE RIVALRY
        </Link>
      </header>
      <main><StatusScreen notFound /></main>
      <footer className="rivalry-status">
        <nav className="rivalry-status-links" aria-label="Footer navigation">
          <Link href="/terms" prefetch={false}>Terms of use</Link>
          <Link href="/privacy" prefetch={false}>Privacy</Link>
          <Link href="/contact" prefetch={false}>Contact &amp; corrections</Link>
        </nav>
      </footer>
    </body>
  </html>;
}
