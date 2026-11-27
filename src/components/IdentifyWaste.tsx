import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  Camera,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  BookmarkPlus,
  ArrowRight,
  Loader2,
  Recycle,
  ShieldAlert,
  SwitchCamera,
  X,
  Sparkles,
  Mail,
} from 'lucide-react';
import { DEMO_SAMPLE_IMAGES } from '../data/defaults';
import { checkApiHealth, identifyWasteImage } from '../services/api';
import { buildAnalysisResultEmailDraft, EmailDraft } from '../services/emailReport';
import { AppSettings, NavPage, WasteAnalysisResult, WasteRecord } from '../types';
import { EmailReportModal } from './EmailReportModal';

interface IdentifyWasteProps {
  settings: AppSettings;
  primaryColor: string;
  onSaveAnalysis: (record: WasteRecord) => { saved: boolean; duplicate: boolean };
  onNavigate: (page: NavPage) => void;
  onAnalysisCompleted?: (result: WasteAnalysisResult) => void;
  onDemoStepAdvance?: (step: number) => void;
}

const ALLOWED_FILE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/x-png',
  'image/webp',
  'image/gif',
]);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp|gif)$/i;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

function inferMimeType(file: File): string {
  const raw = file.type.toLowerCase().trim();
  if (raw === 'image/jpg' || raw === 'image/pjpeg') return 'image/jpeg';
  if (raw === 'image/x-png') return 'image/png';
  if (ALLOWED_FILE_TYPES.has(raw)) return raw;
  if (raw.startsWith('image/') && raw !== 'image/svg+xml') return raw;

  const name = file.name.toLowerCase();
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.gif')) return 'image/gif';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  return '';
}

const SERVER_SUPPORTED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

async function prepareImageForAnalysis(
  dataUrl: string,
  sourceMime: string
): Promise<{ dataUrl: string; mimeType: string }> {
  // Keep GIFs/supported small images intact; resize/convert others to JPEG <= 1280px
  const normalizedSource = sourceMime === 'image/jpg' ? 'image/jpeg' : sourceMime;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1280;
        const longest = Math.max(img.width, img.height);
        const scale = longest > maxDim ? maxDim / longest : 1;

        if (scale === 1 && dataUrl.length < 900_000 && SERVER_SUPPORTED_MIMES.has(normalizedSource)) {
          resolve({ dataUrl, mimeType: normalizedSource });
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            dataUrl,
            mimeType: SERVER_SUPPORTED_MIMES.has(normalizedSource) ? normalizedSource : 'image/jpeg',
          });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outMime =
          normalizedSource === 'image/png' && dataUrl.length < 400_000 ? 'image/png' : 'image/jpeg';
        const compressed = canvas.toDataURL(outMime, 0.85);
        resolve({ dataUrl: compressed, mimeType: outMime });
      } catch {
        resolve({
          dataUrl,
          mimeType: SERVER_SUPPORTED_MIMES.has(normalizedSource) ? normalizedSource : 'image/jpeg',
        });
      }
    };
    img.onerror = () =>
      resolve({
        dataUrl,
        mimeType: SERVER_SUPPORTED_MIMES.has(normalizedSource) ? normalizedSource : 'image/jpeg',
      });
    img.src = dataUrl;
  });
}

