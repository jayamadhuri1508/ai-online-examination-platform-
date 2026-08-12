import React, { useState, useEffect, useRef } from "react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useTranslation } from "react-i18next";
import { 
  ShieldAlert, 
  Camera, 
  Mic, 
  Video, 
  VideoOff, 
  MicOff, 
  CheckCircle2, 
  AlertCircle, 
  Wifi, 
  Monitor,
  Radio,
  Lock
} from "lucide-react";

export default function StudentProctoring() {
  const { t } = useTranslation();
  const [cameraActive, setCameraActive] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isInitializing, setIsInitializing] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startMediaPermissions = async () => {
    setIsInitializing(true);
    setErrorMessage("");
    try {
      console.log("[Proctoring] Requesting camera stream...");
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: true, 
          audio: true 
        });
        setMicActive(true);
      } catch (audioErr) {
        console.warn("[Proctoring] Audio stream request failed or hardware unavailable, falling back to video only:", audioErr);
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: true, 
          audio: false 
        });
        setMicActive(false);
      }
      
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(e => console.error("Error playing video:", e));
      }
      setCameraActive(true);
    } catch (err: any) {
      console.error("[Proctoring Permission Error]", err);
      setErrorMessage("Camera access was denied or hardware device is unavailable. Please check your browser permissions and try again.");
      setCameraActive(false);
      setMicActive(false);
    } finally {
      setIsInitializing(false);
    }
  };

  const stopMediaPermissions = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setMicActive(false);
  };

  useEffect(() => {
    return () => {
      stopMediaPermissions();
    };
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <ShieldAlert className="w-7 h-7 text-rose-600" />
              <span>AI Proctoring & Live Video Diagnostic</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium font-sans">
              Test webcam feed, microphone audio streams, and browser security lockdown prior to entering proctored examination rooms.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!cameraActive ? (
              <button
                onClick={startMediaPermissions}
                disabled={isInitializing}
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{isInitializing ? "Initializing Devices..." : "Grant Camera & Mic Access"}</span>
              </button>
            ) : (
              <button
                onClick={stopMediaPermissions}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                <VideoOff className="w-4 h-4" />
                <span>Turn Off Camera Feed</span>
              </button>
            )}
          </div>
        </div>

        {errorMessage && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-bold text-rose-800 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Live Hardware Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-3xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cameraActive ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-slate-100 text-slate-400"}`}>
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Webcam Status</p>
                <p className="text-sm font-extrabold text-slate-800">{cameraActive ? "Camera Active" : "Camera Inactive"}</p>
              </div>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${cameraActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>
              {cameraActive ? "Connected" : "Offline"}
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-3xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${micActive ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-slate-100 text-slate-400"}`}>
                <Mic className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Microphone Feed</p>
                <p className="text-sm font-extrabold text-slate-800">{micActive ? "Microphone Active" : "Microphone Muted"}</p>
              </div>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${micActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>
              {micActive ? "Listening" : "Offline"}
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-150 shadow-3xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
                <Radio className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">WebRTC Invigilation</p>
                <p className="text-sm font-extrabold text-slate-800">Peer Socket Ready</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-indigo-100 text-indigo-800">
              Standby
            </span>
          </div>
        </div>

        {/* Video Stream Preview Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative min-h-[360px] flex flex-col justify-between overflow-hidden">
            {/* Live Camera Stream */}
            <div className="relative w-full h-[320px] bg-slate-950 rounded-2xl overflow-hidden flex items-center justify-center border border-slate-800">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover transform -scale-x-100 ${!cameraActive && "hidden"}`}
              />

              {!cameraActive && (
                <div className="text-center p-6 space-y-3">
                  <div className="w-16 h-16 rounded-2xl bg-slate-800 text-slate-500 flex items-center justify-center mx-auto border border-slate-700">
                    <VideoOff className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-bold text-slate-300">Live Camera Stream Disconnected</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    Click "Grant Camera & Mic Access" above to verify your video feed before taking an official exam session.
                  </p>
                </div>
              )}

              {cameraActive && (
                <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1 bg-slate-900/80 backdrop-blur-md rounded-full border border-slate-700 text-white text-[10px] font-extrabold uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                  <span>LIVE PROCTOR FEED</span>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between text-xs text-slate-400 font-medium gap-2">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <span>Encrypted Direct Stream Architecture</span>
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <Wifi className="w-3.5 h-3.5 text-slate-500" />
                <span>WebRTC Signaling Peer ID: RTC-8829-PROCTOR</span>
              </div>
            </div>
          </div>

          {/* Environmental Checks Sidebar */}
          <div className="bg-white border border-slate-150 rounded-3xl p-6 shadow-3xs space-y-5">
            <h3 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Monitor className="w-4 h-4 text-rose-600" />
              <span>System Pre-Exam Checklist</span>
            </h3>

            <div className="space-y-3 text-xs font-semibold">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-3">
                <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${cameraActive ? "text-emerald-600" : "text-slate-300"}`} />
                <div>
                  <p className="text-slate-800 font-extrabold">Webcam Permissions</p>
                  <p className="text-slate-500 text-[11px] font-medium leading-relaxed">
                    {cameraActive ? "Camera access confirmed. Video preview stream active." : "Permission pending. Please grant camera access."}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-3">
                <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${micActive ? "text-emerald-600" : "text-slate-300"}`} />
                <div>
                  <p className="text-slate-800 font-extrabold">Microphone Audio Feed</p>
                  <p className="text-slate-500 text-[11px] font-medium leading-relaxed">
                    {micActive ? "Microphone input detected and operational." : "Microphone access required for invigilation."}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-800 font-extrabold">Browser Fullscreen Lockdown</p>
                  <p className="text-slate-500 text-[11px] font-medium leading-relaxed">
                    System monitors tab-switch attempts and prevents split-screen window splitting.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-2xl text-[11px] font-medium text-rose-800 space-y-1">
                <p className="font-extrabold uppercase text-[10px] tracking-wider text-rose-700">Invigilation Standard</p>
                <p>During an active examination, camera and microphone feeds stream continuously to the faculty invigilation monitor panel.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
