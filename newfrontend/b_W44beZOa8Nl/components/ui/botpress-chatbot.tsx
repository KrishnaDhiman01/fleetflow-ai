"use client";

import { useEffect } from "react";

export default function Chatbot() {
  useEffect(() => {
    // 1. SSR Vercel Error Fix: Ensure this only runs in the browser
    if (typeof window === "undefined" || typeof document === "undefined") return;

    // 2. Prevent Duplicate Scripts (React Strict Mode fix)
    if (document.getElementById("botpress-inject")) return;

    // 3. Load Injector Script First
    const injectScript = document.createElement("script");
    injectScript.id = "botpress-inject";
    injectScript.src = "https://cdn.botpress.cloud/webchat/v3.6/inject.js";
    injectScript.async = true;

    // 4. Load Config Script ONLY after Injector is ready
    injectScript.onload = () => {
      const configScript = document.createElement("script");
      configScript.id = "botpress-config";
      configScript.src = "https://files.bpcontent.cloud/2026/04/11/10/20260411104154-XTUP1MDC.js";
      configScript.defer = true;
      document.body.appendChild(configScript);
    };

    document.body.appendChild(injectScript);
  }, []);

  return null;
}