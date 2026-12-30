import type { Metadata } from "next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { defaultLocale, locales, rtlLocales } from "@/i18n/config";
import { I18nProvider } from "@/i18n/I18nProvider";
import * as constants from "../constants";
import OrganizationSchema from "@/components/SEO/OrganizationSchema";
import WebsiteSchema from "@/components/SEO/WebsiteSchema";
import WebPageSchema from "@/components/SEO/WebPageSchema";
import BreadcrumbSchema from "@/components/SEO/BreadcrumbSchema";
import { appLayoutContentLayerClass } from "@/components/UI/classTokens";
import "./globals.css";
import ClientRoot from "./ClientRoot";

const baseUrl = constants.seo.SITE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "Create Party | Movmash",
    template: "%s | Movmash",
  },
  description: constants.seo.BRAND_DESCRIPTION,
  keywords: (constants.seo.extendedKeywords || constants.seo.baseKeywords || []).join(", "),
  authors: [{ name: "Movmash" }],
  creator: "Movmash",
  publisher: "Movmash",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: baseUrl,
    siteName: "Movmash",
    title: "Movmash - Watch Together, Anywhere",
    description: constants.seo.BRAND_DESCRIPTION,
    images: [
      {
        url: constants.assets.linkPreviewArt.home,
        width: 1200,
        height: 630,
        alt: "Movmash - Watch Together, Anywhere",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Movmash - Watch Together, Anywhere",
    description: constants.seo.BRAND_DESCRIPTION,
    creator: "@movmash",
    images: [constants.assets.linkPreviewArt.home],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: baseUrl,
  },
  // No entry for android-chrome-512x512.png here. It is a 276 KB image and it was listed with
  // no `sizes`, which makes it a candidate for the tab icon: browsers fetched it on page views
  // to draw it at 16px. favicon.ico and the two PNGs above cover every size a tab needs, and
  // the 512px file is still served where its size is the point — the schema.org logo in
  // components/SEO/OrganizationSchema.tsx.
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

/**
 * Sets <html lang> and dir from the visitor's own language, as the first thing the body runs.
 *
 * This used to be `await cookies()` in this layout, with `export const dynamic = 'force-dynamic'`
 * above it. Those three lines were the only reason any page here was server-rendered: with them
 * gone, 19 of the app's 20 routes prerender and are served from the CDN instead of running a
 * function on every view (only /room/[roomId] still renders per request, which is right — room
 * ids are not knowable at build time).
 *
 * It runs synchronously at the top of <body>, so the document is already in the right language
 * and direction before anything paints — an Arabic visitor never sees a left-to-right frame.
 * The translated *text* still arrives a moment later, when I18nProvider reads the same cookie on
 * mount; it is the direction flip that is visible, and that is what this prevents.
 *
 * When there is no cookie yet it picks the first supported language the browser asks for and
 * writes the cookie, which is what the old Accept-Language branch did on the server. Nothing
 * reloads the page to apply it (the unused LocalePersistence component did), because
 * I18nProvider reads that cookie on the same load.
 */
const setDocumentLanguage = `(function(){try{
var supported=${JSON.stringify([...locales])},rtl=${JSON.stringify([...rtlLocales])};
var m=document.cookie.match(/(?:^|;\\s*)NEXT_LOCALE=([^;]*)/);
var locale=m&&m[1]?decodeURIComponent(m[1]).trim():"";
if(supported.indexOf(locale)<0){
  locale="";
  var langs=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||""];
  for(var i=0;i<langs.length;i++){
    var code=String(langs[i]).toLowerCase().split("-")[0];
    if(supported.indexOf(code)>=0){locale=code;break;}
  }
  if(locale){document.cookie="NEXT_LOCALE="+locale+";path=/;max-age=31536000;SameSite=Lax";}
}
if(!locale){locale=${JSON.stringify(defaultLocale)};}
var el=document.documentElement;
el.lang=locale;
el.dir=rtl.indexOf(locale)>=0?"rtl":"ltr";
}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID || 'G-KJN3WCKBHG';
  
  return (
    <html
      lang={defaultLocale}
      dir="ltr"
      data-scroll-behavior="smooth"
      // setDocumentLanguage rewrites lang/dir before React hydrates.
      suppressHydrationWarning
    >
      <body
        className="relative bg-primaryDark font-parkinsans antialiased text-smoothWhite"
        suppressHydrationWarning
      >
        <script dangerouslySetInnerHTML={{ __html: setDocumentLanguage }} />
        <div className={appLayoutContentLayerClass}>
          <OrganizationSchema />
          <WebsiteSchema />
          <WebPageSchema
            title="Create Party | Movmash"
            description={constants.seo.BRAND_DESCRIPTION}
            url={baseUrl}
          />
          <BreadcrumbSchema
            items={[
              { name: "Home", url: baseUrl },
            ]}
          />
          <I18nProvider>
            <ClientRoot>{children}</ClientRoot>
          </I18nProvider>
        </div>
        {gaId && <GoogleAnalytics gaId={gaId} />}
      </body>
    </html>
  );
}
