import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import * as tf from "@tensorflow/tfjs";
import * as cocoSsd from "@tensorflow-models/coco-ssd";
import { 
  getExamSession, 
  getExams, 
  getQuestions, 
  submitAnswer, 
  updateExamSession,
  saveResult,
  logProctorEvent
} from "../../firebase/firestore";
import { Exam, Question, ExamSession, Answer, Result } from "../../types";
import DashboardLayout from "../../layouts/DashboardLayout";
import { useTranslation } from "react-i18next";
import { getTranslatedQuestion } from "../../utils/i18nHelper";
import { 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  Send, 
  AlertCircle, 
  CheckCircle2, 
  HelpCircle,
  ShieldAlert,
  Camera,
  Video,
  VideoOff,
  Lock,
  Radio,
  AlertTriangle,
  RefreshCw,
  Maximize,
  Mic,
  MicOff,
  Smartphone,
  Users,
  Eye,
  Minimize2,
  Cpu
} from "lucide-react";

export default function StudentTakeExam() {
  const { t, i18n } = useTranslation();
  const { sessionId } = useParams<{ sessionId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Core Exam State
  const [session, setSession] = useState<ExamSession | null>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, "a" | "b" | "c" | "d" | "">>({});
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  
  // UI & Confirmation State
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Live Camera & Monitoring State
  const [cameraGranted, setCameraGranted] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRequestingCamera, setIsRequestingCamera] = useState(false);
  const [cameraPermissionError, setCameraPermissionError] = useState("");

  // AI Detection State
  const [aiModelLoaded, setAiModelLoaded] = useState(false);
  const [detectedObjects, setDetectedObjects] = useState<{ class: string; score: number }[]>([]);
  const [personsDetectedCount, setPersonsDetectedCount] = useState<number>(1);
  const [phoneDetectedState, setPhoneDetectedState] = useState<boolean>(false);

  // Security Violations Counter State
  const [fullscreenExitCount, setFullscreenExitCount] = useState(0);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [noiseCount, setNoiseCount] = useState(0);
  const [faceWarningCount, setFaceWarningCount] = useState(0);
  const [phoneWarningCount, setPhoneWarningCount] = useState(0);

  // Active Warning Modal State
  const [warningModalMsg, setWarningModalMsg] = useState<string | null>(null);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [terminationReason, setTerminationReason] = useState<string | null>(null);

  // Refs for persistent timers and audio/video analysis
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const submittingRef = useRef(false);

  // TensorFlow Model Ref
  const cocoModelRef = useRef<cocoSsd.ObjectDetection | null>(null);
  const isModelLoadingRef = useRef(false);

  // Proctoring Analysis Interval Refs
  const frameAnalysisIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const cameraCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Audio Context Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  // Seconds Counters Refs
  const loudNoiseSecondsRef = useRef(0);
  const multipleFaceSecondsRef = useRef(0);
  const cameraOffSecondsRef = useRef(0);

  // Ref tracking current count values for callbacks
  const fullscreenExitCountRef = useRef(0);
  const tabSwitchCountRef = useRef(0);
  const noiseCountRef = useRef(0);

  useEffect(() => {
    submittingRef.current = submitting;
  }, [submitting]);

  useEffect(() => {
    if (sessionId) {
      loadExamEnvironment();
      initAiDetectionModel();
    }
    return () => {
      cleanupProctoring();
    };
  }, [sessionId]);

  // Pre-load TensorFlow.js COCO-SSD object detection model
  const initAiDetectionModel = async () => {
    if (cocoModelRef.current || isModelLoadingRef.current) return;
    isModelLoadingRef.current = true;
    try {
      console.log("[TFJS AI Engine] Initializing TensorFlow.js and loading COCO-SSD...");
      await tf.ready();
      const model = await cocoSsd.load({
        base: "lite_mobilenet_v2"
      });
      cocoModelRef.current = model;
      setAiModelLoaded(true);
      console.log("[TFJS AI Engine] COCO-SSD model ready for live stream analysis!");
    } catch (err) {
      console.warn("[TFJS AI Engine] Error loading COCO-SSD model:", err);
    } finally {
      isModelLoadingRef.current = false;
    }
  };

  // Video Element SrcObject Attachment
  useEffect(() => {
    if (cameraGranted && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(e => console.error("[Camera] Play video error:", e));
    }
  }, [cameraGranted, cameraActive]);

  // Fullscreen Change Event Listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFull = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(isFull);

      if (!isFull && cameraGranted && !submittingRef.current) {
        handleFullscreenExitViolation();
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
    };
  }, [cameraGranted]);

  // Browser Visibility & Tab Switch Event Listener
  useEffect(() => {
    if (!cameraGranted) return;

    const handleVisibilityChange = () => {
      if (document.hidden && !submittingRef.current) {
        handleTabSwitchViolation();
      }
    };

    const handleBlur = () => {
      if (!submittingRef.current) {
        handleTabSwitchViolation();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
    };
  }, [cameraGranted]);

  const cleanupProctoring = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (frameAnalysisIntervalRef.current) clearInterval(frameAnalysisIntervalRef.current);
    if (audioCheckIntervalRef.current) clearInterval(audioCheckIntervalRef.current);
    if (cameraCheckIntervalRef.current) clearInterval(cameraCheckIntervalRef.current);
    
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    stopTracksOnly();
  };

  const stopTracksOnly = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const requestFullscreenMode = async () => {
    try {
      const elem = document.documentElement as any;
      if (elem.requestFullscreen) {
        await elem.requestFullscreen();
      } else if (elem.webkitRequestFullscreen) {
        await elem.webkitRequestFullscreen();
      } else if (elem.msRequestFullscreen) {
        await elem.msRequestFullscreen();
      }
      setIsFullscreen(true);
    } catch (err) {
      console.warn("[Fullscreen] Could not enter fullscreen mode:", err);
    }
  };

  const loadExamEnvironment = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      if (!user) {
        setErrorMsg("You must be authenticated to access this page.");
        setLoading(false);
        return;
      }
      if (user.role !== "Student") {
        setErrorMsg("Access Denied: Only students are permitted to take exams.");
        setLoading(false);
        return;
      }

      const currentSession = await getExamSession(sessionId!);
      if (!currentSession) {
        setErrorMsg("Exam session not found.");
        setLoading(false);
        return;
      }
      setSession(currentSession);

      if (currentSession.student_id !== user.uid) {
        setErrorMsg("Access Denied: This examination session does not belong to your account.");
        setLoading(false);
        return;
      }

      if (currentSession.status === "Completed" || currentSession.status === "submitted") {
        setErrorMsg("This examination has already been completed and submitted.");
        setLoading(false);
        return;
      }

      const allExams = await getExams();
      const currentExam = allExams.find(e => e.exam_id === currentSession.exam_id);
      if (!currentExam) {
        setErrorMsg("The associated examination definition was not found.");
        setLoading(false);
        return;
      }
      setExam(currentExam);

      const examStatusLower = currentExam.status?.toLowerCase();
      if (examStatusLower !== "active") {
        setErrorMsg("This examination is currently not active or is in draft/completed status.");
        setLoading(false);
        return;
      }

      const now = new Date();
      const start = new Date(currentExam.start_time);
      const end = new Date(currentExam.end_time);

      if (now < start) {
        setErrorMsg(`This examination has not started yet. It starts on ${start.toLocaleString()}.`);
        setLoading(false);
        return;
      }

      if (now > end) {
        setErrorMsg("This examination window has already expired.");
        setLoading(false);
        return;
      }

      const allQuestions = await getQuestions(currentExam.subject, currentExam.exam_id);
      if (allQuestions.length === 0) {
        setErrorMsg("No questions found for this examination subject. Please contact faculty.");
        setLoading(false);
        return;
      }
      setQuestions(allQuestions);

      const elapsedMs = now.getTime() - new Date(currentSession.start_time).getTime();
      const elapsedSec = Math.floor(elapsedMs / 1000);
      const durationSec = currentExam.duration * 60;
      const sessionRemainingSec = durationSec - elapsedSec;
      
      const windowRemainingSec = Math.floor((end.getTime() - now.getTime()) / 1000);
      const actualRemainingSec = Math.max(0, Math.min(sessionRemainingSec, windowRemainingSec));
      
      if (actualRemainingSec <= 0) {
        setErrorMsg("Your time for this examination session has expired.");
        setLoading(false);
        return;
      }

      setTimeLeft(actualRemainingSec);

      const initialAnswers: Record<string, "a" | "b" | "c" | "d" | ""> = {};
      allQuestions.forEach(q => {
        initialAnswers[q.question_id] = "";
      });
      setSelectedAnswers(initialAnswers);

    } catch (err: any) {
      console.error("Error setting up exam environment:", err);
      setErrorMsg(err.message || "An unexpected error occurred during exam preparation.");
    } finally {
      setLoading(false);
    }
  };

  // Request Camera & Audio Permission & Initialize Proctoring
  const requestCameraPermission = async () => {
    setIsRequestingCamera(true);
    setCameraPermissionError("");
    
    console.log("[Camera] Requesting camera and audio permissions...");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: true 
      }).catch(async (e) => {
        console.warn("[Camera] Audio fallback - trying video only:", e);
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      });
      
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(e => console.error("[Camera] Play video error:", e));
      }

      setCameraGranted(true);
      setCameraActive(true);

      // Request Fullscreen Mode
      await requestFullscreenMode();

      // Log camera_started event to Firestore proctorLogs
      if (session && user && exam) {
        await logProctorEvent({
          sessionId: session.session_id,
          studentId: user.uid,
          examId: exam.exam_id,
          eventType: "camera_started",
          timestamp: new Date().toISOString(),
          autoSubmitted: false,
          details: "Camera & audio permission granted; Fullscreen exam mode engaged."
        });
      }

      // Start Countdown Timer
      startCountdown(timeLeft);

      // Setup Web Audio API Noise Monitor
      setupAudioAnalyser(stream);

      // Start Periodic Real AI Frame Analysis
      startFrameAnalysis();

      // Set Camera Health Check
      if (cameraCheckIntervalRef.current) clearInterval(cameraCheckIntervalRef.current);
      cameraCheckIntervalRef.current = setInterval(() => {
        checkCameraHealth();
      }, 1000);

    } catch (err: any) {
      console.error("[Camera Permission Error]", err);
      let deniedMessage = "Camera access is required to attend this examination.";
      
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        deniedMessage = "Camera access is required to attend this examination. Please allow camera permissions in your browser.";
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        deniedMessage = "No camera device found. Please connect a camera to proceed.";
      } else if (err.name === "NotReadableError" || err.name === "TrackStartError") {
        deniedMessage = "Camera is currently in use by another application. Please close other camera apps and try again.";
      } else if (err.message) {
        deniedMessage = `Camera permission error: ${err.message}`;
      }

      setCameraPermissionError(deniedMessage);
      setCameraGranted(false);
      setCameraActive(false);

      if (session && user && exam) {
        await logProctorEvent({
          sessionId: session.session_id,
          studentId: user.uid,
          examId: exam.exam_id,
          eventType: "camera_permission_denied",
          timestamp: new Date().toISOString(),
          autoSubmitted: false,
          details: err.name ? `${err.name}: ${err.message}` : "User denied camera permission."
        });
      }
    } finally {
      setIsRequestingCamera(false);
    }
  };

  // 1. Fullscreen Exit / Window Leave Violation Handler
  const handleFullscreenExitViolation = async () => {
    const newCount = fullscreenExitCountRef.current + 1;
    setFullscreenExitCount(newCount);
    fullscreenExitCountRef.current = newCount;

    const isAutoSub = newCount >= 3;

    setWarningModalMsg("Security Warning: You have left the examination window.");
    setShowWarningModal(true);

    if (session && user && exam) {
      await logProctorEvent({
        sessionId: session.session_id,
        studentId: user.uid,
        examId: exam.exam_id,
        violationType: "Tab Switch",
        warningCount: newCount,
        timestamp: new Date().toISOString(),
        autoSubmitted: isAutoSub,
        status: isAutoSub ? "Auto-Submitted due to Security Violation" : "Warning Issued",
        details: `Exited fullscreen or left examination window. Warning #${newCount}/3.`
      });
    }

    if (newCount >= 3) {
      handleTermination("Security Violation: You have left the examination window 3 times.");
    }
  };

  // 2. Tab Switch Violation Handler
  const handleTabSwitchViolation = async () => {
    const newCount = tabSwitchCountRef.current + 1;
    setTabSwitchCount(newCount);
    tabSwitchCountRef.current = newCount;

    const isAutoSub = newCount >= 3;

    setWarningModalMsg("Security Warning: You have left the examination window.");
    setShowWarningModal(true);

    if (session && user && exam) {
      await logProctorEvent({
        sessionId: session.session_id,
        studentId: user.uid,
        examId: exam.exam_id,
        violationType: "Tab Switch",
        warningCount: newCount,
        timestamp: new Date().toISOString(),
        autoSubmitted: isAutoSub,
        status: isAutoSub ? "Auto-Submitted due to Security Violation" : "Warning Issued",
        details: `Switched tabs or left examination window. Warning #${newCount}/3.`
      });
    }

    if (newCount >= 3) {
      handleTermination("Security Violation: You have left the examination window 3 times.");
    }
  };

  // 3. Audio Analyser for Background Noise Detection
  const setupAudioAnalyser = (stream: MediaStream) => {
    try {
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        setMicActive(false);
        return;
      }
      setMicActive(true);

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      if (audioCheckIntervalRef.current) clearInterval(audioCheckIntervalRef.current);
      audioCheckIntervalRef.current = setInterval(() => {
        if (!analyserRef.current || submittingRef.current) return;
        const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;

        if (average > 70) {
          loudNoiseSecondsRef.current += 1;
          if (loudNoiseSecondsRef.current >= 3) {
            loudNoiseSecondsRef.current = 0;
            handleNoiseViolation();
          }
        } else {
          loudNoiseSecondsRef.current = Math.max(0, loudNoiseSecondsRef.current - 1);
        }
      }, 1000);
    } catch (err) {
      console.warn("Audio analyser setup error:", err);
      setMicActive(false);
    }
  };

  const handleNoiseViolation = async () => {
    const newCount = noiseCountRef.current + 1;
    setNoiseCount(newCount);
    noiseCountRef.current = newCount;

    const isAutoSub = newCount >= 3;

    setWarningModalMsg(`⚠️ Loud background noise or voice detected! Warning #${newCount}/3.`);
    setShowWarningModal(true);

    if (session && user && exam) {
      await logProctorEvent({
        sessionId: session.session_id,
        studentId: user.uid,
        examId: exam.exam_id,
        violationType: "background_noise",
        warningCount: newCount,
        timestamp: new Date().toISOString(),
        autoSubmitted: isAutoSub,
        status: isAutoSub ? "Terminated due to Security Violation" : "Warning Issued",
        details: `Loud background noise or speech detected. Violation #${newCount}/3.`
      });
    }

    if (newCount >= 3) {
      handleTermination("Terminated due to Security Violation (Continuous Background Noise)");
    }
  };

  // 4. REAL AI FRAME ANALYSIS USING TENSORFLOW.JS COCO-SSD MODEL
  const startFrameAnalysis = () => {
    if (frameAnalysisIntervalRef.current) clearInterval(frameAnalysisIntervalRef.current);

    frameAnalysisIntervalRef.current = setInterval(async () => {
      if (!videoRef.current || !cameraActive || submittingRef.current) return;
      
      const video = videoRef.current;
      if (video.readyState < 2) return;

      try {
        // If COCO-SSD model is available, perform real object detection
        if (cocoModelRef.current) {
          const predictions = await cocoModelRef.current.detect(video);
          
          // Filter predictions with high confidence
          const validDetections = predictions.filter(p => p.score >= 0.50);
          setDetectedObjects(validDetections.map(p => ({ class: p.class, score: p.score })));

          // Check for person count
          const personDetections = validDetections.filter(p => p.class === "person");
          setPersonsDetectedCount(personDetections.length);

          // Check for mobile phone / cell phone / electronic devices
          const phoneDetections = validDetections.filter(p => 
            p.class === "cell phone" || p.class === "phone" || p.class === "remote"
          );
          setPhoneDetectedState(phoneDetections.length > 0);

          if (phoneDetections.length > 0) {
            handleMobilePhoneViolation(`TensorFlow.js detected ${phoneDetections[0].class} (${Math.round(phoneDetections[0].score * 100)}% confidence)`);
            return;
          }

          if (personDetections.length > 1) {
            multipleFaceSecondsRef.current += 2;
            setFaceWarningCount(prev => prev + 1);

            setWarningModalMsg("Security Warning: Multiple persons detected.");
            setShowWarningModal(true);

            if (session && user && exam) {
              await logProctorEvent({
                sessionId: session.session_id,
                studentId: user.uid,
                examId: exam.exam_id,
                violationType: "Multiple Face",
                warningCount: faceWarningCount + 1,
                timestamp: new Date().toISOString(),
                autoSubmitted: multipleFaceSecondsRef.current >= 5,
                status: multipleFaceSecondsRef.current >= 5 ? "Auto-Submitted due to Security Violation" : "Warning Issued",
                details: `Multiple persons detected in webcam feed.`
              });
            }

            if (multipleFaceSecondsRef.current >= 5) {
              handleMultipleFacesViolation(`Multiple persons detected for more than 5 seconds.`);
            }
          } else {
            multipleFaceSecondsRef.current = Math.max(0, multipleFaceSecondsRef.current - 2);
          }

        } else {
          // Fallback Canvas Skin Analysis if TFJS model loading in progress
          const canvas = document.createElement("canvas");
          canvas.width = 160;
          canvas.height = 120;
          const ctx = canvas.getContext("2d");
          if (!ctx) return;

          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const pixels = imgData.data;

          let leftRegionSkin = 0;
          let rightRegionSkin = 0;
          let reflectivePhonePixels = 0;

          for (let y = 0; y < canvas.height; y += 4) {
            for (let x = 0; x < canvas.width; x += 4) {
              const idx = (y * canvas.width + x) * 4;
              const r = pixels[idx];
              const g = pixels[idx + 1];
              const b = pixels[idx + 2];

              const isSkin = (r > 95 && g > 40 && b > 20 && Math.max(r, g, b) - Math.min(r, g, b) > 15 && Math.abs(r - g) > 15 && r > g && r > b);
              
              if (isSkin) {
                if (x < canvas.width * 0.35) leftRegionSkin++;
                else if (x > canvas.width * 0.65) rightRegionSkin++;
              }

              if (y > canvas.height * 0.5) {
                const brightness = (r + g + b) / 3;
                if (brightness > 235 || (brightness < 15 && Math.abs(r - g) < 4 && Math.abs(g - b) < 4)) {
                  reflectivePhonePixels++;
                }
              }
            }
          }

          if (leftRegionSkin > 35 && rightRegionSkin > 35) {
            multipleFaceSecondsRef.current += 2;
            setFaceWarningCount(prev => prev + 1);

            if (multipleFaceSecondsRef.current >= 10) {
              handleMultipleFacesViolation("Multiple face skin profiles detected in webcam frame.");
            } else {
              setWarningModalMsg("⚠️ Multiple persons detected in webcam feed! Please ensure you are alone.");
              setShowWarningModal(true);
            }
          } else {
            multipleFaceSecondsRef.current = Math.max(0, multipleFaceSecondsRef.current - 2);
          }

          if (reflectivePhonePixels > 220) {
            handleMobilePhoneViolation("Suspicious handheld device object detected in lower frame.");
          }
        }

      } catch (err) {
        console.warn("AI Frame analysis error:", err);
      }
    }, 2000);
  };

  const handleMultipleFacesViolation = async (detailsStr?: string) => {
    if (session && user && exam) {
      await logProctorEvent({
        sessionId: session.session_id,
        studentId: user.uid,
        examId: exam.exam_id,
        violationType: "multiple_faces",
        warningCount: faceWarningCount + 1,
        timestamp: new Date().toISOString(),
        autoSubmitted: true,
        status: "Terminated due to Security Violation",
        details: detailsStr || "Multiple faces detected continuously by real AI model."
      });
    }

    handleTermination("Terminated due to Security Violation (Multiple Faces Detected)");
  };

  const handleMobilePhoneViolation = async (detailsStr?: string) => {
    setPhoneWarningCount(prev => prev + 1);

    if (session && user && exam) {
      await logProctorEvent({
        sessionId: session.session_id,
        studentId: user.uid,
        examId: exam.exam_id,
        violationType: "mobile_phone",
        warningCount: phoneWarningCount + 1,
        timestamp: new Date().toISOString(),
        autoSubmitted: true,
        status: "Terminated due to Security Violation",
        details: detailsStr || "Mobile phone object detected in student webcam feed by AI model."
      });
    }

    handleTermination("Terminated due to Security Violation (Mobile Phone Detected)");
  };

  // 5. Camera Health & Disconnection Check
  const checkCameraHealth = () => {
    if (!cameraActive) return;

    const vTrack = streamRef.current?.getVideoTracks()[0];
    if (!vTrack || vTrack.readyState !== "live" || !vTrack.enabled) {
      cameraOffSecondsRef.current += 1;
      setCameraActive(false);

      setWarningModalMsg("Security Warning: Camera has been disconnected.");
      setShowWarningModal(true);

      if (cameraOffSecondsRef.current >= 5) {
        handleCameraDisabledTermination();
      }
    } else {
      cameraOffSecondsRef.current = 0;
      setCameraActive(true);
    }
  };

  const handleCameraDisabledTermination = async () => {
    if (session && user && exam) {
      await logProctorEvent({
        sessionId: session.session_id,
        studentId: user.uid,
        examId: exam.exam_id,
        violationType: "Camera Disabled",
        warningCount: 1,
        timestamp: new Date().toISOString(),
        autoSubmitted: true,
        status: "Auto-Submitted due to Security Violation",
        details: "Camera disconnected or disabled for 5 seconds."
      });
    }

    handleTermination("Security Violation: Camera has been disconnected for more than 5 seconds.");
  };

  // Termination Routine
  const handleTermination = async (reason: string) => {
    if (submittingRef.current) return;
    setTerminationReason(reason);
    await submitExamData("abandoned", reason);
  };

  const startCountdown = (initialSeconds: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    let remaining = initialSeconds;
    timerRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(timerRef.current!);
        setTimeLeft(0);
        handleAutoSubmit();
      } else {
        setTimeLeft(remaining);
      }
    }, 1000);
  };

  const handleAutoSubmit = async () => {
    await submitExamData("Completed", "Time Expired");
  };

  const handleOptionSelect = (questionId: string, option: "a" | "b" | "c" | "d") => {
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: option
    }));
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const submitExamData = async (sessionStatusOverride?: "Completed" | "abandoned", customReason?: string) => {
    if (submitting) return;
    if (!session || !exam || questions.length === 0) return;
    
    setSubmitting(true);
    submittingRef.current = true;
    setSubmitError("");

    try {
      let totalScore = 0;
      questions.forEach((q) => {
        const selected = selectedAnswers[q.question_id] || "";
        const isCorrect = selected.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();
        if (isCorrect) {
          totalScore += q.marks;
        }
      });

      const answerPromises = questions.map((q) => {
        const selected = selectedAnswers[q.question_id] || "";
        const isCorrect = selected.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();
        const marksObtained = isCorrect ? q.marks : 0;

        const ansData: Omit<Answer, "answer_id"> = {
          session_id: session.session_id,
          question_id: q.question_id,
          selected_option: selected,
          is_correct: isCorrect,
          marks_obtained: marksObtained
        };

        return submitAnswer(ansData);
      });

      await Promise.all(answerPromises);

      const isViolation = sessionStatusOverride === "abandoned" || !!customReason;

      const updatedSession: ExamSession = {
        ...session,
        submit_time: new Date().toISOString(),
        status: "Pending Faculty Review"
      };
      await updateExamSession(updatedSession);

      const percentage = (totalScore / exam.total_marks) * 100;
      const passOrFail = !isViolation && totalScore >= exam.passing_marks ? "Pass" : "Fail";
      
      const resultData: Omit<Result, "result_id"> = {
        session_id: session.session_id,
        student_id: user!.uid,
        exam_id: exam.exam_id,
        score: totalScore,
        percentage: Number(percentage.toFixed(2)),
        grade: isViolation ? "F" : percentage >= 90 ? "A+" : percentage >= 80 ? "A" : percentage >= 70 ? "B" : percentage >= 60 ? "C" : percentage >= 50 ? "D" : "F",
        result_status: passOrFail,
        status: "Pending Faculty Review",
        generated_at: new Date().toISOString(),
        attemptNumber: session.attemptNumber || 1
      };

      await saveResult(resultData);

      cleanupProctoring();

      navigate("/student/exam/confirmation", { 
        state: { 
          examName: exam.exam_name,
          score: totalScore,
          totalMarks: exam.total_marks,
          percentage: Number(percentage.toFixed(2)),
          grade: resultData.grade,
          resultStatus: passOrFail,
          showSuccessNotification: true,
          terminationReason: customReason
        } 
      });

    } catch (err: any) {
      console.error("Error submitting exam:", err);
      setSubmitError(err.message || "Failed to submit examination. Please verify your internet connection.");
    } finally {
      setSubmitting(false);
      submittingRef.current = false;
    }
  };

  const handleManualSubmit = () => {
    setShowConfirmModal(true);
  };

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h > 0 ? h + ":" : ""}${m < 10 ? "0" + m : m}:${s < 10 ? "0" + s : s}`;
  };

  const totalWarnings = fullscreenExitCount + tabSwitchCount + noiseCount + faceWarningCount + phoneWarningCount;

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-24 text-center">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-rose-600 border-t-transparent mb-4"></div>
          <p className="text-sm font-extrabold text-slate-700">{t("common.loading", "Verifying security keys and initialising exam deck...")}</p>
          <p className="text-xs text-slate-400 mt-1">Please do not refresh the page or exit your browser.</p>
        </div>
      </DashboardLayout>
    );
  }

  if (errorMsg) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto mt-8 bg-white border border-rose-150 rounded-3xl p-8 shadow-md text-center flex flex-col items-center justify-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center text-rose-600 border border-rose-100 animate-pulse">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold text-slate-900">{t("common.accessRestricted", "Access Restricted")}</h3>
            <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed font-sans">
              {errorMsg}
            </p>
          </div>
          <div className="pt-4">
            <button
              onClick={() => navigate("/student/exams")}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-100 cursor-pointer"
            >
              {t("common.back", "Return to Exams List")}
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!exam || questions.length === 0) return null;

  // PRE-EXAM MANDATORY CAMERA & FULLSCREEN ACCESS SCREEN
  if (!cameraGranted) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto mt-6 bg-white border border-slate-150 rounded-[32px] p-8 sm:p-10 shadow-xl space-y-6 text-center">
          <div className="w-20 h-20 rounded-full bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto relative">
            <Camera className="w-10 h-10 animate-pulse" />
            <span className="absolute -bottom-1 -right-1 p-1 bg-slate-900 text-white rounded-full border border-white">
              <Lock className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-100 text-rose-800 text-[10px] font-black uppercase tracking-wider rounded-full">
              {t("exam.mandatoryInvigilation", "Mandatory AI Invigilation Verification")}
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {t("exam.webcamRequired", "Webcam Access Required to Start Exam")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-md mx-auto leading-relaxed">
              This is an officially AI-proctored examination using TensorFlow.js neural object detection. You are required to grant camera permission and enter Fullscreen Mode.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left text-xs space-y-2 max-w-md mx-auto">
            <div className="flex justify-between border-b border-slate-200/80 pb-2">
              <span className="text-slate-400 font-bold uppercase">{t("exam.examName", "Exam Title")}</span>
              <span className="font-extrabold text-slate-800">{exam.exam_name}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/80 pb-2">
              <span className="text-slate-400 font-bold uppercase">{t("student.subject", "Subject")}</span>
              <span className="font-extrabold text-slate-800">{exam.subject}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/80 pb-2">
              <span className="text-slate-400 font-bold uppercase">AI Engine Status</span>
              <span className="font-extrabold text-emerald-600 flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5" />
                <span>{aiModelLoaded ? "TensorFlow.js COCO-SSD Ready" : "Initializing AI Model..."}</span>
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-bold uppercase">{t("exam.duration", "Duration")}</span>
              <span className="font-extrabold text-slate-800">{exam.duration} Minutes</span>
            </div>
          </div>

          {cameraPermissionError && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-bold text-rose-800 flex items-center gap-3 text-left max-w-md mx-auto shadow-sm">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <p className="font-black text-rose-900 uppercase text-[10px] tracking-wider mb-0.5">Permission Error</p>
                <p>{cameraPermissionError}</p>
              </div>
            </div>
          )}

          <div className="pt-2 max-w-md mx-auto">
            <button
              onClick={requestCameraPermission}
              disabled={isRequestingCamera}
              className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-2xl text-sm font-black transition-all shadow-lg shadow-rose-200 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isRequestingCamera ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Initializing Invigilation Engine...</span>
                </>
              ) : (
                <>
                  <Video className="w-5 h-5" />
                  <span>{t("exam.grantCameraAccess", "Grant Camera Access & Start Examination")}</span>
                </>
              )}
            </button>
            <p className="text-[11px] text-slate-400 font-medium mt-3">
              Selecting this will activate live webcam monitoring and engage browser <strong>Fullscreen Mode</strong>.
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const currentQuestion = questions[currentIndex];
  const selectedOption = selectedAnswers[currentQuestion.question_id] || "";

  // ACTIVE EXAM - FULLSCREEN CONTAINER (hides all unnecessary navigation, sidebars, headers)
  return (
    <div className="fixed inset-0 z-50 bg-slate-950 text-slate-100 overflow-y-auto flex flex-col min-h-screen">
      
      {/* 1. TOP PROCTORING & TIMER MONITORING PANEL */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-3 shadow-2xl flex flex-wrap items-center justify-between gap-3">
        {/* Title & Subject */}
        <div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-rose-600 text-white text-[9px] font-black rounded uppercase tracking-wider mb-1">
            <Radio className="w-2.5 h-2.5 animate-ping" />
            AI PROCTORED EXAM MODE
          </span>
          <h2 className="text-sm font-extrabold tracking-tight leading-tight text-white">{exam.exam_name}</h2>
        </div>

        {/* MONITORING PANEL INDICATORS */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
          {/* Camera Status */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg">
            {cameraActive ? (
              <span className="flex items-center gap-1 text-emerald-400 font-extrabold text-[11px]">
                <Camera className="w-3.5 h-3.5" />
                <span>🟢 Camera Active</span>
              </span>
            ) : (
              <span className="flex items-center gap-1 text-rose-400 font-extrabold text-[11px] animate-pulse">
                <VideoOff className="w-3.5 h-3.5" />
                <span>🔴 Camera Off</span>
              </span>
            )}
          </div>

          {/* Microphone Status */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg">
            {micActive ? (
              <span className="flex items-center gap-1 text-emerald-400 font-extrabold text-[11px]">
                <Mic className="w-3.5 h-3.5" />
                <span>🎤 Mic Active</span>
              </span>
            ) : (
              <span className="flex items-center gap-1 text-slate-400 font-extrabold text-[11px]">
                <MicOff className="w-3.5 h-3.5" />
                <span>Mic Off</span>
              </span>
            )}
          </div>

          {/* Fullscreen Status */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg">
            {isFullscreen ? (
              <span className="flex items-center gap-1 text-emerald-400 font-extrabold text-[11px]">
                <Maximize className="w-3.5 h-3.5" />
                <span>🖥 Fullscreen Active</span>
              </span>
            ) : (
              <button
                onClick={requestFullscreenMode}
                className="flex items-center gap-1 text-amber-400 hover:text-amber-300 font-extrabold text-[11px] cursor-pointer animate-pulse"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>⚠️ Re-enter Fullscreen</span>
              </button>
            )}
          </div>

          {/* Warnings Count */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 border rounded-lg ${
            totalWarnings > 0 ? "bg-amber-500/20 border-amber-500/40 text-amber-300" : "bg-slate-800 border-slate-700 text-slate-300"
          }`}>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-extrabold text-[11px]">
              Warnings: {totalWarnings} / 3 Max
            </span>
          </div>

          {/* Timer Display */}
          <div className="flex items-center gap-2 bg-slate-800/90 px-3 py-1 rounded-xl border border-slate-700">
            <Clock className={`w-4 h-4 ${timeLeft < 300 ? "text-rose-500 animate-pulse" : "text-emerald-400"}`} />
            <span className={`text-sm font-mono font-black ${timeLeft < 300 ? "text-rose-400" : "text-white"}`}>
              {formatTime(timeLeft)}
            </span>
          </div>
        </div>
      </header>

      {/* MAIN EXAM VIEW AREA */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* LEFT COLUMN: QUESTION MAP */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl lg:col-span-1 space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">{t("exam.questionIndex", "Question Index")}</h3>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isSelected = idx === currentIndex;
              const isAnswered = selectedAnswers[q.question_id] !== "";
              return (
                <button
                  key={q.question_id}
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-9 w-full rounded-lg text-xs font-black transition-all flex items-center justify-center cursor-pointer border ${
                    isSelected 
                      ? "bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-900/50 ring-2 ring-rose-400" 
                      : isAnswered 
                        ? "bg-emerald-950/80 text-emerald-300 border-emerald-800 hover:bg-emerald-900" 
                        : "bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-800 text-[10px] space-y-1.5 font-bold text-slate-400 uppercase">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-rose-600 shrink-0"></span>
              <span>{t("exam.activeQuestion", "Active Question")}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-emerald-950 border border-emerald-800 shrink-0"></span>
              <span>{t("exam.answered", "Answered")}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-slate-800 border border-slate-700 shrink-0"></span>
              <span>{t("exam.unanswered", "Unanswered")}</span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={handleManualSubmit}
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-black transition-all shadow-lg shadow-emerald-950 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? t("common.loading", "Submitting...") : t("exam.finishSubmit", "Finish & Submit Exam")}</span>
            </button>
          </div>
        </div>

        {/* RIGHT MAIN COLUMN: QUESTION CONTENT + TOP-RIGHT LIVE WEBCAM FEED */}
        <div className="lg:col-span-3 space-y-6">
          
          {submitError && (
            <div className="bg-rose-950/80 border border-rose-800 text-rose-200 p-4 rounded-xl text-xs font-bold flex items-center gap-2.5 shadow-xl">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* LIVE WEBCAM PREVIEW - TOP RIGHT FLOATING CARD */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl text-white space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping shrink-0" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
                  Live AI Invigilation Stream (TensorFlow.js)
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-extrabold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                <Cpu className="w-3 h-3" />
                {aiModelLoaded ? "COCO-SSD ACTIVE" : "CANVAS AI ACTIVE"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              {/* Webcam Video Box */}
              <div className="sm:col-span-1 relative bg-black rounded-xl overflow-hidden border border-slate-800 aspect-video sm:aspect-square flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover transform -scale-x-100 ${!cameraActive && "hidden"}`}
                />
                {!cameraActive && (
                  <div className="text-center p-3 text-slate-500 space-y-1">
                    <VideoOff className="w-6 h-6 mx-auto text-rose-500" />
                    <p className="text-[10px] font-bold text-rose-400">Feed Offline</p>
                  </div>
                )}
              </div>

              {/* Security Diagnostics HUD */}
              <div className="sm:col-span-2 space-y-2 text-xs">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5 font-sans text-[11px]">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 font-bold uppercase">Person Count:</span>
                    <span className={`font-extrabold ${personsDetectedCount === 1 ? "text-emerald-400" : "text-rose-400"}`}>
                      {personsDetectedCount === 1 ? "1 Verified Candidate" : `${personsDetectedCount} Persons Detected ⚠️`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 font-bold uppercase">Object Detection:</span>
                    <span className={`font-extrabold ${!phoneDetectedState ? "text-emerald-400" : "text-rose-400"}`}>
                      {!phoneDetectedState ? "No Cell Phone Detected" : "⚠️ Phone Detected!"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 font-bold uppercase">Detected Objects:</span>
                    <span className="font-extrabold text-slate-300 truncate max-w-[180px]">
                      {detectedObjects.length > 0 
                        ? detectedObjects.map(d => `${d.class} (${Math.round(d.score * 100)}%)`).join(", ") 
                        : "Candidate Verified"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 font-bold uppercase">Audio Level:</span>
                    <span className="font-extrabold text-emerald-400">Normal Range</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 italic">
                  * Neural object detection & continuous audio monitoring active in real-time.
                </p>
              </div>
            </div>
          </div>

          {/* QUESTION CARD */}
          {(() => {
            const translatedQ = getTranslatedQuestion(currentQuestion, i18n.language);
            return (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <span className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">
                    {t("exam.questionCount", "Question")} {currentIndex + 1} {t("exam.of", "of")} {questions.length}
                  </span>
                  <span className="px-2.5 py-1 bg-rose-950 border border-rose-800 text-rose-300 rounded-lg text-[10px] font-black uppercase tracking-wider">
                    {currentQuestion.marks} {t("exam.marks", "Marks")}
                  </span>
                </div>

                <div className="space-y-4">
                  <p className="text-base sm:text-lg font-bold text-slate-100 leading-relaxed font-sans flex items-start gap-2">
                    <HelpCircle className="w-5 h-5 text-slate-400 shrink-0 mt-1" />
                    <span>{translatedQ.question}</span>
                  </p>

                  <div className="grid grid-cols-1 gap-3 pt-2">
                    {[
                      { key: "a", text: translatedQ.option_a },
                      { key: "b", text: translatedQ.option_b },
                      { key: "c", text: translatedQ.option_c },
                      { key: "d", text: translatedQ.option_d }
                    ].map((opt) => {
                      const isOptionSelected = selectedOption === opt.key;
                      return (
                        <button
                          key={opt.key}
                          onClick={() => handleOptionSelect(currentQuestion.question_id, opt.key as "a" | "b" | "c" | "d")}
                          className={`w-full p-4 rounded-xl text-left border text-xs sm:text-sm font-bold flex items-center justify-between transition-all cursor-pointer ${
                            isOptionSelected 
                              ? "bg-rose-950/60 border-rose-500 text-white ring-1 ring-rose-500 shadow-lg shadow-rose-950/40" 
                              : "bg-slate-800/80 border-slate-700/80 hover:border-slate-600 text-slate-200 hover:bg-slate-800"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center uppercase shrink-0 transition-colors ${
                              isOptionSelected 
                                ? "bg-rose-600 text-white" 
                                : "bg-slate-700 text-slate-300"
                            }`}>
                              {opt.key}
                            </span>
                            <span className="leading-snug">{opt.text}</span>
                          </div>

                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            isOptionSelected 
                              ? "border-rose-500 bg-rose-600 text-white" 
                              : "border-slate-600 bg-slate-800 text-transparent"
                          }`}>
                            <CheckCircle2 className="w-2.5 h-2.5 stroke-[4]" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* NEXT / PREV CONTROLS */}
          <div className="flex items-center justify-between gap-4">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 border border-slate-700 text-slate-200 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-xs font-black rounded-xl transition-all cursor-pointer shadow-md"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{t("common.prev", "Previous")}</span>
            </button>

            {currentIndex === questions.length - 1 ? (
              <button
                onClick={handleManualSubmit}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all shadow-lg shadow-emerald-950 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? t("common.loading", "Submitting...") : t("exam.submitExam", "Submit Examination")}</span>
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black transition-all shadow-lg shadow-rose-950 cursor-pointer"
              >
                <span>{t("common.next", "Next")}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

        </div>
      </div>

      {/* PROCTORING WARNING MODAL */}
      {showWarningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-slate-900 rounded-3xl border border-rose-500/50 p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6 text-center text-white">
            <div className="w-16 h-16 rounded-full bg-rose-500/20 border border-rose-500 flex items-center justify-center text-rose-400 mx-auto animate-bounce">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-black text-white uppercase tracking-tight">{t("exam.securityViolation", "Security Violation Warning")}</h3>
              <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed font-sans">
                {warningModalMsg}
              </p>
            </div>
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowWarningModal(false);
                  requestFullscreenMode();
                }}
                className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-black transition-all shadow-lg shadow-rose-950 cursor-pointer"
              >
                {t("common.understand", "I Understand & Return to Fullscreen")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBMISSION CONFIRMATION MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6 text-white">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-black text-white">{t("exam.submitExamConfirm", "Submit Your Examination?")}</h3>
              <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed font-sans">
                {Object.values(selectedAnswers).filter(ans => ans === "").length > 0 ? (
                  <>
                    You still have <strong className="text-rose-400">{Object.values(selectedAnswers).filter(ans => ans === "").length} unanswered</strong> question(s) remaining. Are you sure you want to finish and submit the exam now?
                  </>
                ) : (
                  "Are you sure you want to finish and submit your examination answers? Once submitted, your score will be calculated and you will not be able to change your responses."
                )}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={submitting}
                className="flex-1 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-black transition-all cursor-pointer"
              >
                {t("common.cancel", "Cancel")}
              </button>
              <button
                type="button"
                onClick={async () => {
                  setShowConfirmModal(false);
                  await submitExamData();
                }}
                disabled={submitting}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-black transition-all shadow-lg cursor-pointer flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>{t("common.loading", "Submitting...")}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>{t("common.yesSubmit", "Yes, Submit")}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULLSCREEN SUBMITTING OVERLAY */}
      {submitting && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md p-4">
          <div className="bg-slate-900 rounded-3xl border border-slate-800 p-8 max-w-sm w-full text-center shadow-2xl space-y-4 text-white">
            <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-rose-500 border-t-transparent mx-auto"></div>
            <div className="space-y-1">
              <h4 className="text-sm font-black text-white">Submitting Exam Answers</h4>
              <p className="text-[11px] text-slate-400 font-medium">Please wait while your answers are being safely compiled and committed to Firestore database...</p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
