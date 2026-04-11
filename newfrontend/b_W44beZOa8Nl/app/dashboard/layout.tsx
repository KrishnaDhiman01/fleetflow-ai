// app/layout.tsx ke sabse upar ye import hona chahiye
import Script from 'next/script';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        {/* Tera poora app yahan render hota hai */}
        {children}

        {/* --- BOTPRESS CHATBOT INJECTION --- */}
        {/* strategy="afterInteractive" ensure karta hai ki page load slow na ho */}
        <Script 
          src="https://cdn.botpress.cloud/webchat/v3.6/inject.js" 
          strategy="afterInteractive" 
        />
        <Script 
          src="https://files.bpcontent.cloud/2026/04/11/10/20260411104154-XTUP1MDC.js" 
          strategy="afterInteractive" 
          defer 
        />
      </body>
    </html>
  );
}