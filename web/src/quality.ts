export interface StreamQuality {
  resolution: number | null
  fps: number
  bitrateAuto: boolean
  bitrateMbps: number
}

export interface StreamPrefs {
  maxLongEdge?: number
  resolution?: number
  fps: number
  cursor: boolean
  bitrate?: number
}

export const RESOLUTIONS: {value: number | null; label: string}[] = [
  {value: null, label: "Auto"},
  {value: 640, label: "360p"},
  {value: 854, label: "480p"},
  {value: 1280, label: "720p"},
  {value: 1920, label: "1080p"},
  {value: 2560, label: "1440p"},
]
export const FRAME_RATES = [5, 15, 30, 60, 120]
export const MIN_MBPS = 1
export const MAX_MBPS = 25
export const DEFAULT_QUALITY: StreamQuality = {resolution: null, fps: 60, bitrateAuto: true, bitrateMbps: 8}
export const RESIZE_SETTLE_MS = 600

const STORAGE_KEY = "tetramote.streamQuality"

export function streamPrefs(quality: StreamQuality, maxLongEdge: number | null, cursor: boolean): StreamPrefs {
  return {
    ...(maxLongEdge === null ? {} : {maxLongEdge}),
    ...(quality.resolution === null ? {} : {resolution: quality.resolution}),
    fps: quality.fps,
    cursor,
    ...(quality.bitrateAuto ? {} : {bitrate: quality.bitrateMbps * 1_000_000}),
  }
}

export function videoLongEdge(width: number, height: number, pixelRatio: number): number | null {
  const edge = Math.round(Math.max(width, height) * pixelRatio)
  return edge > 0 ? edge : null
}

export function resizedEnough(sent: number | null, now: number | null): boolean {
  if (now === null) return false
  if (sent === null) return true
  return Math.abs(now - sent) * 20 > sent
}

export function parseQuality(text: string | null): StreamQuality {
  let raw: Record<string, unknown> = {}
  try {
    const parsed: unknown = JSON.parse(text ?? "{}")
    if (parsed && typeof parsed === "object") raw = parsed as Record<string, unknown>
  } catch {
    return DEFAULT_QUALITY
  }
  const resolution = RESOLUTIONS.find((r) => r.value === raw.resolution)
  const mbps = raw.bitrateMbps
  return {
    resolution: resolution ? resolution.value : DEFAULT_QUALITY.resolution,
    fps: FRAME_RATES.includes(raw.fps as number) ? (raw.fps as number) : DEFAULT_QUALITY.fps,
    bitrateAuto: typeof raw.bitrateAuto === "boolean" ? raw.bitrateAuto : DEFAULT_QUALITY.bitrateAuto,
    bitrateMbps:
      Number.isInteger(mbps) && (mbps as number) >= MIN_MBPS && (mbps as number) <= MAX_MBPS
        ? (mbps as number)
        : DEFAULT_QUALITY.bitrateMbps,
  }
}

export function loadQuality(): StreamQuality {
  return parseQuality(localStorage.getItem(STORAGE_KEY))
}

export function saveQuality(quality: StreamQuality) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(quality))
}
