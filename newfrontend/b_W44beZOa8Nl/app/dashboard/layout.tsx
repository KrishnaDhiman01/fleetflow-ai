import type { Metadata } from 'next';
import Script from 'next/script'; // CRITICAL: Import this
import './globals.css';
import { Toaster } from 'sonner';

export const metadata: Metadata = {
  title: 'InstaRoute - Fleet OS',
  description: 'AI-driven realtime fleet management',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-zinc-950 text-zinc-50 antialiased overflow-hidden">
        {children}
        <Toaster position="bottom-right" theme="dark" />

        {/* --- BOTPRESS CHATBOT INJECTION --- */}
        {/* Script 1: The Injector */}
        <Script
          src="https://cdn.botpress.cloud/webchat/v3.6/inject.js"
          strategy="lazyOnload" // Ensure this loads after the page is ready
        />
        
        {/* Script 2: Your Specific Bot Config */}
        <Script
          src="https://files.bpcontent.cloud/2026/04/11/10/20260411104154-XTUP1MDC.js"
          strategy="lazyOnload" // Wait for the injector to be ready
        />
      </body>
    </html>
  );
}