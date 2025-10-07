package com.edgeviewer.app

import android.graphics.Bitmap

object NativeBridge {
    init {
        System.loadLibrary("edgeproc")
    }

    @JvmStatic external fun nativeVersion(): String
    @JvmStatic external fun processFrame(inBitmap: Bitmap, outBitmap: Bitmap, edge: Boolean): Boolean
}
