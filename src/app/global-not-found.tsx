import { StatusScreen } from "@/components/status-screen";
import { ThemeInitializer } from "@/components/theme-initializer";

export const metadata = { title: "Page Not Found", robots: { index: false, follow: true } };

export default function GlobalNotFound() {
  return <html lang="en" data-theme="light" suppressHydrationWarning>
    <head><ThemeInitializer /></head>
    <body className="rivalry-status-standalone"><main><StatusScreen notFound showThemeToggle /></main></body>
  </html>;
}
