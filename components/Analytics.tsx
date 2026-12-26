"use client";
import { useEffect } from "react";
import siteConfig from "../lib/site-config.json";

type Tags = {
  ga4?: string; clarity?: string; gtm?: string; cloudflare?: string;
  plausible?: { src: string; domain: string };
};
type Queue = ((...args: unknown[]) => void) & { q?: IArguments[] };

export default function Analytics() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const { ga4, clarity, gtm, cloudflare, plausible } = (siteConfig as { analyticsTags?: Tags }).analyticsTags ?? {};
    const w = window as Window & { dataLayer?: unknown[]; gtag?: Queue; clarity?: Queue };
    function load(src: string, attrs: Record<string, string> = {}, bootstrap?: () => void) {
      if (Array.from(document.scripts).some(s => s.src === src)) return;
      bootstrap?.();
      const script = document.createElement("script");
      script.async = true;
      script.src = src;
      for (const [key, value] of Object.entries(attrs)) script.setAttribute(key, value);
      document.head.appendChild(script);
    }
    if (ga4) load(`https://www.googletagmanager.com/gtag/js?id=${ga4}`, {}, () => {
      w.dataLayer ||= [];
      w.gtag = function () { w.dataLayer!.push(arguments); };
      w.gtag("js", new Date());
      w.gtag("config", ga4);
    });
    if (clarity && !/^\/(cloud-workspace|skill-library|shipping-discrepancy-checklist|sop-handoff)\/?$/.test(location.pathname)) load(`https://www.clarity.ms/tag/${clarity}`, {}, () => {
      w.clarity ||= function () { (w.clarity!.q ||= []).push(arguments); };
    });
    if (gtm) load(`https://www.googletagmanager.com/gtm.js?id=${gtm}`, {}, () => {
      w.dataLayer ||= [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    });
    if (cloudflare) load("https://static.cloudflareinsights.com/beacon.min.js", {
      "data-cf-beacon": JSON.stringify({ token: cloudflare }),
    });
    if (plausible?.domain && plausible.src) {
      try {
        const url = new URL(plausible.src);
        if (url.protocol === "https:") load(url.href, { "data-domain": plausible.domain });
      } catch { /* Ignore malformed configuration. */ }
    }
  }, []);
  return null;
}
