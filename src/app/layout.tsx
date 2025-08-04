import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PostHogProvider } from "@/components/PostHogProvider";
import { Suspense } from "react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Amoxt - Turn Workflow Ideas Into Automated Solutions | AI Automation Agency",
  description: "Instantly turn your workflow ideas into real, automated solutions with AI. Tell us what you want to automate, and we'll show you the cost, duration, and then build it for you.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Suspense
          fallback={
            <div className="fixed inset-0 flex flex-col items-center justify-center min-h-screen bg-white">
              <svg className="animate-spin h-16 w-16 text-emerald-500 drop-shadow-lg" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle className="opacity-20" cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="6" />
                <path d="M44 24c0-11.046-8.954-20-20-20" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="opacity-80" />
              </svg>
              <span className="mt-6 text-xl font-semibold text-emerald-700 tracking-wide drop-shadow-sm">Loading Amoxt...</span>
            </div>
          }
        >
          <PostHogProvider>
            {children}
          </PostHogProvider>
        </Suspense>
      </body>
    </html>
  );
}
