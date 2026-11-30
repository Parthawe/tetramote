import {HardwareMouse, mouseScroll} from "@/services/hardwareMouse"

describe("HardwareMouse", () => {
  it("moves a Mac point per count, times the trackpad speed", () => {
    const mouse = new HardwareMouse()
    expect(mouse.move(10, -4, "normal")).toEqual({dx: 10, dy: -4})
    expect(mouse.move(10, -4, "fast")).toEqual({dx: 16, dy: -6.4})
    expect(mouse.move(10, -4, "slow")).toEqual({dx: 6, dy: -2.4})
  })

  it("counts presses close in time and place up to a triple click, and releases with the press's count", () => {
    const mouse = new HardwareMouse()
    expect(mouse.button(0, true, 0)).toEqual({kind: "button", button: 0, down: true, clicks: 1})
    expect(mouse.button(0, false, 80)).toEqual({kind: "button", button: 0, down: false, clicks: 1})
    mouse.move(5, 5, "normal")
    expect(mouse.button(0, true, 200)).toEqual({kind: "button", button: 0, down: true, clicks: 2})
    expect(mouse.button(0, false, 280)).toEqual({kind: "button", button: 0, down: false, clicks: 2})
    expect(mouse.button(0, true, 400)).toEqual({kind: "button", button: 0, down: true, clicks: 3})
    expect(mouse.button(0, false, 480)).toEqual({kind: "button", button: 0, down: false, clicks: 3})
    expect(mouse.button(0, true, 2000)).toEqual({kind: "button", button: 0, down: true, clicks: 1})
  })

  it("starts a new count after the pointer travels or another button is pressed", () => {
    const mouse = new HardwareMouse()
    mouse.button(0, true, 0)
    mouse.button(0, false, 50)
    mouse.move(30, 0, "normal")
    expect(mouse.button(0, true, 100)).toEqual({kind: "button", button: 0, down: true, clicks: 1})
    mouse.button(0, false, 150)
    expect(mouse.button(1, true, 200)).toEqual({kind: "button", button: 1, down: true, clicks: 1})
    mouse.button(1, false, 250)
    expect(mouse.button(0, true, 300)).toEqual({kind: "button", button: 0, down: true, clicks: 1})
  })

  it("drops a press of a held button and a release of one that isn't held", () => {
    const mouse = new HardwareMouse()
    expect(mouse.button(0, false, 0)).toBeNull()
    expect(mouse.button(0, true, 10)).toEqual({kind: "button", button: 0, down: true, clicks: 1})
    expect(mouse.button(0, true, 12)).toBeNull()
    expect(mouse.button(0, false, 60)).toEqual({kind: "button", button: 0, down: false, clicks: 1})
    expect(mouse.button(0, false, 62)).toBeNull()
    expect(mouse.button(0, true, 200)).toEqual({kind: "button", button: 0, down: true, clicks: 2})
  })

  it("releases every held button once", () => {
    const mouse = new HardwareMouse()
    mouse.button(0, true, 0)
    mouse.button(0, false, 50)
    mouse.button(0, true, 100)
    mouse.button(2, true, 120)
    expect(mouse.release()).toEqual([
      {kind: "button", button: 0, down: false, clicks: 2},
      {kind: "button", button: 2, down: false, clicks: 1},
    ])
    expect(mouse.release()).toEqual([])
  })

  it("claims touches only while connected: pointer touches, and any while a button is held or for 500 ms after", () => {
    const mouse = new HardwareMouse()
    expect(mouse.ownsTouch(true, 0)).toBe(false)
    mouse.connected = true
    expect(mouse.ownsTouch(true, 0)).toBe(true)
    expect(mouse.ownsTouch(false, 0)).toBe(false)
    mouse.button(0, true, 1000)
    expect(mouse.ownsTouch(false, 5000)).toBe(true)
    mouse.button(0, false, 6000)
    expect(mouse.ownsTouch(false, 6450)).toBe(true)
    expect(mouse.ownsTouch(false, 6550)).toBe(false)
  })
})

describe("mouseScroll", () => {
  it("scrolls 48 points a notch, the opposite way to finger travel", () => {
    expect(mouseScroll(1, 2)).toEqual({kind: "scroll", dx: -48, dy: -96, phase: 0})
    expect(mouseScroll(-0.5, 0.25)).toEqual({kind: "scroll", dx: 24, dy: -12, phase: 0})
  })
})
