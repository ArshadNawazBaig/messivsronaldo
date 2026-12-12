import { fontVariables } from "@/app/fonts";
import { StatusScreen } from "@/components/status-screen";
import { ThemeInitializer } from "@/components/theme-initializer";

export const metadata = { title: "Page Not Found", robots: { index: false, follow: true } };

export default function GlobalNotFound() {
  return <html lang="en" data-theme="dark" suppressHydrationWarning>
    <head><ThemeInitializer /></head>
    <body className={`rivalry-status-standalone ${fontVariables}`}><main><StatusScreen notFound showThemeToggle /></main></body>
  </html>;
}
