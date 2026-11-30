import {remote, type HardwareMouseEvent} from "@tetramote/remote"
import {act, renderHook} from "@testing-library/react-native"

import {useHardwareMouse} from "@/components/session/useHardwareMouse"
import type {ZoomControls} from "@/components/session/useInputGesture"
import {hardwareMouse} from "@/services/hardwareMouse"
import {sendInput} from "@/services/remote"
import {useSessionStore} from "@/stores/session"
import {useSettingsStore, type PointerMode} from "@/stores/settings"

jest.mock("@/services/remote", () => ({sendInput: jest.fn()}))

let mouseEvent: (event: HardwareMouseEvent) => void
let mouseConnected: (event: {connected: boolean}) => void

function zoomControls(zoom: number): ZoomControls {
  const box = {width: 400, height: 250}
  return {
    zoom: {value: zoom},
    offsetX: {value: 0},
    offsetY: {value: 0},
    view: {value: {frame: box, container: box}},
    pointer: {value: {x: 0.5, y: 0.5}},
  } as unknown as ZoomControls
}

async function session(mode: PointerMode, controls: ZoomControls) {
  useSettingsStore.getState().setSetting("pointer_mode", mode)
  useSettingsStore.getState().setSetting("trackpad_speed", "normal")
  useSessionStore.getState().applyHostMessage({
    t: "video",
    codec: "h264",
    width: 3200,
    height: 2000,
    pointWidth: 1600,
    pointHeight: 1000,
    displayId: 1,
  })
  jest.mocked(remote.addListener).mockImplementation(((name: string, listener: never) => {
    if (name === "onMouse") mouseEvent = listener
    if (name === "onMouseConnected") mouseConnected = listener
    return {remove: jest.fn()}
  }) as typeof remote.addListener)
  remote.setHardwareMouse = jest.fn()
  return renderHook(() => useHardwareMouse(controls))
}

function sent() {
  return jest.mocked(sendInput).mock.calls.map(([events]) => events)
}

describe("useHardwareMouse", () => {
  beforeEach(() => jest.mocked(sendInput).mockClear())

  it("sends motion, buttons and scroll as they are with a relative pointer", async () => {
    const {unmount} = await session("relative", zoomControls(1))
    mouseEvent({type: "move", dx: 5, dy: 3})
    mouseEvent({type: "button", button: 1, down: true})
    mouseEvent({type: "button", button: 1, down: false})
    mouseEvent({type: "scroll", dx: 0.5, dy: 1})
    expect(sent()).toEqual([
      [{kind: "move", dx: 5, dy: 3}],
      [{kind: "button", button: 1, down: true, clicks: 1}],
      [{kind: "button", button: 1, down: false, clicks: 1}],
      [{kind: "scroll", dx: -24, dy: -48, phase: 0}],
    ])
    await act(async () => unmount())
  })

  it("moves the phone's own pointer and presses where it is with an absolute pointer", async () => {
    const controls = zoomControls(1)
    const {unmount} = await session("absolute", controls)
    mouseEvent({type: "move", dx: 160, dy: -50})
    mouseEvent({type: "button", button: 0, down: true})
    expect(controls.pointer.value).toEqual({x: 0.6, y: 0.45})
    expect(sent()).toEqual([
      [{kind: "moveTo", x: 0.6, y: 0.45}],
      [
        {kind: "moveTo", x: 0.6, y: 0.45},
        {kind: "button", button: 0, down: true, clicks: 1},
      ],
    ])
    mouseConnected({connected: false})
    await act(async () => unmount())
  })

  it("pans a zoomed view to keep the pointer in sight", async () => {
    const controls = zoomControls(2)
    const {unmount} = await session("absolute", controls)
    mouseEvent({type: "move", dx: 400, dy: 0})
    expect(controls.pointer.value).toEqual({x: 0.75, y: 0.5})
    expect(controls.offsetX.value).toBe(-32)
    await act(async () => unmount())
  })

  it("releases a held button when the mouse goes away, and claims its touches only while connected", async () => {
    const {unmount} = await session("relative", zoomControls(1))
    mouseConnected({connected: true})
    expect(hardwareMouse.ownsTouch(true, Date.now())).toBe(true)
    mouseEvent({type: "button", button: 0, down: true})
    mouseConnected({connected: false})
    expect(sent()).toEqual([
      [{kind: "button", button: 0, down: true, clicks: 1}],
      [{kind: "button", button: 0, down: false, clicks: 1}],
    ])
    expect(hardwareMouse.ownsTouch(true, Date.now())).toBe(false)
    await act(async () => unmount())
  })
})
