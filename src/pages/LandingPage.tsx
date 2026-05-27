import { useState } from "react";
import { useTracking } from "@/hooks/useTracking";
import { trpc } from "@/providers/trpc";
import {
  Shield,
  Lock,
  CheckCircle,
  FileText,
  Eye,
  EyeOff,
  AlertTriangle,
  ChevronRight,
  Server,
  Award,
  Globe,
} from "lucide-react";

function parseUserAgent() {
  const ua = navigator.userAgent;
  let os = "Unknown";
  let browser = "Unknown";
  let deviceType: "desktop" | "mobile" | "tablet" = "desktop";
  if (ua.includes("Windows")) os = "Windows";
  else if (ua.includes("Mac")) os = "macOS";
  else if (ua.includes("Linux")) os = "Linux";
  else if (ua.includes("Android")) os = "Android";
  else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";
  if (ua.includes("Chrome")) browser = "Chrome";
  else if (ua.includes("Firefox")) browser = "Firefox";
  else if (ua.includes("Safari")) browser = "Safari";
  else if (ua.includes("Edg")) browser = "Edge";
  if (/Mobi|Android|iPhone/i.test(ua)) deviceType = "mobile";
  if (/iPad|Tablet/i.test(ua)) deviceType = "tablet";
  return { os, browser, deviceType };
}

