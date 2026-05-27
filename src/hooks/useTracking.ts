import { useEffect, useRef, useCallback } from "react";
import { trpc } from "@/providers/trpc";

function generateSessionId(): string {
  const existing = localStorage.getItem("phish_session_id");
  if (existing) return existing;
  const id = "sess_" + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
  localStorage.setItem("phish_session_id", id);
  return id;
}

function getUtmParams(): Record<string, string> {
  const params: Record<string, string> = {};
  const url = new URL(window.location.href);
  ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach((key) => {
    const val = url.searchParams.get(key);
    if (val) params[key] = val;
  });
  return params;
}

function parseUserAgent(): {
  os: string;
  browser: string;
  browserVersion: string;
  deviceType: "desktop" | "mobile" | "tablet";
} {
  const ua = navigator.userAgent;
  let os = "Unknown";
  let browser = "Unknown";
  let browserVersion = "";
  let deviceType: "desktop" | "mobile" | "tablet" = "desktop";

  // OS
  if (ua.includes("Windows NT 10")) os = "Windows 11";
  else if (ua.includes("Windows")) os = "Windows 10";
  else if (ua.includes("Mac OS X")) os = "macOS";
  else if (ua.includes("Linux")) os = "Linux";
  else if (ua.includes("Android")) os = "Android";
  else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";

  // Browser
  if (ua.includes("Chrome/")) { browser = "Chrome"; browserVersion = ua.match(/Chrome\/(\d+)/)?.[1] || ""; }
  else if (ua.includes("Firefox/")) { browser = "Firefox"; browserVersion = ua.match(/Firefox\/(\d+)/)?.[1] || ""; }
  else if (ua.includes("Safari/") && !ua.includes("Chrome")) { browser = "Safari"; browserVersion = ua.match(/Version\/(\d+)/)?.[1] || ""; }
  else if (ua.includes("Edg/")) { browser = "Edge"; browserVersion = ua.match(/Edg\/(\d+)/)?.[1] || ""; }
  else if (ua.includes("Opera") || ua.includes("OPR/")) { browser = "Opera"; browserVersion = ua.match(/(?:Opera|OPR)\/(\d+)/)?.[1] || ""; }

  // Device
  if (/Mobi|Android|iPhone/i.test(ua)) deviceType = "mobile";
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) deviceType = "tablet";

  return { os, browser, browserVersion, deviceType };
}

