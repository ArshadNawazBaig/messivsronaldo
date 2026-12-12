import { getArticleNavigation } from '@/lib/blog/server';
import { DataProvider } from '@/components/data-provider';
import { getPublishedData } from '@/lib/server-data';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { ThemeInitializer } from '@/components/theme-initializer';
import '@/app/globals.css';
import '@/app/editorial.css';
import '@/app/public-layout.css';
import '@/app/public-components.css';
import { SiteShell } from '@/components/site-shell';
import { indexable, jsonLd, publisherOrganization, siteName, siteUrl } from '@/lib/site';
import { AdminExportProvider } from '@/components/admin-stat-export';
import { PublicAnalytics } from '@/components/public-analytics';
import { PublicAdSense } from '@/components/public-adsense';
import { PublicNavigationProvider } from '@/components/public-link';
import { publisherConfiguration } from '@/lib/publisher-config';
import { socialImageAlt, socialImagePath } from '@/lib/social-image';

const inter = localFont({
  src: '../../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  variable: '--font-inter',
  display: 'swap',
  weight: '100 900',
});
const display = localFont({
  src: '../../../node_modules/@fontsource-variable/roboto-condensed/files/roboto-condensed-latin-wght-normal.woff2',
  variable: '--font-display',
  display: 'swap',
  weight: '100 900',
});

const publisher = publisherConfiguration(process.env);
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Messi vs Ronaldo: Goals, Stats & Perspective',
  description:
    'Explore Messi vs Ronaldo with sourced statistics updated in 2026, interactive comparisons and clear definitions. Career goals, assists, World Cup, club records and trophies.',
  robots: {
    index: indexable,
    follow: true,
    googleBot: {
      index: indexable,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
  ...(publisher.adsensePublisherId && { other: { 'google-adsense-account': `ca-${publisher.adsensePublisherId}` } }),
  applicationName: siteName,
  openGraph: {
    images: [{ url: socialImagePath, width: 1200, height: 630, type: 'image/png', alt: socialImageAlt }],
  },
  twitter: {
    card: 'summary_large_image',
    images: [{ url: socialImagePath, alt: socialImageAlt }],
  },
};

export const revalidate = 86400;

export default async function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Start independent reads together when a page needs regeneration.
  const [data, articles] = await Promise.all([getPublishedData(), getArticleNavigation()]);
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
    >
      <head>
        <ThemeInitializer />
        {publisher.adsenseScriptEnabled && publisher.adsensePublisherId && <PublicAdSense publisherId={publisher.adsensePublisherId} adsEnabled={publisher.adsenseAdsEnabled} />}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              '@id': `${siteUrl}/#website`,
              name: siteName,
              alternateName: 'Messi vs Ronaldo 17',
              publisher: publisherOrganization,
              url: siteUrl,
              description: 'An independent, source-transparent Messi and Ronaldo comparison publication.',
              inLanguage: "en",
            }),
          }}
        />
      </head>
      <body className={`${inter.variable} ${display.variable}`}>
        <DataProvider value={data}>
          <AdminExportProvider>
            <PublicNavigationProvider adsEnabled={publisher.adsenseAdsEnabled}>
              <SiteShell articleLinks={articles.map(article => ({ href: `/insights/${article.slug}`, label: article.title }))}>{children}</SiteShell>
            </PublicNavigationProvider>
          </AdminExportProvider>
        </DataProvider>
        {publisher.analyticsEnabled && <PublicAnalytics />}
      </body>
    </html>
  );
}
