import {describe, expect, it} from "vitest"

import type {RemotePointer} from "@/ipc"
import {pointerCursor} from "@/viewer/cursor"

const ARROW_112x160 = "iVBORw0KGgoAAAANSUhEUgAAAHAAAACgCAYAAAA="
const HAND_80x80 = "iVBORw0KGgoAAAANSUhEUgAAAFAAAABQCAYAAAA="
const HUGE_516x516 = "iVBORw0KGgoAAAANSUhEUgAAAgQAAAIECAYAAAA="

const arrow: RemotePointer = {png: ARROW_112x160, width: 28, height: 40, hotX: 5, hotY: 5.5}
const all = () => true

describe("pointerCursor", () => {
  it("shows the pointer's image at its point size with its hotspot", () => {
    expect(pointerCursor(arrow, false, all)).toBe(
      `image-set(url("data:image/png;base64,${ARROW_112x160}") 4x) 5 6, default`,
    )
    expect(pointerCursor({png: HAND_80x80, width: 32, height: 32, hotX: 12, hotY: 8}, false, all)).toBe(
      `image-set(url("data:image/png;base64,${HAND_80x80}") 2.5x) 12 8, default`,
    )
  })

  it("falls back to the prefixed image-set, then to the default arrow", () => {
    const webkitOnly = (cursor: string) => cursor.startsWith("-webkit-")
    expect(pointerCursor(arrow, false, webkitOnly)).toBe(
      `-webkit-image-set(url("data:image/png;base64,${ARROW_112x160}") 4x) 5 6, default`,
    )
    expect(pointerCursor(arrow, false, () => false)).toBe("default")
  })

  it("hides the cursor when the local pointer is hidden, and shows an arrow before any pointer arrives", () => {
    expect(pointerCursor(arrow, true, all)).toBe("none")
    expect(pointerCursor(null, false, all)).toBe("default")
  })

  it("keeps the hotspot inside the image", () => {
    expect(pointerCursor({...arrow, hotX: -3, hotY: 90}, false, all)).toBe(
      `image-set(url("data:image/png;base64,${ARROW_112x160}") 4x) 0 39, default`,
    )
  })

  it("uses the default arrow for images over 128 CSS px", () => {
    expect(pointerCursor({png: HUGE_516x516, width: 129, height: 129, hotX: 0, hotY: 0}, false, all)).toBe("default")
    expect(pointerCursor({png: HUGE_516x516, width: 129, height: 20, hotX: 0, hotY: 0}, false, all)).toBe("default")
    expect(pointerCursor({png: HUGE_516x516, width: 128, height: 128, hotX: 0, hotY: 0}, false, all)).toBe(
      `image-set(url("data:image/png;base64,${HUGE_516x516}") 4.03125x) 0 0, default`,
    )
  })

  it("uses the default arrow for anything that isn't a PNG", () => {
    expect(pointerCursor({...arrow, png: "aGVsbG8gd29ybGQsIHRoaXMgaXMgbm90IGEgUE5HIGF0IGFsbA=="}, false, all)).toBe(
      "default",
    )
    expect(pointerCursor({...arrow, png: `${ARROW_112x160}") 1x) 0 0, url("x`}, false, all)).toBe("default")
    expect(pointerCursor({...arrow, png: ""}, false, all)).toBe("default")
    expect(pointerCursor({...arrow, width: 0}, false, all)).toBe("default")
  })
})
