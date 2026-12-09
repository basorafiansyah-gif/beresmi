import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { getSessionUser } from "@/lib/auth";
import { AuthProvider } from "@/components/AuthProvider";
import { PwaProvider } from "@/components/PwaProvider";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["500", "600", "700", "800"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Beresmi: Dispatch Jasa Lokal Makassar, Maros & Gowa",
  description:
    "Temukan penyedia jasa tukang bangunan, servis AC, jahit, sedot WC, tukang ledeng, dan montir panggilan secara real-time di Makassar, Maros, dan Gowa.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Beresmi",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192x192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#047857",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialUser = await getSessionUser();

  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F8FAFC] text-[#0F172A]">
        {process.env.NODE_ENV === "development" && (
          <script
            dangerouslySetInnerHTML={{
              __html: `if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(function(regs){if(regs.length>0){Promise.all(regs.map(function(r){return r.unregister()})).then(function(){return window.caches?caches.keys().then(function(keys){return Promise.all(keys.map(function(k){return caches.delete(k)}))}):null}).then(function(){if(!sessionStorage.getItem('__beresmi_sw_cleared')){sessionStorage.setItem('__beresmi_sw_cleared','1');window.location.reload()}})}else{sessionStorage.removeItem('__beresmi_sw_cleared')}})}`,
            }}
          />
        )}
        <PwaProvider>
          <AuthProvider initialUser={initialUser}>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </PwaProvider>
      </body>
    </html>
  );
}
