package com.edgeviewer.app.util

import android.media.Image
import kotlin.math.max

object Yuv {
    /**
     * Convert a YUV_420_888 Image to ARGB8888 int array.
     * out must be at least width*height in length.
     */
    fun yuv420ToArgb8888(image: Image, out: IntArray) {
        val w = image.width
        val h = image.height
        val yPlane = image.planes[0]
        val uPlane = image.planes[1]
        val vPlane = image.planes[2]

        val yRowStride = yPlane.rowStride
        val yPixelStride = yPlane.pixelStride
        val uRowStride = uPlane.rowStride
        val uPixelStride = uPlane.pixelStride
        val vRowStride = vPlane.rowStride
        val vPixelStride = vPlane.pixelStride

        val yBuf = yPlane.buffer
        val uBuf = uPlane.buffer
        val vBuf = vPlane.buffer

        var outIndex = 0
        for (y in 0 until h) {
            val yBase = yRowStride * y
            val uvRow = (y shr 1)
            val uBase = uRowStride * uvRow
            val vBase = vRowStride * uvRow
            for (x in 0 until w) {
                val yIndex = yBase + x * yPixelStride
                val uvCol = (x shr 1)
                val uIndex = uBase + uvCol * uPixelStride
                val vIndex = vBase + uvCol * vPixelStride

                val Y = (yBuf.get(yIndex).toInt() and 0xFF)
                val U = (uBuf.get(uIndex).toInt() and 0xFF) - 128
                val V = (vBuf.get(vIndex).toInt() and 0xFF) - 128

                // YUV to RGB conversion
                var r = (Y + 1.370705f * V).toInt()
                var g = (Y - 0.337633f * U - 0.698001f * V).toInt()
                var b = (Y + 1.732446f * U).toInt()

                if (r < 0) r = 0 else if (r > 255) r = 255
                if (g < 0) g = 0 else if (g > 255) g = 255
                if (b < 0) b = 0 else if (b > 255) b = 255

                out[outIndex++] = -0x1000000 or (r shl 16) or (g shl 8) or b
            }
        }
    }
}