export function useTracking(campaignId?: number) {
  const sessionId = useRef(generateSessionId());
  const startTime = useRef(Date.now());
  const clickCount = useRef(0);
  const maxScrollDepth = useRef(0);
  const focusCount = useRef(0);
  const blurCount = useRef(0);
  const abandonCount = useRef(0);
  const submitAttempts = useRef(0);
  const eventsBatch = useRef<Array<{
    eventType: string;
    eventData?: Record<string, unknown>;
  }>>([]);
  const clicksBatch = useRef<Array<{ x: number; y: number; element?: string }>>([]);
  const sessionCreated = useRef(false);

  const createSession = trpc.tracking.createSession.useMutation();
  const trackEvent = trpc.tracking.trackEvent.useMutation();
  const trackClick = trpc.tracking.trackClick.useMutation();
  const updateSession = trpc.tracking.updateSession.useMutation();

  const flushEvents = useCallback(() => {
    const events = eventsBatch.current.splice(0, eventsBatch.current.length);
    const clicks = clicksBatch.current.splice(0, clicksBatch.current.length);
    const sid = sessionId.current;

    events.forEach((evt) => {
      trackEvent.mutate({
        sessionId: sid,
        campaignId,
        eventType: evt.eventType as any,
        eventData: evt.eventData,
      });
    });

    clicks.forEach((c) => {
      trackClick.mutate({
        sessionId: sid,
        campaignId,
        x: c.x,
        y: c.y,
        element: c.element,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      });
    });
  }, [campaignId, trackEvent, trackClick]);

  // Create session on mount
  useEffect(() => {
    if (sessionCreated.current) return;
    sessionCreated.current = true;

    const { os, browser, browserVersion, deviceType } = parseUserAgent();
    const utms = getUtmParams();

    createSession.mutate({
      sessionId: sessionId.current,
      campaignId,
      ipAddress: "", // Server will capture
      userAgent: navigator.userAgent,
      os,
      browser,
      browserVersion,
      deviceType,
      screenResolution: `${window.screen.width}x${window.screen.height}`,
      language: navigator.language,
      referer: document.referrer || undefined,
      utmSource: utms.utm_source,
      utmMedium: utms.utm_medium,
      utmCampaign: utms.utm_campaign,
    });

    // Track page load
    eventsBatch.current.push({ eventType: "page_load" });
  }, [campaignId, createSession]);

  // Track clicks
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      clickCount.current++;
      const target = e.target as HTMLElement;
      const element = target.tagName.toLowerCase() + (target.id ? `#${target.id}` : target.className ? `.${target.className.split(" ")[0]}` : "");
      clicksBatch.current.push({ x: e.clientX, y: e.clientY, element });

      eventsBatch.current.push({
        eventType: "click",
        eventData: { x: e.clientX, y: e.clientY, element },
      });
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  // Track scroll
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const depth = docHeight > 0 ? Math.round((scrollTop / docHeight) * 100) : 0;
      if (depth > maxScrollDepth.current) {
        maxScrollDepth.current = depth;
      }
      // Batch scroll events (every 10%)
      if (depth % 10 === 0) {
        eventsBatch.current.push({
          eventType: "scroll",
          eventData: { depth },
        });
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Track form focus/blur
  useEffect(() => {
    const handleFocus = (e: FocusEvent) => {
      focusCount.current++;
      const target = e.target as HTMLElement;
      eventsBatch.current.push({
        eventType: "form_focus",
        eventData: { fieldName: (target as HTMLInputElement).name || target.tagName },
      });
    };
    const handleBlur = (e: FocusEvent) => {
      blurCount.current++;
      const target = e.target as HTMLElement;
      eventsBatch.current.push({
        eventType: "field_blur",
        eventData: { fieldName: (target as HTMLInputElement).name || target.tagName },
      });
    };
    document.addEventListener("focusin", handleFocus);
    document.addEventListener("focusout", handleBlur);
    return () => {
      document.removeEventListener("focusin", handleFocus);
      document.removeEventListener("focusout", handleBlur);
    };
  }, []);

  // Track field entries
  useEffect(() => {
    const handleInput = (e: Event) => {
      const target = e.target as HTMLInputElement;
      if (target.tagName === "INPUT" || target.tagName === "SELECT" || target.tagName === "TEXTAREA") {
        eventsBatch.current.push({
          eventType: "field_entry",
          eventData: { fieldName: target.name || target.id, fieldType: target.type },
        });
      }
    };
    document.addEventListener("input", handleInput);
    return () => document.removeEventListener("input", handleInput);
  }, []);

  // Track visibility changes (abandon)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        abandonCount.current++;
        eventsBatch.current.push({
          eventType: "abandon",
          eventData: { reason: "visibility_change" },
        });
        flushEvents();
      } else {
        eventsBatch.current.push({
          eventType: "visibility_change",
          eventData: { visible: true },
        });
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [flushEvents]);

  // Flush events periodically
  useEffect(() => {
    const interval = setInterval(() => {
      if (eventsBatch.current.length > 0 || clicksBatch.current.length > 0) {
        flushEvents();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [flushEvents]);

  // Track page unload
  useEffect(() => {
    const handleUnload = () => {
      const totalTime = Math.round((Date.now() - startTime.current) / 1000);
      updateSession.mutate({
        sessionId: sessionId.current,
        totalTime,
        clickCount: clickCount.current,
        scrollDepth: maxScrollDepth.current,
      });
      flushEvents();
    };
    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, [updateSession, flushEvents]);

  const getMetrics = useCallback(() => ({
    sessionId: sessionId.current,
    timeOnPage: Math.round((Date.now() - startTime.current) / 1000),
    clickCount: clickCount.current,
    scrollDepth: maxScrollDepth.current,
    focusCount: focusCount.current,
    blurCount: blurCount.current,
    abandonCount: abandonCount.current,
    submitAttempts: submitAttempts.current,
  }), []);

  const incrementSubmitAttempt = useCallback(() => {
    submitAttempts.current++;
    eventsBatch.current.push({ eventType: "submit" });
    flushEvents();
  }, [flushEvents]);

  const markFormSubmitted = useCallback(() => {
    const totalTime = Math.round((Date.now() - startTime.current) / 1000);
    updateSession.mutate({
      sessionId: sessionId.current,
      totalTime,
      clickCount: clickCount.current,
      scrollDepth: maxScrollDepth.current,
      formSubmitted: true,
    });
    flushEvents();
  }, [updateSession, flushEvents]);

  return {
    sessionId: sessionId.current,
    getMetrics,
    incrementSubmitAttempt,
    markFormSubmitted,
  };
}
