import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/auth-context";
import { ProProvider } from "@/context/pro-context";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { AdProvider } from "@/components/ads/AdProvider";
import { AdSlot } from "@/components/ads/AdSlot";

import { Toaster } from "sonner";
import Script from "next/script";
import { FloatingSupport } from "@/components/support/floating-support";
import { QuotaProvider } from "@/lib/quota/quota-hooks";
import { QuotaModal } from "@/components/quota/QuotaModal";
import { Analytics } from "@vercel/analytics/next";
import { ExperienceProvider } from "@/context/ExperienceContext";
import { DEFAULT_ADSENSE_PUB_ID } from "@/lib/ads/constants";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "UTool — Do it in one click",
  description:
    "Just type what you want to do. Merge a PDF, shrink a photo, tidy JSON, count words, and use 130+ live tools in one simple workspace.",
  manifest: "/manifest.json",
  metadataBase: new URL("https://utool.in"),
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
    other: {
      "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || "",
      "google-adsense-account": DEFAULT_ADSENSE_PUB_ID,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;

  return (
    <html lang="en" className={`${bricolage.variable} ${dmSans.variable} h-full`} suppressHydrationWarning>
      <head>
        <script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${DEFAULT_ADSENSE_PUB_ID}`}
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-full flex flex-col font-sans antialiased bg-background text-foreground" suppressHydrationWarning>
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script
              id="google-analytics"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${gaId}', {
                    page_path: window.location.pathname,
                  });
                `
              }}
            />
          </>
        )}
        {clarityId && (
          <Script
            id="microsoft-clarity"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                (function(c,l,a,r,i,t,y){
                    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
                })(window,document,"clarity","script","${clarityId}");
              `
            }}
          />
        )}
        <ThemeProvider>
          <ExperienceProvider>
            <AuthProvider>
              <QuotaProvider>
                <ProProvider>
                  <AdProvider>
                    {children}
                  </AdProvider>
                  <FloatingSupport />
                  <QuotaModal />
                  <Toaster
                    position="top-center"
                    richColors
                    closeButton
                    expand
                    toastOptions={{
                      className: "!bg-card !text-card-foreground !border-border",
                    }}
                  />
                  <Analytics />
                </ProProvider>
              </QuotaProvider>
            </AuthProvider>
          </ExperienceProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
