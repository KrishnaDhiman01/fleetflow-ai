"use client";

import Script from 'next/script';

export default function BotpressChatbot() {
  return (
    <>
      {/* Step 1: Botpress Injector (Loads first) */}
      <Script 
        src="https://cdn.botpress.cloud/webchat/v3.6/inject.js" 
        strategy="afterInteractive" 
      />
      
      {/* Step 2: Your Specific Bot Config (Loads safely in background) */}
      <Script 
        src="https://files.bpcontent.cloud/2026/04/11/10/20260411104154-XTUP1MDC.js" 
        strategy="lazyOnload" 
      />
    </>
  );
}