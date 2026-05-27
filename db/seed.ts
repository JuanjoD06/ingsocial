// @ts-nocheck
import { getDb } from "../api/queries/connection";
import {
  campaigns,
  victims,
  trackingSessions,
  trackingEvents,
  heatmapClicks,
} from "./schema";
import { sql } from "drizzle-orm";

const NAMES = [
  "James Wilson", "Maria Garcia", "Robert Johnson", "Sarah Martinez",
  "Michael Brown", "Linda Davis", "William Rodriguez", "Patricia Miller",
  "David Anderson", "Elizabeth Taylor", "Richard Thomas", "Jennifer Jackson",
  "Joseph White", "Maria Harris", "Thomas Martin", "Susan Thompson",
  "Charles Garcia", "Margaret Robinson", "Daniel Clark", "Dorothy Rodriguez",
  "Matthew Lewis", "Lisa Lee", "Anthony Walker", "Nancy Hall",
  "Mark Allen", "Karen Young", "Donald Hernandez", "Betty King",
  "Steven Wright", "Helen Lopez", "Paul Adams", "Sandra Hill",
  "Andrew Nelson", "Michelle Carter", "Kenneth Mitchell", "Laura Perez",
  "Joshua Roberts", "Emily Turner", "Kevin Phillips", "Rachel Campbell",
  "Brian Parker", "Amy Evans", "George Edwards", "Rebecca Collins",
  "Edward Stewart", "Amanda Sanchez", "Ronald Morris", "Deborah Rogers",
  "Timothy Reed", "Stephanie Cook",
];

const EMAILS = [
  "james.wilson@techcorp.com", "maria.g@globalinc.org", "robert.j@finance.biz",
  "sarah.m@startup.io", "michael.brown@enterprise.com", "linda.d@mediacorp.net",
  "william.r@sysadmin.io", "patricia.miller@banking.com", "david.a@consulting.co",
  "elizabeth.t@healthcare.org", "richard.t@legalfirm.com", "jennifer.j@retailstore.com",
  "joseph.w@manufacturing.net", "maria.h@education.edu", "thomas.m@government.gov",
  "susan.t@realestate.com", "charles.g@energy.co", "margaret.r@insurance.biz",
  "daniel.c@transport.net", "dorothy.r@foodindustry.com", "matthew.l@techhub.io",
  "lisa.lee@fashion.com", "anthony.w@sports.org", "nancy.h@travelagency.com",
  "mark.allen@construction.co", "karen.young@pharma.biz", "donald.h@automotive.com",
  "betty.king@telecom.net", "steven.w@entertainment.co", "helen.lopez@nonprofit.org",
  "paul.adams@fintech.io", "sandra.hill@legal.com", "andrew.nelson@cloudsys.net",
  "michelle.carter@healthplus.org", "kevin.mitchell@devteam.io", "laura.perez@retail.com",
  "joshua.roberts@dataflow.co", "emily.turner@creative.io", "kevin.phillips@security.biz",
  "rachel.campbell@support.co", "brian.parker@infra.net", "amy.evans@design.io",
  "george.edwards@logistics.co", "rebecca.collins@hrpro.com", "edward.stewart@finance.io",
  "amanda.sanchez@marketing.co", "ronald.morris@ops.net", "deborah.rogers@admin.co",
  "timothy.reed@eng.io", "stephanie.cook@product.co",
];

const COMPANIES = [
  "TechCorp Solutions", "Global Industries", "Finance First Banking",
  "StartupXYZ", "Enterprise Holdings", "Media Corporation",
  "SysAdmin Pro", "Banking Partners", "Consulting Group",
  "Healthcare Systems", "Legal & Associates", "RetailMart",
  "Manufacturing Co", "Education Institute", "Government Agency",
  "Real Estate Pro", "Energy Dynamics", "Insurance Group",
  "Transport Logistics", "Food Industries", "TechHub Innovations",
  "Fashion Forward", "Sports Management", "Travel Adventures",
  "Construction Plus", "Pharma Solutions", "Automotive Group",
  "Telecom Networks", "Entertainment Studios", "Community Nonprofit",
  "Fintech Ventures", "Cloud Systems", "DataFlow Analytics",
  "Creative Agency", "Security First", "InfraTech Solutions",
  "Logistics Pro", "HR Professionals", "Marketing Plus",
  "Operations Hub", "Engineering Co", "Product Labs",
];

