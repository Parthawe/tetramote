package com.tetramote.remote

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class TouchpadGesturesTest {
    private val pad = TouchpadGestures()

    private fun at(vararg fingers: Pair<Int, Point>) = mapOf(*fingers)

    private fun assertMove(dx: Double, dy: Double, actual: List<MouseInput>) {
        val move = actual.single() as MouseInput.Move
        assertEquals(dx, move.dx, 1e-9)
        assertEquals(dy, move.dy, 1e-9)
    }

    private fun assertScroll(dx: Double, dy: Double, actual: List<MouseInput>) {
        val scroll = actual.single() as MouseInput.Scroll
        assertEquals(dx, scroll.dx, 1e-9)
        assertEquals(dy, scroll.dy, 1e-9)
    }

    @Test
    fun aSlowFingerMovesAboutThreePixelsPerMillimetre() {
        pad.touch(0, at(0 to Point(10.0, 10.0)))
        assertMove(0.0, -3.05, pad.touch(1000, at(0 to Point(10.0, 9.0))))
    }

    @Test
    fun aFastFingerIsCappedAtFifteenPixelsPerMillimetre() {
        pad.touch(0, at(0 to Point(10.0, 10.0)))
        assertMove(150.0, 0.0, pad.touch(10, at(0 to Point(20.0, 10.0))))
    }

    @Test
    fun twoFingersPushedUpScrollTowardTheEndOfTheDocument() {
        pad.touch(0, at(0 to Point(10.0, 30.0)))
        pad.touch(20, at(0 to Point(10.0, 30.0), 1 to Point(30.0, 30.0)))
        assertScroll(0.0, 2.0, pad.touch(300, at(0 to Point(10.0, 22.0), 1 to Point(30.0, 22.0))))
    }

    @Test
    fun twoFingersPushedLeftScrollTowardTheRight() {
        pad.touch(0, at(0 to Point(10.0, 30.0), 1 to Point(30.0, 30.0)))
        assertScroll(1.0, 0.0, pad.touch(300, at(0 to Point(6.0, 30.0), 1 to Point(26.0, 30.0))))
    }

    @Test
    fun theFingerLeftAfterAScrollDoesNotMoveThePointer() {
        pad.touch(0, at(0 to Point(10.0, 30.0), 1 to Point(30.0, 30.0)))
        pad.touch(300, at(0 to Point(10.0, 22.0), 1 to Point(30.0, 22.0)))
        pad.touch(310, at(0 to Point(10.0, 22.0)))
        assertEquals(emptyList<MouseInput>(), pad.touch(400, at(0 to Point(15.0, 22.0))))
    }

    @Test
    fun quickTapsClickWithOneTwoOrThreeFingers() {
        val fingers = listOf(0 to Point(10.0, 10.0), 1 to Point(30.0, 10.0), 2 to Point(50.0, 10.0))
        for (count in 1..3) {
            val start = count * 1000L
            pad.touch(start, at(*fingers.take(count).toTypedArray()))
            val out = pad.touch(start + 150, emptyMap())
            assertEquals(listOf(MouseInput.Button(count - 1, true), MouseInput.Button(count - 1, false)), out)
        }
    }

    @Test
    fun aLongOrMovingTouchIsNotATap() {
        pad.touch(0, at(0 to Point(10.0, 10.0)))
        assertEquals(emptyList<MouseInput>(), pad.touch(250, emptyMap()))

        pad.touch(1000, at(0 to Point(10.0, 10.0)))
        pad.touch(1050, at(0 to Point(13.0, 10.0)))
        assertTrue(pad.touch(1100, emptyMap()).none { it is MouseInput.Button })
    }

    @Test
    fun aCancelledTouchIsNotATap() {
        pad.touch(0, at(0 to Point(10.0, 10.0)))
        pad.cancel()
        assertEquals(emptyList<MouseInput>(), pad.touch(100, emptyMap()))
    }

    @Test
    fun aPhysicalClickWithTwoFingersIsARightClickAndIsNotAlsoATap() {
        pad.touch(0, at(0 to Point(10.0, 10.0), 1 to Point(30.0, 10.0)))
        assertEquals(MouseInput.Button(1, true), pad.press(0))
        assertEquals(MouseInput.Button(1, false), pad.release(0))
        assertEquals(emptyList<MouseInput>(), pad.touch(100, emptyMap()))
    }

    @Test
    fun aPhysicalClickWithOneFingerIsALeftClick() {
        pad.touch(0, at(0 to Point(10.0, 10.0)))
        assertEquals(MouseInput.Button(0, true), pad.press(0))
        assertEquals(MouseInput.Button(0, false), pad.release(0))
    }

    @Test
    fun draggingWithTheButtonHeldMovesThePointerPastARestingThumb() {
        pad.touch(0, at(0 to Point(10.0, 60.0)))
        pad.press(0)
        pad.touch(10, at(0 to Point(10.0, 60.0), 1 to Point(40.0, 20.0)))
        assertMove(3.05, 0.0, pad.touch(1010, at(0 to Point(10.0, 60.0), 1 to Point(41.0, 20.0))))
    }
}
