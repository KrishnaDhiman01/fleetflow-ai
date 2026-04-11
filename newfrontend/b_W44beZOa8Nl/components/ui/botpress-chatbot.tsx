"use client";

import { useEffect } from 'react';

export default function BotpressChatbot() {
  useEffect(() => {
    // Safety check: Ensure we are in the browser environment
    if (typeof window === "undefined" || typeof document === "undefined") return;

    // Step 1: Injector script lagao
    const injectScript = document.createElement('script');
    injectScript.src = "https://cdn.botpress.cloud/webchat/v3.6/inject.js";
    injectScript.async = true;

    // Step 2: Injector load hone ke baad tera Botpress ID wala script lagao
    injectScript.onload = () => {
      // Check if config script already exists to prevent duplicates on hot-reload
      if (!document.querySelector('script[src*="XTUP1MDC.js"]')) {
        const configScript = document.createElement('script');
        configScript.src = "https://files.bpcontent.cloud/2026/04/11/10/20260411104154-XTUP1MDC.js";
        configScript.defer = true;
        document.body.appendChild(configScript);
      }
    };

    // Check if injector already exists to prevent duplicates
    if (!document.querySelector('script[src*="inject.js"]')) {
      document.body.appendChild(injectScript);
    }

    // Cleanup function
    return () => {
      if (typeof document !== "undefined") {
        const injectedNode = document.querySelector('script[src*="inject.js"]');
        if (injectedNode && document.body.contains(injectedNode)) {
          document.body.removeChild(injectedNode);
        }
      }
    };
  }, []);

  return null; 
}