const CITIES = [
  "New York", "Los Angeles", "Chicago", "Houston", "Phoenix",
  "Philadelphia", "San Antonio", "San Diego", "Dallas", "San Jose",
  "Austin", "Jacksonville", "Fort Worth", "Columbus", "Charlotte",
  "Indianapolis", "San Francisco", "Seattle", "Denver", "Washington",
  "Boston", "Nashville", "Detroit", "Oklahoma City", "Portland",
];

const COUNTRIES = [
  "United States", "United Kingdom", "Canada", "Mexico", "Germany",
  "France", "Spain", "Brazil", "Colombia", "Argentina",
  "India", "Australia", "Japan", "South Korea", "Netherlands",
];

const BROWSERS = ["Chrome", "Firefox", "Safari", "Edge", "Opera"];
const OS_LIST = ["Windows 11", "Windows 10", "macOS", "Linux", "iOS", "Android"];
const DEVICE_TYPES: string[] = ["desktop", "mobile", "tablet"];
const SCREEN_RES = ["1920x1080", "1366x768", "2560x1440", "1440x900", "375x812", "414x896", "768x1024"];
const LANGUAGES = ["en-US", "es-ES", "en-GB", "fr-FR", "de-DE", "pt-BR"];

function rand<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min: number, max: number): number { return Math.floor(Math.random() * (max - min + 1)) + min; }

function randDate(daysBack: number): Date {
  const now = new Date();
  const past = new Date(now.getTime() - randInt(0, daysBack) * 24 * 60 * 60 * 1000);
  past.setHours(randInt(8, 22), randInt(0, 59), randInt(0, 59));
  return past;
}

