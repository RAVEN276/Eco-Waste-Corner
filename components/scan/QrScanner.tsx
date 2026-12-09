"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CameraPanel } from "@/components/scan/CameraPanel";
import { useCameraStream } from "@/hooks/useCameraStream";

const NATIVE_SCAN_INTERVAL_MS = 50;
const JSQR_SCAN_INTERVAL_MS = 65;
const MAX_ROI_SIZE = 420;
const MAX_FULL_WIDTH = 520;
const ROI_RATIO = 0.72;
const FOCUS_DURATION_MS = 220;
const IDLE_RETICLE_RATIO = 0.64;
const INVALID_NOTICE_THROTTLE_MS = 1000;

// Ponsel: setinggi layar (3:4) dan menempel ke tepi plat. Desktop: selebar kolom (4:3).
const FRAME =
  "aspect-[3/4] max-h-[72svh] border-y-2 border-line sm:aspect-[4/3] sm:max-h-[34rem] sm:rounded-plate sm:border-2";
// Sudut putih dengan halo gelap tipis, supaya tetap terlihat di atas latar kamera yang terang maupun gelap.
const CORNER = "absolute size-9 border-white drop-shadow-[0_0_3px_rgba(7,8,11,0.9)] sm:size-12";

interface QrCorner {
  x: number;
  y: number;
}

interface QrLocation {
  topLeftCorner: QrCorner;
  topRightCorner: QrCorner;
  bottomRightCorner: QrCorner;
  bottomLeftCorner: QrCorner;
}

interface QrFocus {
  originX: number;
  originY: number;
  videoScale: number;
  reticleDx: number;
  reticleDy: number;
  reticleScale: number;
}

interface NativeDetectedCode {
  rawValue?: string;
  cornerPoints?: QrCorner[];
  boundingBox?: { x: number; y: number; width: number; height: number };
}

interface NativeBarcodeDetector {
  detect(source: HTMLVideoElement): Promise<NativeDetectedCode[]>;
}

interface NativeBarcodeDetectorConstructor {
  new (options: { formats: string[] }): NativeBarcodeDetector;
  getSupportedFormats?: () => Promise<string[]>;
}

type JsQrModule = typeof import("jsqr");

let jsQrPromise: Promise<JsQrModule> | null = null;
function loadJsQr(): Promise<JsQrModule> {
  if (!jsQrPromise) jsQrPromise = import("jsqr");
  return jsQrPromise;
}

