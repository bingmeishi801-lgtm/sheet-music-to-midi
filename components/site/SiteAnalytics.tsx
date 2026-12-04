"use client";

import { useEffect } from "react";
import siteConfig from "../../lib/site-config.json";
import { finishJobsOnLeave, reportEvent, type MeasurementWindow } from "../../lib/site-events";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src: string; domain: string };
};

let initialized = false;
function pageView(entrance: boolean) {
  reportEvent("page_view", { entrance });
  if (location.pathname.replace(/\/$/, "") === "/pricing") reportEvent("offer_view");
}

export function SiteAnalytics() {
  useEffect(() => {
    if (!initialized) {
      initialized = true;
      if (process.env.NEXT_PUBLIC_BUILD_ENV === "production") {
        const { ga4, clarity, gtm, cloudflare, plausible }: AnalyticsTags = siteConfig.analyticsTags ?? {};
        const w: MeasurementWindow = window;
        function load(src: string, attributes: Record<string, string> = {}) {
          const script = document.createElement("script");
          script.src = src;
          script.async = true;
          for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
          document.head.appendChild(script);
        }
        if (ga4) {
          w.dataLayer = w.dataLayer || [];
          w.gtag = function () { w.dataLayer!.push(arguments); };
          w.gtag("js", new Date());
          w.gtag("config", ga4);
          load(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
        }
        if (clarity) {
          w.clarity = w.clarity || function () { (w.clarity!.q = w.clarity!.q || []).push(arguments); };
          load(`https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`);
        }
        if (gtm) {
          w.dataLayer = w.dataLayer || [];
          w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
          load(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
        }
        if (cloudflare) {
          load("https://static.cloudflareinsights.com/beacon.min.js", { "data-cf-beacon": JSON.stringify({ token: cloudflare }) });
        }
        if (plausible?.src && plausible.domain) {
          w.plausible = w.plausible || function () { (w.plausible!.q = w.plausible!.q || []).push(arguments); };
          load(plausible.src, { "data-domain": plausible.domain });
        }
      }
      const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      pageView(navigation?.type !== "reload" && (!document.referrer || new URL(document.referrer).host !== location.host));
    }
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) pageView(false); };
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("pagehide", finishJobsOnLeave);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("pagehide", finishJobsOnLeave);
    };
  }, []);
  return null;
}