async function createCompressedPreview(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export const IdentifyWaste: React.FC<IdentifyWasteProps> = ({
  settings,
  primaryColor,
  onSaveAnalysis,
  onNavigate,
  onAnalysisCompleted,
  onDemoStepAdvance,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraCaptureInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [imageLabel, setImageLabel] = useState<string>('');
  const [isSampleImage, setIsSampleImage] = useState<boolean>(false);

  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [isStartingCamera, setIsStartingCamera] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [autoSave, setAutoSave] = useState<boolean>(true);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<WasteAnalysisResult | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'saved' | 'duplicate'; message: string } | null>(null);
  const [emailDraft, setEmailDraft] = useState<EmailDraft | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
    setIsStartingCamera(false);
  };

  useEffect(() => {
    void checkApiHealth().then((health) => {
      setAiConfigured(health.aiConfigured);
    });
    return () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (isCameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [isCameraOpen]);

  const persistResultToStore = async (result: WasteAnalysisResult, sourceDataUrl: string | null, sampleFlag: boolean) => {
    const preview = sourceDataUrl ? await createCompressedPreview(sourceDataUrl) : undefined;
    const record: WasteRecord = {
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      itemName: result.primaryItem.name,
      category: result.primaryItem.category,
      materialType: result.primaryItem.materialType,
      description: result.primaryItem.description,
      confidenceLevel: result.primaryItem.confidenceLevel,
      recyclable: result.primaryItem.recyclable,
      reusable: result.primaryItem.reusable,
      specialDisposalRequired: result.primaryItem.specialDisposalRequired,
      recommendedDisposalMethod: result.disposalRecommendation.recommendedMethod,
      binCategory: result.disposalRecommendation.binCategory,
      disposalSteps: result.disposalRecommendation.steps,
      recyclingInstructions: result.disposalRecommendation.recyclingInstructions,
      safetyPrecautions: result.disposalRecommendation.safetyPrecautions,
      localConsiderations: result.disposalRecommendation.localConsiderations,
      reuseIdeas: result.reuseIdeas.ideas,
      preparationBeforeRecycling: result.reuseIdeas.preparationBeforeRecycling,
      environmentalBenefits: result.reuseIdeas.environmentalBenefits,
      additionalItems: result.additionalItems ?? [],
      imagePreview: preview,
      isSample: false,
      notes: sampleFlag ? 'Analyzed from built-in demonstration photo' : undefined,
    };

    const outcome = onSaveAnalysis(record);
    if (outcome.duplicate) {
      setSaveFeedback({
        type: 'duplicate',
        message: 'This analysis is already saved in your records. Duplicate entry prevented.',
      });
    } else {
      setSaveFeedback({
        type: 'saved',
        message: 'Analysis saved to persistent storage. Dashboard and Analytics updated.',
      });
      onDemoStepAdvance?.(7);
    }
  };

  const handleFileValidationAndRead = (file: File) => {
    stopCameraStream();
    setErrorMessage(null);
    setCameraError(null);
    setAnalysisResult(null);
    setSaveFeedback(null);

    const detectedMime = inferMimeType(file);
    if (!detectedMime && !ALLOWED_EXTENSIONS.test(file.name)) {
      setErrorMessage('Invalid file type. Please select a JPEG, PNG, WebP, or GIF image.');
      return;
    }

    if (file.size === 0) {
      setErrorMessage('The selected file is empty. Please choose a valid image.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage('Image exceeds the 10 MB size limit. Please choose a smaller image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const prepared = await prepareImageForAnalysis(reader.result, detectedMime || 'image/jpeg');
        setImageDataUrl(prepared.dataUrl);
        setImageMimeType(prepared.mimeType);
        setImageLabel(file.name);
        setIsSampleImage(false);
        onDemoStepAdvance?.(2);
      }
    };
    reader.onerror = () => {
      setErrorMessage('Unable to read the selected image file. Please try another file.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileValidationAndRead(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileValidationAndRead(file);
    }
  };

  const handleLoadSamplePhoto = async (src: string, label: string) => {
    stopCameraStream();
    setErrorMessage(null);
    setCameraError(null);
    setAnalysisResult(null);
    setSaveFeedback(null);

    try {
      const response = await fetch(src);
      if (!response.ok) {
        throw new Error('Could not load sample image.');
      }
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          const prepared = await prepareImageForAnalysis(reader.result, blob.type || 'image/jpeg');
          setImageDataUrl(prepared.dataUrl);
          setImageMimeType(prepared.mimeType);
          setImageLabel(label);
          setIsSampleImage(true);
          onDemoStepAdvance?.(2);
        }
      };
      reader.onerror = () => {
        setErrorMessage('Failed to read the selected sample image. Please try uploading an image file.');
      };
      reader.readAsDataURL(blob);
    } catch {
      setErrorMessage('Failed to load the selected sample image. Please try uploading an image file.');
    }
  };

  const handleRemoveImage = () => {
    stopCameraStream();
    setImageDataUrl(null);
    setImageLabel('');
    setAnalysisResult(null);
    setErrorMessage(null);
    setCameraError(null);
    setSaveFeedback(null);
  };

  const startCamera = async (requestedMode: 'environment' | 'user' = facingMode) => {
    setErrorMessage(null);
    setCameraError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Live in-browser camera preview is unavailable on this device. Use "Open Device Camera App" below or upload a photo.'
      );
      return;
    }

    stopCameraStream();
    setIsStartingCamera(true);

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: requestedMode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
      } catch (constraintErr) {
        if (
          constraintErr instanceof DOMException &&
          (constraintErr.name === 'OverconstrainedError' || constraintErr.name === 'NotFoundError')
        ) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw constraintErr;
        }
      }

      streamRef.current = stream;
      setFacingMode(requestedMode);
      setIsCameraOpen(true);
    } catch (err) {
      stopCameraStream();
      if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
        setCameraError(
          'Camera permission was denied. Allow camera access in your browser settings, or use your device camera app below.'
        );
      } else if (err instanceof DOMException && err.name === 'NotFoundError') {
        setCameraError('No camera hardware was detected on this device. Upload an image or pick a sample photo.');
      } else {
        setCameraError('Could not start live camera preview. You can still take a photo using your device camera app.');
      }
    } finally {
      setIsStartingCamera(false);
    }
  };

  const handleSwitchCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    void startCamera(nextMode);
  };

  const handleCapturePhoto = async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraError('Camera is still initializing. Please wait a moment and capture again.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCameraError('Unable to capture frame from camera.');
      return;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const rawCapture = canvas.toDataURL('image/jpeg', 0.9);
    stopCameraStream();

    const prepared = await prepareImageForAnalysis(rawCapture, 'image/jpeg');
    setErrorMessage(null);
    setCameraError(null);
    setAnalysisResult(null);
    setSaveFeedback(null);
    setImageDataUrl(prepared.dataUrl);
    setImageMimeType(prepared.mimeType);
    setImageLabel(
      `Camera Photo (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
    );
    setIsSampleImage(false);
    onDemoStepAdvance?.(2);
  };

  const handleAnalyze = async () => {
    if (isAnalyzing) return;
    if (!imageDataUrl) {
      setErrorMessage('Please upload or select a waste image before running AI analysis.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);
    setAnalysisResult(null);
    setSaveFeedback(null);

    try {
      const result = await identifyWasteImage({
        imageBase64: imageDataUrl,
        mimeType: imageMimeType,
        categories: settings.categories,
        localGuidelines: settings.localGuidelines,
        customPrompt: settings.customIdentificationPrompt,
      });

      setAnalysisResult(result);

      if (result.status === 'identified') {
        onAnalysisCompleted?.(result);
        onDemoStepAdvance?.(3);
        if (autoSave) {
          await persistResultToStore(result, imageDataUrl, isSampleImage);
        }
      }

      window.setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach the AI analysis service.';
      setErrorMessage(msg);
      window.setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveRecord = async () => {
    if (!analysisResult || analysisResult.status !== 'identified') return;
    await persistResultToStore(analysisResult, imageDataUrl, isSampleImage);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">AI Waste Identification</h1>
        <p className="mt-1 text-sm text-slate-600 max-w-3xl">
          Upload a clear photo of any waste item or pick a sample test photo below. Gemini AI analyzes the actual image to identify the material, check recyclability, detect multiple items, and recommend safe disposal and reuse actions.
        </p>
      </div>

      {aiConfigured === false && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-950 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Gemini API Key Required on Server</p>
            <p className="text-amber-900">
              <code>GEMINI_API_KEY</code> is not currently configured in the server environment. Open <strong>Settings &gt; Secrets</strong> in AI Studio, add your <code>GEMINI_API_KEY</code>, and restart the app to enable live AI waste identification.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Image Upload + Preview + Demo Sample Picker */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">1. Upload or Capture Waste Image</h2>
              {(imageDataUrl || isCameraOpen) && (
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:underline cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileInputChange}
              className="hidden"
              aria-label="Upload waste image"
            />
            <input
              ref={cameraCaptureInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileInputChange}
              className="hidden"
              aria-label="Capture photo with device camera"
            />

            {isCameraOpen ? (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden border border-slate-300 bg-slate-950 aspect-[4/3]">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSwitchCamera}
                      title="Switch front/rear camera"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-slate-900/75 hover:bg-slate-900 rounded-lg backdrop-blur-sm cursor-pointer"
                    >
                      <SwitchCamera className="w-3.5 h-3.5" />
                      Flip
                    </button>
                    <button
                      type="button"
                      onClick={stopCameraStream}
                      title="Close camera"
                      className="p-1.5 text-white bg-slate-900/75 hover:bg-slate-900 rounded-lg backdrop-blur-sm cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleCapturePhoto()}
                    style={{ backgroundColor: primaryColor }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    Capture Photo
                  </button>
                  <button
                    type="button"
                    onClick={stopCameraStream}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </div>
              </div>
            ) : !imageDataUrl ? (
              <div className="space-y-3">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                  }}
                  className="border-2 border-dashed border-slate-300 hover:border-emerald-700 bg-slate-50/70 rounded-xl p-7 text-center cursor-pointer transition-colors"
                >
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-900 flex items-center justify-center mx-auto mb-3">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    Click to choose an image or drag and drop
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Supports JPEG, PNG, WebP, or GIF up to 10 MB
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => void startCamera('environment')}
                    disabled={isStartingCamera}
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {isStartingCamera ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Opening Camera...
                      </>
                    ) : (
                      <>
                        <Camera className="w-4 h-4" />
                        Take Photo
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    Browse Files
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
                  <img
                    src={imageDataUrl}
                    alt={imageLabel || 'Uploaded waste item'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="truncate font-medium min-w-0 flex-1">{imageLabel || 'Selected image'}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => void startCamera(facingMode)}
                      className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Retake Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Replace File
                    </button>
                  </div>
                </div>
              </div>
            )}

            {cameraError && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 text-xs text-amber-950 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{cameraError}</p>
                </div>
                <button
                  type="button"
                  onClick={() => cameraCaptureInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 font-semibold text-emerald-900 underline cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Open Device Camera App
                </button>
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSave}
                onChange={(e) => setAutoSave(e.target.checked)}
              />
              <span>Automatically save identified results &amp; refresh dashboard stats</span>
            </label>

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing || !imageDataUrl || isCameraOpen}
              style={{ backgroundColor: !imageDataUrl || isAnalyzing || isCameraOpen ? undefined : primaryColor }}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                !imageDataUrl || isAnalyzing || isCameraOpen
                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  : 'text-white hover:opacity-95 cursor-pointer'
              }`}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analysing Image with Gemini AI...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Analyse Image
                </>
              )}
            </button>

            {errorMessage && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 text-sm text-red-900 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <p>{errorMessage}</p>
                </div>
                {imageDataUrl && (
                  <button
                    type="button"
                    onClick={handleAnalyze}
                    className="text-xs font-semibold text-red-800 underline cursor-pointer"
                  >
                    Retry Analysis
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Demo Sample Waste Photos */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Sample Waste Photos (Live AI Testing)</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any sample image to load it and test real Gemini multimodal identification.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {DEMO_SAMPLE_IMAGES.map((sample) => (
                <button
                  type="button"
                  key={sample.id}
                  onClick={() => handleLoadSamplePhoto(sample.src, sample.label)}
                  className="text-left border border-slate-200 hover:border-emerald-700 rounded-lg overflow-hidden bg-slate-50 transition-colors cursor-pointer group"
                >
                  <div className="aspect-[4/3] bg-slate-200 overflow-hidden">
                    <img
                      src={sample.src}
                      alt={sample.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-semibold text-slate-900 truncate">{sample.label}</p>
                    <p className="text-[11px] text-slate-500 truncate">{sample.categoryHint}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: AI Analysis Result */}
        <div ref={resultSectionRef} className="lg:col-span-7">
          {isAnalyzing && (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-800 mx-auto" />
              <h2 className="text-base font-semibold text-slate-900">Inspecting Material &amp; Recyclability...</h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Gemini AI is evaluating visible items, material composition, safety hazards, and local disposal considerations.
              </p>
            </div>
          )}

          {!isAnalyzing && errorMessage && !analysisResult && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 space-y-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-base font-semibold text-red-950">Analysis Could Not Be Completed</h2>
                  <p className="mt-1 text-sm text-red-900 leading-relaxed">{errorMessage}</p>
                </div>
              </div>
              {imageDataUrl && (
                <button
                  type="button"
                  onClick={handleAnalyze}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Analysis
                </button>
              )}
            </div>
          )}

          {!isAnalyzing && !errorMessage && !analysisResult && (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
                <Recycle className="w-6 h-6" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">Ready for Waste Analysis</h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Upload a waste photo or choose one of the demonstration images on the left, then click <span className="font-semibold">Analyse Image</span>.
              </p>
            </div>
          )}

          {!isAnalyzing && analysisResult && analysisResult.status === 'unclear' && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 space-y-3">
              <div className="flex items-start gap-3">
                <HelpCircle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-base font-semibold text-amber-950">Image Unclear — Verification Needed</h2>
                  <p className="mt-1 text-sm text-amber-900 leading-relaxed">
                    {analysisResult.statusReason || 'The uploaded image is too blurry, dark, or ambiguous to classify reliably.'}
                  </p>
                </div>
              </div>
              <p className="text-xs text-amber-800">
                Please upload a clearer, well-lit photo showing the item without heavy blur or obstruction.
              </p>
            </div>
          )}

          {!isAnalyzing && analysisResult && analysisResult.status === 'not_waste' && (
            <div className="bg-slate-50 border border-slate-300 rounded-xl p-6 space-y-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Cannot Be Classified as Waste</h2>
                  <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                    {analysisResult.statusReason || 'The uploaded image does not appear to show a waste or recyclable item.'}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Upload an image containing packaging, discarded containers, scraps, electronics, or household waste items.
              </p>
            </div>
          )}

          {!isAnalyzing && analysisResult && analysisResult.status === 'identified' && (
            <div className="space-y-5">
              {/* Primary Item Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-800 font-medium">
                      <span>{analysisResult.primaryItem.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>Confidence: {analysisResult.primaryItem.confidenceLevel}</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">{analysisResult.primaryItem.name}</h2>
                    <p className="text-sm text-slate-600">{analysisResult.primaryItem.materialType}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!saveFeedback && (
                      <button
                        type="button"
                        onClick={handleSaveRecord}
                        style={{ backgroundColor: primaryColor }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <BookmarkPlus className="w-4 h-4" />
                        Save Analysis
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setEmailDraft(buildAnalysisResultEmailDraft(analysisResult, settings.appName))
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Email Report
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('dashboard')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      View Dashboard
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {saveFeedback && (
                  <div
                    className={`rounded-lg p-3 text-sm flex items-center gap-2 ${
                      saveFeedback.type === 'saved'
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-950'
                        : 'bg-amber-50 border border-amber-200 text-amber-950'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{saveFeedback.message}</span>
                  </div>
                )}

                <p className="text-sm text-slate-700 leading-relaxed">
                  {analysisResult.primaryItem.description}
                </p>

                {/* Status Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                    <p className="text-xs text-slate-500">Recyclable Status</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {analysisResult.primaryItem.recyclable ? 'Yes — Recyclable' : 'No — Non-Recyclable'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                    <p className="text-xs text-slate-500">Reusable Status</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {analysisResult.primaryItem.reusable ? 'Yes — Reusable' : 'Single-Use / End-of-Life'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                    <p className="text-xs text-slate-500">Special Disposal</p>
                    <p
                      className={`mt-1 text-sm font-semibold ${
                        analysisResult.primaryItem.specialDisposalRequired ? 'text-amber-800' : 'text-slate-900'
                      }`}
                    >
                      {analysisResult.primaryItem.specialDisposalRequired ? 'Required (See Precautions)' : 'Standard Stream'}
                    </p>
                  </div>
                </div>

                {/* Additional Multi-Item Detections */}
                {analysisResult.additionalItems && analysisResult.additionalItems.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Additional Visible Waste Items ({analysisResult.additionalItems.length})
                    </h3>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                      {analysisResult.additionalItems.map((item, index) => (
                        <div key={index} className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium text-slate-900">{item.name}</p>
                            <p className="text-xs text-slate-500">
                              {item.category} · {item.materialType} · {item.note}
                            </p>
                          </div>
                          <span className="text-xs font-medium text-slate-700 whitespace-nowrap shrink-0">
                            {item.specialDisposalRequired
                              ? 'Special Disposal'
                              : item.recyclable
                                ? 'Recyclable'
                                : 'General Waste'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Smart Disposal Recommendation Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">Recommended Disposal Method</h3>
                    <p className="text-xs text-slate-500">
                      Bin Category: <span className="font-semibold text-slate-800">{analysisResult.disposalRecommendation.binCategory}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onDemoStepAdvance?.(4);
                      onNavigate('disposal');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Disposal Guide
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-sm font-medium text-slate-900">
                  {analysisResult.disposalRecommendation.recommendedMethod}
                </p>

                {analysisResult.disposalRecommendation.steps.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-700">Step-by-Step Disposal Guidance</p>
                    <ol className="list-decimal list-inside space-y-1 text-sm text-slate-600">
                      {analysisResult.disposalRecommendation.steps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-sm">
                  <div>
                    <p className="text-xs font-semibold text-slate-700 mb-1">Recycling Suggestions</p>
                    <p className="text-slate-600">
                      {analysisResult.disposalRecommendation.recyclingInstructions ||
                        analysisResult.reuseIdeas.preparationBeforeRecycling}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-amber-800 mb-1 flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Safety Precautions
                    </p>
                    <p className="text-slate-600">{analysisResult.disposalRecommendation.safetyPrecautions}</p>
                  </div>
                </div>

                <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200/80 rounded-lg p-3">
                  Local Consideration: {analysisResult.disposalRecommendation.localConsiderations} (General guidance only—confirm local municipal rules in Settings.)
                </p>
              </div>

              {/* Reuse & Recycling Ideas Preview Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-base font-semibold text-slate-900">Reuse Ideas &amp; Preparation</h3>
                  <button
                    type="button"
                    onClick={() => {
                      onDemoStepAdvance?.(5);
                      onNavigate('reuse');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Explore All Ideas
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {analysisResult.reuseIdeas.ideas.length > 0 && (
                  <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-700">
                    {analysisResult.reuseIdeas.ideas.map((idea, idx) => (
                      <li key={idx}>{idea}</li>
                    ))}
                  </ul>
                )}
                {analysisResult.reuseIdeas.preparationBeforeRecycling && (
                  <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <span className="font-semibold text-slate-800">Preparation Before Recycling: </span>
                    {analysisResult.reuseIdeas.preparationBeforeRecycling}
                  </p>
                )}
                {analysisResult.reuseIdeas.practicalExamples.length > 0 && (
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Practical Examples: </span>
                    {analysisResult.reuseIdeas.practicalExamples.join(' · ')}
                  </p>
                )}
                {analysisResult.reuseIdeas.environmentalBenefits && (
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Environmental Benefit: </span>
                    {analysisResult.reuseIdeas.environmentalBenefits}
                  </p>
                )}
              </div>
            </div>
          )}

          {!isAnalyzing &&
            analysisResult &&
            analysisResult.status !== 'identified' &&
            analysisResult.status !== 'unclear' &&
            analysisResult.status !== 'not_waste' && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 space-y-2">
                <h2 className="text-base font-semibold text-amber-950">Unexpected Analysis Response</h2>
                <p className="text-sm text-amber-900">
                  The AI returned an unrecognized classification state. Please retry analysing the image.
                </p>
              </div>
            )}
        </div>
      </div>

      {emailDraft && (
        <EmailReportModal
          draft={emailDraft}
          primaryColor={primaryColor}
          onClose={() => setEmailDraft(null)}
        />
      )}
    </div>
  );
};