async function createNativeDetector(): Promise<NativeBarcodeDetector | null> {
  if (typeof window === "undefined") return null;
  const Detector = (window as unknown as { BarcodeDetector?: NativeBarcodeDetectorConstructor }).BarcodeDetector;
  if (!Detector) return null;
  try {
    if (typeof Detector.getSupportedFormats === "function") {
      const formats = await Detector.getSupportedFormats();
      if (!formats.includes("qr_code")) return null;
    }
    return new Detector({ formats: ["qr_code"] });
  } catch {
    return null;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function cornersFromNative(hit: NativeDetectedCode): QrCorner[] {
  if (hit.cornerPoints && hit.cornerPoints.length >= 4) {
    return hit.cornerPoints.slice(0, 4);
  }
  const box = hit.boundingBox;
  if (box) {
    return [
      { x: box.x, y: box.y },
      { x: box.x + box.width, y: box.y },
      { x: box.x + box.width, y: box.y + box.height },
      { x: box.x, y: box.y + box.height },
    ];
  }
  return [];
}

/** Memetakan koordinat QR (ruang piksel video) ke pratinjau `<video object-cover>` untuk animasi zoom. */
function computeQrFocus(
  cornersInVideo: QrCorner[],
  videoWidth: number,
  videoHeight: number,
  boxWidth: number,
  boxHeight: number,
): QrFocus {
  const renderScale = Math.max(boxWidth / videoWidth, boxHeight / videoHeight);
  const renderedW = videoWidth * renderScale;
  const renderedH = videoHeight * renderScale;
  const offsetX = (boxWidth - renderedW) / 2;
  const offsetY = (boxHeight - renderedH) / 2;

  const corners =
    cornersInVideo.length >= 4
      ? cornersInVideo.map((corner) => ({
          x: offsetX + (corner.x / videoWidth) * renderedW,
          y: offsetY + (corner.y / videoHeight) * renderedH,
        }))
      : [
          { x: boxWidth * 0.3, y: boxHeight * 0.3 },
          { x: boxWidth * 0.7, y: boxHeight * 0.7 },
        ];

  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  const minX = clamp(Math.min(...xs), 0, boxWidth);
  const maxX = clamp(Math.max(...xs), 0, boxWidth);
  const minY = clamp(Math.min(...ys), 0, boxHeight);
  const maxY = clamp(Math.max(...ys), 0, boxHeight);

  const shortSide = Math.min(boxWidth, boxHeight);
  const centerX = clamp((minX + maxX) / 2, 24, boxWidth - 24);
  const centerY = clamp((minY + maxY) / 2, 24, boxHeight - 24);
  const qrSide = clamp(Math.max(maxX - minX, maxY - minY), 56, shortSide * 0.8);

  // Zoom kamera agar ukuran QR mendekati ~48% sisi terpendek bingkai, tetap dalam rentang wajar.
  const videoScale = clamp((shortSide * 0.48) / qrSide, 1.25, 2.2);
  const zoomedSide = clamp(qrSide * videoScale + 20, 96, shortSide * 0.72);
  const idleSize = shortSide * IDLE_RETICLE_RATIO;

  return {
    originX: clamp((centerX / boxWidth) * 100, 0, 100),
    originY: clamp((centerY / boxHeight) * 100, 0, 100),
    videoScale,
    reticleDx: centerX - boxWidth / 2,
    reticleDy: centerY - boxHeight / 2,
    reticleScale: clamp(zoomedSide / idleSize, 0.35, 1.15),
  };
}

interface QrScannerProps {
  /** Dipanggil dengan teks setiap QR yang terbaca. Pemanggil memutuskan teks itu sah atau tidak. */
  onDetect: (text: string) => void;
  /** Bila diisi, animasi fokus/zoom hanya berjalan ketika QR yang terbaca lolos pemeriksaan ini. */
  validateText?: (text: string) => boolean;
  onRetry: () => void;
  /** Tampil di bawah kamera hanya saat kamera tidak bisa dipakai (ditolak, tidak ada, atau bukan https). */
  problemFallback?: ReactNode;
}

/** Memakai BarcodeDetector bawaan browser bila tersedia, dan jatuh ke jsQR dengan crop tengah saat fallback. */
export function QrScanner({ onDetect, validateText, onRetry, problemFallback }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const status = useCameraStream(videoRef);
  const [focus, setFocus] = useState<QrFocus | null>(null);
  const onDetectRef = useRef(onDetect);
  const validateRef = useRef(validateText);

  useEffect(() => {
    onDetectRef.current = onDetect;
    validateRef.current = validateText;
  });

  // Pra-muat jsQR sembari kamera dinyalakan agar siap instan bila BarcodeDetector tidak didukung.
  useEffect(() => {
    void loadJsQr();
  }, []);

  // Banner dan penanda langkah di atas bisa mendorong kamera ke bawah layar, jadi geser sampai terlihat penuh.
  useEffect(() => {
    if (status !== "live") return;
    const frame = frameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    if (rect.top >= 72 && rect.bottom <= window.innerHeight - 72) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    frame.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
  }, [status]);

  useEffect(() => {
    if (status !== "live") return;

    let stopped = false;
    let locked = false;
    let busy = false;
    let frame = 0;
    let detectTimer = 0;
    let lastRun = 0;
    let lastVideoTime = -1;
    let tickCount = 0;
    let lastInvalidText = "";
    let lastInvalidAt = 0;

    let nativeDetector: NativeBarcodeDetector | null = null;
    let jsQrDecode: JsQrModule["default"] | null = null;

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });

    void createNativeDetector().then((detector) => {
      if (stopped) return;
      if (detector) {
        nativeDetector = detector;
        return;
      }
      void loadJsQr().then((mod) => {
        if (!stopped) jsQrDecode = mod.default;
      });
    });

    const handleDetected = (text: string, cornersInVideo: QrCorner[], video: HTMLVideoElement) => {
      if (stopped || locked) return;
      const valid = validateRef.current ? validateRef.current(text) : true;
      if (!valid) {
        const now = performance.now();
        if (text !== lastInvalidText || now - lastInvalidAt >= INVALID_NOTICE_THROTTLE_MS) {
          lastInvalidText = text;
          lastInvalidAt = now;
          onDetectRef.current(text);
        }
        return;
      }

      locked = true;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const container = frameRef.current;
      if (reduced || !container || container.clientWidth === 0 || container.clientHeight === 0) {
        onDetectRef.current(text);
        return;
      }

      // Bekukan bingkai kamera di momen QR terbaca supaya animasi zoom tetap tepat sasaran walau tangan bergerak.
      video.pause();
      setFocus(
        computeQrFocus(
          cornersInVideo,
          video.videoWidth,
          video.videoHeight,
          container.clientWidth,
          container.clientHeight,
        ),
      );
      detectTimer = window.setTimeout(() => {
        if (!stopped) onDetectRef.current(text);
      }, FOCUS_DURATION_MS);
    };

    const runJsQr = (video: HTMLVideoElement) => {
      if (!jsQrDecode || !context) return;
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const step = tickCount++;
      const fullFrame = step % 4 === 3;
      const inversion = step % 8 === 7 ? "attemptBoth" : "dontInvert";

      let sx = 0;
      let sy = 0;
      let sw = vw;
      let sh = vh;
      let cw: number;
      let ch: number;

      if (fullFrame) {
        const scale = Math.min(1, MAX_FULL_WIDTH / vw);
        cw = Math.max(1, Math.round(vw * scale));
        ch = Math.max(1, Math.round(vh * scale));
      } else {
        const side = Math.round(Math.min(vw, vh) * ROI_RATIO);
        sx = Math.round((vw - side) / 2);
        sy = Math.round((vh - side) / 2);
        sw = side;
        sh = side;
        const target = Math.min(side, MAX_ROI_SIZE);
        cw = target;
        ch = target;
      }

      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      context.drawImage(video, sx, sy, sw, sh, 0, 0, cw, ch);
      const image = context.getImageData(0, 0, cw, ch);
      const code = jsQrDecode(image.data, cw, ch, { inversionAttempts: inversion });
      if (!code?.data) return;

      const loc = code.location as QrLocation;
      const cornersInVideo = [
        loc.topLeftCorner,
        loc.topRightCorner,
        loc.bottomRightCorner,
        loc.bottomLeftCorner,
      ].map((c) => ({
        x: sx + (c.x / cw) * sw,
        y: sy + (c.y / ch) * sh,
      }));
      handleDetected(code.data, cornersInVideo, video);
    };

    const tick = (now: number) => {
      if (stopped || locked) return;
      frame = requestAnimationFrame(tick);

      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0) return;

      const interval = nativeDetector ? NATIVE_SCAN_INTERVAL_MS : JSQR_SCAN_INTERVAL_MS;
      if (busy || now - lastRun < interval) return;
      if (video.currentTime === lastVideoTime) return;
      lastRun = now;
      lastVideoTime = video.currentTime;

      if (nativeDetector) {
        busy = true;
        nativeDetector
          .detect(video)
          .then((hits) => {
            if (stopped || locked) return;
            const match = hits.find((h) => Boolean(h.rawValue));
            if (match?.rawValue) {
              handleDetected(match.rawValue, cornersFromNative(match), video);
            }
          })
          .catch(() => {
            // Jika BarcodeDetector gagal di perangkat tertentu, turunkan ke jsQR.
            nativeDetector = null;
            void loadJsQr().then((mod) => {
              if (!stopped) jsQrDecode = mod.default;
            });
          })
          .finally(() => {
            busy = false;
          });
        return;
      }

      runJsQr(video);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(detectTimer);
    };
  }, [status]);

  const cameraProblem = status === "denied" || status === "unavailable" || status === "insecure";

  const videoStyle = focus
    ? {
        transform: `scale(${focus.videoScale})`,
        transformOrigin: `${focus.originX}% ${focus.originY}%`,
      }
    : undefined;

  const reticleStyle = focus
    ? {
        transform: `translate(${focus.reticleDx}px, ${focus.reticleDy}px) scale(${focus.reticleScale})`,
      }
    : undefined;

  return (
    <div ref={frameRef}>
      <CameraPanel videoRef={videoRef} status={status} onRetry={onRetry} videoStyle={videoStyle} className={FRAME}>
        {/* Luar bingkai digelapkan. cqmin membuat kotak ikut sisi terpendek. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center [container-type:size]"
        >
          <div
            style={reticleStyle}
            className="relative size-[64cqmin] shadow-[0_0_0_200vmax_rgba(7,8,11,0.45)] transition-transform duration-[200ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          >
            <span className={`left-0 top-0 border-l-4 border-t-4 ${CORNER}`} />
            <span className={`right-0 top-0 border-r-4 border-t-4 ${CORNER}`} />
            <span className={`bottom-0 left-0 border-b-4 border-l-4 ${CORNER}`} />
            <span className={`bottom-0 right-0 border-b-4 border-r-4 ${CORNER}`} />
          </div>
        </div>
        <p className="absolute inset-x-3 bottom-3 rounded-ctl bg-night/75 px-3 py-2 text-center text-sm text-white">
          {focus ? "QR terbaca." : "Arahkan kamera ke kode QR di tong. Pastikan seluruh kode masuk bingkai."}
        </p>
      </CameraPanel>
      {cameraProblem ? problemFallback : null}
    </div>
  );
}