function generateSessionId(): string {
  return "sess_" + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

async function seed() {
  const db = getDb();
  console.log("Seeding database...");

  // Clear existing data
  await db.delete(heatmapClicks);
  await db.delete(trackingEvents);
  await db.delete(victims);
  await db.delete(trackingSessions);
  await db.delete(campaigns);
  console.log("Cleared existing data");

  // Create campaigns with explicit IDs
  await db.insert(campaigns).values([
    {
      id: 1,
      name: "Account Security Verification",
      description: "Simulated phishing campaign testing employee susceptibility to security update emails",
      landingPageTitle: "Update Your Account Security",
      landingPageSubtitle: "We've enhanced our security systems. Verify your account to continue enjoying our services.",
      status: "active",
      utmSource: "email",
      utmMedium: "newsletter",
      utmCampaign: "security-update-2026",
      startDate: new Date("2026-01-15"),
      endDate: new Date("2026-06-15"),
    },
    {
      id: 2,
      name: "Holiday Bonus Portal",
      description: "Test campaign simulating a holiday bonus notification email",
      landingPageTitle: "Claim Your Holiday Bonus",
      landingPageSubtitle: "As a valued employee, you're eligible for a special holiday bonus. Verify your details to claim.",
      status: "completed",
      utmSource: "email",
      utmMedium: "direct",
      utmCampaign: "holiday-bonus-2025",
      startDate: new Date("2025-12-01"),
      endDate: new Date("2025-12-31"),
    },
    {
      id: 3,
      name: "IT Support Ticket Resolution",
      description: "Simulated IT support phishing to test awareness of fake support portals",
      landingPageTitle: "Resolve Your IT Support Ticket",
      landingPageSubtitle: "Your IT support ticket requires additional information. Please verify your account details.",
      status: "paused",
      utmSource: "email",
      utmMedium: "alert",
      utmCampaign: "it-support-feb",
      startDate: new Date("2026-02-01"),
      endDate: new Date("2026-02-28"),
    },
  ]);
  console.log("Created 3 campaigns with IDs 1, 2, 3");

  const campaignIds = [1, 2, 3];

  // Create tracking sessions - batch insert
  const sessionCount = 120;
  const sessionData = [];

  for (let i = 0; i < sessionCount; i++) {
    const deviceType = rand(DEVICE_TYPES);
    const totalTime = randInt(5, 300);
    sessionData.push({
      sessionId: generateSessionId(),
      campaignId: rand(campaignIds),
      ipAddress: `192.168.${randInt(1, 255)}.${randInt(1, 255)}`,
      userAgent: `${rand(BROWSERS)}/${randInt(100, 130)}.0 (${rand(OS_LIST)})`,
      os: rand(OS_LIST),
      browser: rand(BROWSERS),
      browserVersion: `${randInt(100, 130)}.0`,
      deviceType,
      screenResolution: rand(SCREEN_RES),
      language: rand(LANGUAGES),
      country: rand(COUNTRIES),
      cityGeo: rand(CITIES),
      referer: Math.random() > 0.5 ? "https://mail.google.com" : "https://outlook.office.com",
      utmSource: "email",
      utmMedium: "newsletter",
      pageLoadTime: randDate(90),
      totalTime,
      clickCount: randInt(0, 50),
      scrollDepth: randInt(0, 100),
      formSubmitted: Math.random() > 0.55,
    });
  }

  // Insert in batches of 20
  for (let i = 0; i < sessionData.length; i += 20) {
    const batch = sessionData.slice(i, i + 20);
    await db.insert(trackingSessions).values(batch);
  }
  console.log(`Created ${sessionCount} tracking sessions`);

  // Get session IDs from DB
  const dbSessions = await db.select({ sessionId: trackingSessions.sessionId }).from(trackingSessions);
  const sessionIds = dbSessions.map(s => s.sessionId);

  // Create victims
  const victimData = [];
  const submittedSessionIds = sessionIds.filter(() => Math.random() > 0.4).slice(0, 55);

  for (const sessionId of submittedSessionIds) {
    const name = rand(NAMES);
    const city = rand(CITIES);
    const timeOnPage = randInt(10, 300);
    victimData.push({
      campaignId: rand(campaignIds),
      sessionId,
      fullName: name,
      email: rand(EMAILS),
      phone: `+1 ${randInt(200, 999)}-${randInt(100, 999)}-${randInt(1000, 9999)}`,
      city,
      company: rand(COMPANIES),
      passwordHash: "sha256_" + Math.random().toString(36).substring(2, 18),
      ipAddress: `192.168.${randInt(1, 255)}.${randInt(1, 255)}`,
      os: rand(OS_LIST),
      browser: rand(BROWSERS),
      deviceType: rand(DEVICE_TYPES),
      screenResolution: rand(SCREEN_RES),
      language: rand(LANGUAGES),
      country: rand(COUNTRIES),
      cityGeo: city,
      timeOnPage,
      timeToSubmit: randInt(5, timeOnPage),
      clickCount: randInt(1, 30),
      scrollDepth: randInt(20, 100),
      focusCount: randInt(1, 15),
      blurCount: randInt(0, 10),
      abandonCount: randInt(0, 3),
      submitAttempts: randInt(1, 4),
      submitted: true,
    });
  }

  for (let i = 0; i < victimData.length; i += 15) {
    const batch = victimData.slice(i, i + 15);
    await db.insert(victims).values(batch);
  }
  console.log(`Created ${victimData.length} victims`);

  // Create tracking events
  const eventTypes = ["page_load", "form_focus", "field_entry", "field_blur", "click", "scroll", "submit", "abandon", "visibility_change"] as const;
  const allEvents = [];

  for (let i = 0; i < 600; i++) {
    const eventType = rand(eventTypes);
    const eventData: Record<string, unknown> = {};
    if (eventType === "field_entry") eventData.fieldName = rand(["fullName", "email", "phone", "city", "company", "password"]);
    else if (eventType === "click") { eventData.x = randInt(0, 1920); eventData.y = randInt(0, 1080); eventData.element = rand(["input", "button", "checkbox", "link"]); }
    else if (eventType === "scroll") eventData.depth = randInt(0, 100);

    allEvents.push({
      sessionId: rand(sessionIds),
      eventType,
      eventData,
      ipAddress: `192.168.${randInt(1, 255)}.${randInt(1, 255)}`,
      createdAt: randDate(90),
    });
  }

  for (let i = 0; i < allEvents.length; i += 50) {
    const batch = allEvents.slice(i, i + 50);
    await db.insert(trackingEvents).values(batch);
  }
  console.log(`Created ${allEvents.length} tracking events`);

  // Create heatmap clicks
  const allClicks = [];
  for (let i = 0; i < 400; i++) {
    allClicks.push({
      sessionId: rand(sessionIds),
      x: randInt(100, 1800),
      y: randInt(100, 900),
      element: rand(["input[name=fullName]", "input[name=email]", "input[name=password]", "button[type=submit]", "a", "select", "input[name=phone]", "input[name=city]"]),
      viewportWidth: 1920,
      viewportHeight: 1080,
      createdAt: randDate(90),
    });
  }

  for (let i = 0; i < allClicks.length; i += 50) {
    const batch = allClicks.slice(i, i + 50);
    await db.insert(heatmapClicks).values(batch);
  }
  console.log(`Created ${allClicks.length} heatmap clicks`);
  console.log("Seed complete!");
}

seed().catch(console.error);
