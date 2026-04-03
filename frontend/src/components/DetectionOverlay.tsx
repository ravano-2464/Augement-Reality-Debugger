import type { Detection } from '../types/debug';

interface DetectionOverlayProps {
  detections: Detection[];
}

const toneByEngine = (engine: string) => {
  if (engine === 'yolo') {
    return 'border-cyan-400 bg-cyan-400/15 text-cyan-50';
  }

  if (engine === 'ocr') {
    return 'border-amber-300 bg-amber-300/15 text-amber-50';
  }

  return 'border-emerald-400 bg-emerald-400/15 text-emerald-50';
};

export const DetectionOverlay = ({ detections }: DetectionOverlayProps) => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.06),transparent_58%)]" />
    {detections.map((detection, index) => (
      <div
        key={`${detection.label}-${index}-${detection.bounds.x}-${detection.bounds.y}`}
        className="absolute rounded-2xl border border-dashed shadow-[0_0_0_1px_rgba(255,255,255,0.1)] transition-all duration-200"
        style={{
          left: `${detection.bounds.x * 100}%`,
          top: `${detection.bounds.y * 100}%`,
          width: `${detection.bounds.width * 100}%`,
          height: `${detection.bounds.height * 100}%`,
        }}
      >
        <div
          className={`absolute -top-8 left-0 max-w-[12rem] rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] backdrop-blur ${toneByEngine(detection.engine)}`}
        >
          <span className="truncate">
            {detection.label} {Math.round(detection.score * 100)}%
          </span>
        </div>
      </div>
    ))}
  </div>
);
