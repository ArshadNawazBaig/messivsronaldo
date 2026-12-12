import type { Metadata } from "next";
import { fontVariables } from "@/app/fonts";
import { DataProvider } from "@/components/data-provider";
import { AdminExportProvider } from "@/components/admin-stat-export";
import { ThemeInitializer } from "@/components/theme-initializer";
import { AdminShell } from "@/components/admin/admin-shell";
import { adminEmail, isAdmin } from "@/lib/admin/auth";
import { getPublishedData } from "@/lib/server-data";
import "@/app/globals.css";
import "./workspace-base.css";
import "@/app/editorial.css";
import "./admin.css";
export const metadata: Metadata = { title: { default: "Administration | The Rivalry", template: "%s | The Rivalry Admin" }, robots: { index: false, follow: false, googleBot: { index: false, follow: false } } };
export const dynamic = "force-dynamic";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await isAdmin();
  return <html lang="en" dir="ltr" data-theme="dark" suppressHydrationWarning><head><ThemeInitializer/></head><body className={`admin-document ${fontVariables}`}>{admin ? <DataProvider value={await getPublishedData()}><AdminExportProvider admin><AdminShell email={adminEmail()}>{children}</AdminShell></AdminExportProvider></DataProvider> : <main>{children}</main>}</body></html>;
}
