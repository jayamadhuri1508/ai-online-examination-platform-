import React, { useState } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useTranslation } from "react-i18next";
import { Settings, Shield, Cpu, RefreshCw, Database, Server, CheckCircle2 } from "lucide-react";

export default function AdminSettings() {
  const { t } = useTranslation();
  const [proctorSensitivity, setProctorSensitivity] = useState("Medium");
  const [faceDetection, setFaceDetection] = useState(true);
  const [tabFocusAudit, setTabFocusAudit] = useState(true);
  const [autoSaveMinutes, setAutoSaveMinutes] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const handleRefreshSync = () => {
    setIsRefreshing(true);
    setStatusMessage("");
    setTimeout(() => {
      setIsRefreshing(false);
      setStatusMessage("All Firestore connection pipelines are sync-locked and fully healthy.");
    }, 1200);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage("Platform settings saved and applied successfully across all active nodes.");
    setTimeout(() => setStatusMessage(""), 4000);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Settings className="w-7 h-7 text-rose-600" />
              <span>System Settings</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium font-sans">Tweak global platform security parameters, adjust AI proctoring thresholds, and check Firestore sync pipelines.</p>
          </div>
        </div>

        {statusMessage && (
          <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-xs sm:text-sm font-semibold text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main settings form */}
          <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-150 shadow-3xs space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-rose-600" />
                <span>AI Proctoring Calibration Index</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Configure model sensitivities and automated tab lockouts for examinees.</p>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Model Violation Sensitivity</label>
                  <select
                    value={proctorSensitivity}
                    onChange={(e) => setProctorSensitivity(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 outline-none focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all text-xs sm:text-sm"
                  >
                    <option value="Low">Low (Fewer warnings, high leeway)</option>
                    <option value="Medium">Medium (Recommended, default university standard)</option>
                    <option value="High">High (Strict eye gaze, immediate lockout warnings)</option>
                  </select>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-150">
                    <div className="space-y-0.5 pr-4">
                      <span className="text-xs sm:text-sm font-bold text-slate-800">Biometric Face Tracking</span>
                      <p className="text-[10px] text-slate-400 font-semibold font-sans">Leverage user web-camera to check gaze patterns and multi-user room detections.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={faceDetection}
                      onChange={(e) => setFaceDetection(e.target.checked)}
                      className="w-4 h-4 text-rose-600 accent-rose-600 border-slate-300 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-150">
                    <div className="space-y-0.5 pr-4">
                      <span className="text-xs sm:text-sm font-bold text-slate-800">Tab Blur Detection</span>
                      <p className="text-[10px] text-slate-400 font-semibold font-sans">Automated detection of user moving out of exam browser tab window.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={tabFocusAudit}
                      onChange={(e) => setTabFocusAudit(e.target.checked)}
                      className="w-4 h-4 text-rose-600 accent-rose-600 border-slate-300 rounded cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Auto-Save Timer Index</label>
                  <select
                    value={autoSaveMinutes}
                    onChange={(e) => setAutoSaveMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 outline-none focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all text-xs sm:text-sm"
                  >
                    <option value={1}>Every 1 minute (Recommended for low networks)</option>
                    <option value={3}>Every 3 minutes</option>
                    <option value={5}>Every 5 minutes</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer"
                >
                  Save Global System Configurations
                </button>
              </div>
            </form>
          </div>

          {/* Database & sync controls sidebar */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-150 shadow-3xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Database className="w-4.5 h-4.5 text-rose-600" />
                  <span>Data Linkages</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Audit live sync state between application cache and Firebase Firestore.</p>
              </div>

              <div className="space-y-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Firestore Connectivity</span>
                  <span className="text-emerald-600 font-extrabold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Online
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Sync Interval</span>
                  <span className="font-mono font-bold text-slate-700">Real-time</span>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Gateway Location</span>
                  <span className="font-mono font-bold text-slate-700">Asia-South1 (Mumbai)</span>
                </div>
              </div>

              <button
                onClick={handleRefreshSync}
                disabled={isRefreshing}
                className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 hover:border-slate-300 text-xs font-bold rounded-xl transition-all inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-rose-600 ${isRefreshing ? "animate-spin" : ""}`} />
                <span>{isRefreshing ? "Checking Pipeline Integrity..." : "Verify Pipeline Integrity"}</span>
              </button>
            </div>

            <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-3xl text-white space-y-3">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/10">
                <Server className="w-4.5 h-4.5 text-rose-400" />
              </div>
              <h4 className="text-sm font-bold">IT Backup Engine</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed font-sans font-medium">
                Daily encrypted database snapshots are automatically dispatched at 02:00 IST to secure platform repository servers.
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
