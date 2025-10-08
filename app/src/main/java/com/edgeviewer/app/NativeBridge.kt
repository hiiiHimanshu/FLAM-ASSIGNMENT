package com.edgeviewer.app

import android.graphics.Bitmap

object NativeBridge {
    init {
        try {
            System.loadLibrary("edgeproc")
        } catch (t: Throwable) {
            // Library load failure will be apparent when natives are called
        }
    }

    @JvmStatic external fun nativeVersion(): String

    /**
     * Process a frame using native OpenCV code.
     * Both bitmaps must be ARGB_8888, same size.
     * @return true if processed successfully.
     */
    @JvmStatic external fun processFrame(inBitmap: Bitmap, outBitmap: Bitmap, doEdge: Boolean): Boolean
}