export default function LandingPage() {
  const { sessionId, getMetrics, incrementSubmitAttempt, markFormSubmitted } = useTracking(1);
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submitMutation = trpc.victim.submit.useMutation();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    city: "",
    company: "",
    password: "",
  });

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.fullName.trim()) newErrors.fullName = "Full name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Invalid email format";
    if (!formData.phone.trim()) newErrors.phone = "Phone number is required";
    if (!formData.city.trim()) newErrors.city = "City is required";
    if (!formData.company.trim()) newErrors.company = "Company is required";
    if (!formData.password) newErrors.password = "Password is required";
    else if (formData.password.length < 6) newErrors.password = "Password must be at least 6 characters";
    if (!agreed) newErrors.agreed = "You must agree to the terms";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    incrementSubmitAttempt();
    if (!validate()) return;

    setIsSubmitting(true);
    const metrics = getMetrics();
    const { os, browser, deviceType } = parseUserAgent();

    try {
      await submitMutation.mutateAsync({
        sessionId,
        campaignId: 1,
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        city: formData.city,
        company: formData.company,
        password: formData.password,
        os,
        browser,
        deviceType,
        screenResolution: `${window.screen.width}x${window.screen.height}`,
        language: navigator.language,
        referer: document.referrer || undefined,
        timeOnPage: metrics.timeOnPage,
        timeToSubmit: metrics.timeOnPage,
        clickCount: metrics.clickCount,
        scrollDepth: metrics.scrollDepth,
        focusCount: metrics.focusCount,
        blurCount: metrics.blurCount,
        abandonCount: metrics.abandonCount,
        submitAttempts: metrics.submitAttempts + 1,
      });

      markFormSubmitted();
      setSubmitted(true);
    } catch (err) {
      console.error("Submit error:", err);
      setErrors({ submit: "An error occurred. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#0A1628] flex items-center justify-center px-4">
        <div className="max-w-lg w-full text-center">
          <div className="mb-6 inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-500/20">
            <Shield className="w-10 h-10 text-emerald-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-4">Verification Complete</h1>
          <p className="text-slate-300 mb-6">
            Your account security has been updated successfully. Thank you for verifying your information.
          </p>
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-left">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-amber-300 font-semibold text-sm">Security Awareness Notice</p>
                <p className="text-amber-200/70 text-sm mt-1">
                  This was a simulated phishing exercise designed to test security awareness.
                  In a real attack, your credentials could have been compromised. Always verify the URL and sender before entering sensitive information.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A1628]">
      {/* Navigation */}
      <nav className="w-full px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/shield-icon.png" alt="" className="w-8 h-8" />
          <span className="text-white font-bold text-lg tracking-tight">SecureVerify</span>
        </div>
        <a href="#" className="text-slate-400 hover:text-white text-sm transition-colors">Help</a>
      </nav>

      {/* Hero */}
      <div className="relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: "url(/hero-bg.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A1628]/50 via-transparent to-[#0A1628]" />

        <div className="relative max-w-6xl mx-auto px-6 pt-12 pb-20">
          <div className="text-center">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 text-emerald-400 text-sm font-medium mb-6">
              <Shield className="w-4 h-4" />
              Security Update 2026
            </span>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
              Update Your Account Security
            </h1>
            <p className="text-lg text-slate-300 max-w-2xl mx-auto mb-8">
              We've enhanced our security systems. Verify your account to continue enjoying our services without interruption.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-slate-400">
              <span className="flex items-center gap-1.5"><Lock className="w-4 h-4 text-emerald-400" /> 256-bit SSL</span>
              <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-400" /> Verified by Norton</span>
              <span className="flex items-center gap-1.5"><Award className="w-4 h-4 text-emerald-400" /> ISO 27001</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 pb-20 -mt-4">
        <div className="grid lg:grid-cols-2 gap-8 items-start">
          {/* Left Column - Info */}
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">Why verify your account?</h2>
              <div className="space-y-4">
                {[
                  { icon: Shield, text: "Protect against unauthorized access", desc: "Ensure only you can access your account" },
                  { icon: CheckCircle, text: "Ensure uninterrupted service", desc: "Avoid service disruptions with verified credentials" },
                  { icon: Lock, text: "Enhanced fraud protection", desc: "Advanced algorithms detect suspicious activity" },
                  { icon: FileText, text: "Compliance with security standards", desc: "Meet industry security requirements" },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-indigo-500/20 shrink-0">
                      <item.icon className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div>
                      <p className="text-white font-medium">{item.text}</p>
                      <p className="text-slate-400 text-sm mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-xl bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20">
              <div className="flex items-center gap-3 mb-3">
                <Server className="w-5 h-5 text-indigo-400" />
                <span className="text-white font-semibold">Security Status</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Accounts secured this month</span>
                  <span className="text-emerald-400 font-bold">50,000+</span>
                </div>
                <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full" style={{ width: "78%" }} />
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Completion rate</span>
                  <span className="text-white font-medium">78%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Form */}
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-indigo-500/10">
                  <Lock className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Account Verification</h3>
                  <p className="text-sm text-slate-500">Complete all fields to verify your account</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  name="fullName"
                  placeholder="John Doe"
                  value={formData.fullName}
                  onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
                  className={`w-full px-4 py-2.5 rounded-lg border ${errors.fullName ? "border-red-400 ring-1 ring-red-400" : "border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"} outline-none transition-all text-slate-900 placeholder:text-slate-400`}
                />
                {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  name="email"
                  placeholder="john@company.com"
                  value={formData.email}
                  onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                  className={`w-full px-4 py-2.5 rounded-lg border ${errors.email ? "border-red-400 ring-1 ring-red-400" : "border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"} outline-none transition-all text-slate-900 placeholder:text-slate-400`}
                />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number *</label>
                <input
                  type="tel"
                  name="phone"
                  placeholder="+1 234 567 890"
                  value={formData.phone}
                  onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                  className={`w-full px-4 py-2.5 rounded-lg border ${errors.phone ? "border-red-400 ring-1 ring-red-400" : "border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"} outline-none transition-all text-slate-900 placeholder:text-slate-400`}
                />
                {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">City *</label>
                  <input
                    type="text"
                    name="city"
                    placeholder="New York"
                    value={formData.city}
                    onChange={(e) => setFormData((p) => ({ ...p, city: e.target.value }))}
                    className={`w-full px-4 py-2.5 rounded-lg border ${errors.city ? "border-red-400 ring-1 ring-red-400" : "border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"} outline-none transition-all text-slate-900 placeholder:text-slate-400`}
                  />
                  {errors.city && <p className="text-red-500 text-xs mt-1">{errors.city}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Company *</label>
                  <input
                    type="text"
                    name="company"
                    placeholder="Acme Inc."
                    value={formData.company}
                    onChange={(e) => setFormData((p) => ({ ...p, company: e.target.value }))}
                    className={`w-full px-4 py-2.5 rounded-lg border ${errors.company ? "border-red-400 ring-1 ring-red-400" : "border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"} outline-none transition-all text-slate-900 placeholder:text-slate-400`}
                  />
                  {errors.company && <p className="text-red-500 text-xs mt-1">{errors.company}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                    className={`w-full px-4 py-2.5 rounded-lg border ${errors.password ? "border-red-400 ring-1 ring-red-400" : "border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"} outline-none transition-all text-slate-900 placeholder:text-slate-400 pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
              </div>

              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="agree"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="agree" className="text-sm text-slate-600">
                  I agree to the{" "}
                  <a href="#" className="text-indigo-600 hover:underline">Terms of Service</a>{" "}
                  and{" "}
                  <a href="#" className="text-indigo-600 hover:underline">Privacy Policy</a>
                </label>
              </div>
              {errors.agreed && <p className="text-red-500 text-xs -mt-2">{errors.agreed}</p>}

              {errors.submit && <p className="text-red-500 text-sm text-center">{errors.submit}</p>}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-lg bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 text-white font-semibold shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    Verify Account
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-2">
                <Lock className="w-3 h-3" />
                <span>This is a secure, encrypted connection. Your data is protected.</span>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-500">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4" />
              <span>&copy; 2026 SecureVerify. All rights reserved.</span>
            </div>
            <div className="flex items-center gap-6">
              <a href="#" className="hover:text-slate-300 transition-colors">Privacy</a>
              <a href="#" className="hover:text-slate-300 transition-colors">Terms</a>
              <a href="#" className="hover:text-slate-300 transition-colors">Contact</a>
            </div>
          </div>
          <p className="text-center text-xs text-slate-600 mt-4">
            This page is part of a security awareness campaign.
          </p>
        </div>
      </footer>
    </div>
  );
}
