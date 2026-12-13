import { useEffect, useRef, useState } from 'react';
import { Camera, Check, FileUp, RefreshCw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function CameraModal({ open, onClose, onCaptureDone, onFallbackFilePicker }) {
  const { t } = useTranslation();
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [facingMode, setFacingMode] = useState('environment');
  const [capturedFiles, setCapturedFiles] = useState([]);
  const [cameraError, setCameraError] = useState('');
  const [starting, setStarting] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopStream();
      setCapturedFiles([]);
      setCameraError('');
      return;
    }

    let cancelled = false;
    async function startCamera() {
      setStarting(true);
      setCameraError('');
      stopStream();

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(t('camera.unavailable'));
        setStarting(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        if (!cancelled) {
          setCameraError(t('camera.unavailable'));
        }
      } finally {
        if (!cancelled) setStarting(false);
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [open, facingMode, t]);

  if (!open) return null;

  const handleTakeShot = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `camera-page-${Date.now()}.jpg`, { type: 'image/jpeg' });
        setCapturedFiles((prev) => [...prev, file]);
      },
      'image/jpeg',
      0.9
    );
  };

  const handleFinish = () => {
    if (capturedFiles.length > 0) {
      onCaptureDone(capturedFiles);
    }
    stopStream();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 bg-[#1F2A5C] px-4 py-3">
        <div className="flex items-center gap-2">
          <Camera className="h-5 w-5 text-[#C8A24A]" />
          <span className="font-display text-lg font-bold">{t('camera.title')}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            stopStream();
            onClose();
          }}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3 py-2 text-sm font-bold"
        >
          <X className="h-4 w-4" />
          <span>{t('common.close')}</span>
        </button>
      </div>

      {/* Viewfinder */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
        {cameraError ? (
          <div className="max-w-sm space-y-4 px-6 text-center">
            <p className="text-base font-semibold text-amber-200">{cameraError}</p>
            <button
              type="button"
              onClick={() => {
                stopStream();
                onClose();
                onFallbackFilePicker();
              }}
              className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#C8A24A] px-5 py-3 text-base font-bold text-[#1F2A5C]"
            >
              <FileUp className="h-5 w-5" />
              <span>{t('camera.fallbackFile')}</span>
            </button>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-contain"
            />
            {starting && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-base font-semibold">
                {t('common.loading')}
              </div>
            )}
            {capturedFiles.length > 0 && (
              <div className="absolute top-3 rounded-full bg-emerald-600/95 px-4 py-1.5 text-sm font-bold text-white shadow">
                {t('camera.pagesTaken', { count: capturedFiles.length })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Controls */}
      {!cameraError && (
        <div className="pb-safe flex flex-wrap items-center justify-between gap-2 bg-[#1F2A5C] px-4 py-3">
          <button
            type="button"
            onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            className="inline-flex min-h-[52px] items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3.5 py-2.5 text-sm font-bold"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{t('camera.switchCamera')}</span>
          </button>

          <button
            type="button"
            onClick={handleTakeShot}
            className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl bg-[#C8A24A] px-6 py-3 text-base font-bold text-[#1F2A5C] shadow-lg active:scale-95"
          >
            <Camera className="h-5 w-5" />
            <span>{t('camera.capture')}</span>
          </button>

          {capturedFiles.length > 0 && (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex min-h-[52px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white"
            >
              <Check className="h-4 w-4" />
              <span>{t('camera.usePhotos', { count: capturedFiles.length })}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
