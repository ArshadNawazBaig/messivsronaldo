import type { Metadata } from "next";
import { configured, isAdmin } from "@/lib/admin/auth";
import { AdminLogin } from "@/components/admin/login";
import { MediaLibrary } from "@/components/admin/media-library";
import { AdminPageHeader } from "@/components/admin/page-header";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Media library", robots: { index: false, follow: false } };

export default async function MediaPage() {
  if (!await isAdmin()) return <AdminLogin configured={configured()} />;
  return <div className="page-container admin-page">
    <AdminPageHeader title="Media library" description="Upload images once and reuse them in your articles." />
    <MediaLibrary />
  </div>;
}
