import {ChevronDown} from "lucide-react"
import {useState, type ReactNode, type SelectHTMLAttributes} from "react"

import {FRAME_RATES, MAX_MBPS, MIN_MBPS, RESOLUTIONS, type StreamQuality} from "@/quality"

const SELECT =
  "min-h-9 cursor-pointer appearance-none rounded-lg border border-border bg-background py-1 pr-8 pl-3 text-[14px] text-foreground"

function Select({children, ...props}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative inline-flex shrink-0 items-center">
      <select {...props} className={SELECT}>
        {children}
      </select>
      <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-2.5 text-muted" />
    </span>
  )
}

function Row({children, className = ""}: {children: ReactNode; className?: string}) {
  return <div className={`flex items-center gap-3 rounded-[4px] bg-surface px-3.5 py-2.5 ${className}`}>{children}</div>
}

export function QualityPanel({quality, onChange}: {quality: StreamQuality; onChange: (q: StreamQuality) => void}) {
  const [drag, setDrag] = useState<{from: number; mbps: number} | null>(null)
  const mbps = drag && drag.from === quality.bitrateMbps ? drag.mbps : quality.bitrateMbps
  const set = (change: Partial<StreamQuality>) => onChange({...quality, ...change})
  const commitBitrate = () => {
    if (mbps !== quality.bitrateMbps) set({bitrateMbps: mbps})
  }

  return (
    <div className="flex flex-col gap-1 [&>*:first-child]:rounded-t-2xl [&>*:last-child]:rounded-b-2xl">
      <Row>
        <label htmlFor="quality-resolution" className="flex-1 text-[14px]">
          Resolution
        </label>
        <Select
          id="quality-resolution"
          value={quality.resolution ?? "auto"}
          onChange={(e) => set({resolution: e.target.value === "auto" ? null : Number(e.target.value)})}>
          {RESOLUTIONS.map(({value, label}) => (
            <option key={label} value={value ?? "auto"}>
              {label}
            </option>
          ))}
        </Select>
      </Row>
      <Row>
        <label htmlFor="quality-fps" className="flex-1 text-[14px]">
          Max FPS
        </label>
        <Select id="quality-fps" value={quality.fps} onChange={(e) => set({fps: Number(e.target.value)})}>
          {FRAME_RATES.map((fps) => (
            <option key={fps} value={fps}>
              {fps}
            </option>
          ))}
        </Select>
      </Row>
      <Row>
        <span className="flex-1 text-[14px]">Automatic bitrate</span>
        <button
          type="button"
          role="switch"
          aria-checked={quality.bitrateAuto}
          aria-label="Automatic bitrate"
          onClick={() => set({bitrateAuto: !quality.bitrateAuto})}
          className={`relative h-[26px] w-[44px] shrink-0 rounded-full transition-colors ${quality.bitrateAuto ? "bg-brand-secondary" : "bg-border"}`}>
          <span
            className={`absolute top-[2px] size-[22px] rounded-full bg-background shadow transition-[left] ${quality.bitrateAuto ? "left-[20px]" : "left-[2px]"}`}
          />
        </button>
      </Row>
      {!quality.bitrateAuto && (
        <Row className="flex-col !items-stretch gap-1.5">
          <div className="flex items-center">
            <label htmlFor="quality-bitrate" className="flex-1 text-[14px]">
              Max bitrate
            </label>
            <span className="text-[13px] text-muted">Up to {mbps} Mbps</span>
          </div>
          <input
            id="quality-bitrate"
            type="range"
            min={MIN_MBPS}
            max={MAX_MBPS}
            step={1}
            value={mbps}
            onChange={(e) => setDrag({from: quality.bitrateMbps, mbps: Number(e.target.value)})}
            onPointerUp={commitBitrate}
            onKeyUp={commitBitrate}
            onBlur={commitBitrate}
            className="h-8 accent-brand-secondary"
          />
          <p className="text-[12px] text-muted">
            Higher looks sharper and needs a faster connection, and the stream steps down when the network can't keep
            up.
          </p>
        </Row>
      )}
    </div>
  )
}
