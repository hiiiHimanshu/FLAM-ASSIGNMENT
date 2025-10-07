package com.edgeviewer.app.ui

import android.content.Context
import android.graphics.Bitmap
import android.opengl.GLSurfaceView
import android.util.AttributeSet
import com.edgeviewer.gl.EdgeRenderer

class GLPreviewView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null
) : GLSurfaceView(context, attrs) {
    private val renderer = EdgeRenderer()

    init {
        setEGLContextClientVersion(2)
        setRenderer(renderer)
        renderMode = RENDERMODE_WHEN_DIRTY
    }

    fun setFrameBitmap(bmp: Bitmap) {
        renderer.setFrame(bmp)
        requestRender()
    }
}

