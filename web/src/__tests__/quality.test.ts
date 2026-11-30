import {describe, expect, it} from "vitest"

import {DEFAULT_QUALITY, parseQuality, resizedEnough, streamPrefs, videoLongEdge} from "@/quality"

describe("stream prefs", () => {
  it("asks for the video area's size at the phone's defaults", () => {
    expect(streamPrefs(DEFAULT_QUALITY, 2560, false)).toEqual({maxLongEdge: 2560, fps: 60, cursor: false})
  })

  it("adds a fixed resolution and a bitrate cap in bits per second", () => {
    expect(streamPrefs({resolution: 1280, fps: 30, bitrateAuto: false, bitrateMbps: 12}, 1146, true)).toEqual({
      maxLongEdge: 1146,
      resolution: 1280,
      fps: 30,
      cursor: true,
      bitrate: 12_000_000,
    })
  })

  it("leaves out maxLongEdge before the video area has a size", () => {
    expect(streamPrefs({resolution: null, fps: 120, bitrateAuto: false, bitrateMbps: 1}, null, true)).toEqual({
      fps: 120,
      cursor: true,
      bitrate: 1_000_000,
    })
  })

  it("measures the long edge in device pixels", () => {
    expect(videoLongEdge(1280, 653, 2)).toBe(2560)
    expect(videoLongEdge(390, 763.5, 3)).toBe(2291)
    expect(videoLongEdge(0, 0, 2)).toBeNull()
  })
})

describe("resize threshold", () => {
  it("re-sends only after a change of more than 5%", () => {
    expect(resizedEnough(1280, 1300)).toBe(false)
    expect(resizedEnough(1280, 1344)).toBe(false)
    expect(resizedEnough(1280, 1345)).toBe(true)
    expect(resizedEnough(1280, 1216)).toBe(false)
    expect(resizedEnough(1280, 1215)).toBe(true)
    expect(resizedEnough(2560, 1280)).toBe(true)
    expect(resizedEnough(null, 1280)).toBe(true)
    expect(resizedEnough(1280, null)).toBe(false)
  })
})

describe("saved settings", () => {
  it("starts at Auto, 60 fps and automatic bitrate with an 8 Mbps cap", () => {
    expect(parseQuality(null)).toEqual({resolution: null, fps: 60, bitrateAuto: true, bitrateMbps: 8})
  })

  it("reads back what was saved", () => {
    expect(parseQuality('{"resolution":1920,"fps":15,"bitrateAuto":false,"bitrateMbps":25}')).toEqual({
      resolution: 1920,
      fps: 15,
      bitrateAuto: false,
      bitrateMbps: 25,
    })
  })

  it("replaces values the menus don't offer with the defaults", () => {
    expect(parseQuality('{"resolution":1000,"fps":24,"bitrateAuto":"no","bitrateMbps":40}')).toEqual({
      resolution: null,
      fps: 60,
      bitrateAuto: true,
      bitrateMbps: 8,
    })
    expect(parseQuality("not json")).toEqual({resolution: null, fps: 60, bitrateAuto: true, bitrateMbps: 8})
    expect(parseQuality("[1]")).toEqual({resolution: null, fps: 60, bitrateAuto: true, bitrateMbps: 8})
  })
})
