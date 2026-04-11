"use client";

import { useEffect } from 'react';

export default function BotpressChatbot() {
  useEffect(() => {
    // Step 1: Injector script lagao
    const injectScript = document.createElement('script');
    injectScript.src = "https://cdn.botpress.cloud/webchat/v3.6/inject.js";
    injectScript.async = true;

    // Step 2: Injector load hone ke baad tera Botpress ID wala script lagao
    injectScript.onload = () => {
      const configScript = document.createElement('script');
      configScript.src = "https://files.bpcontent.cloud/2026/04/11/10/20260411104154-XTUP1MDC.js";
      configScript.defer = true;
      document.body.appendChild(configScript);
    };

    document.body.appendChild(injectScript);

    return () => {
      if (document.body.contains(injectScript)) {
        document.body.removeChild(injectScript);
      }
    };
  }, []);

  // Ye component UI par kuch nahi dikhayega, sirf background mein chatbot lagayega
  return null; 
}