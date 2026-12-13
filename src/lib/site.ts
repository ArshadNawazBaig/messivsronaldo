import type { Metadata } from "next";
import { siteConfiguration } from "./site-config";
import { socialImageAlt, socialImagePath } from "./social-image";
import { socialProfiles } from "./social-profiles";

export const siteName = "The Rivalry";
export const missingPageMetadata: Metadata = { title: "Page Not Found", robots: { index: false, follow: true } };
export const { siteUrl, indexable } = siteConfiguration(process.env);
export const publisherOrganization = {
  "@type": "Organization", "@id": `${siteUrl}/#publisher`, name: siteName,
  url: siteUrl, contactPoint: { "@type": "ContactPoint", contactType: "Customer support", url: `${siteUrl}/contact` }, publishingPrinciples: `${siteUrl}/about#editorial-responsibility`, correctionsPolicy: `${siteUrl}/methodology`, logo: `${siteUrl}/icon.svg`, sameAs: socialProfiles.map(profile => profile.url),
} as const;
export async function pageMetadata(title: string, description: string, path: string): Promise<Metadata> {
  return {
    title, description, alternates: { canonical: new URL(path, siteUrl).href },
    openGraph: { title, description, url: path, type: "website", siteName, locale: "en_US", images: [{ url: socialImagePath, width: 1200, height: 630, type: "image/png", alt: socialImageAlt }] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: socialImagePath, alt: socialImageAlt }] },
  };
}
export function jsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
