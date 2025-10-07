package com.edgeviewer.app

import android.Manifest
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.HandlerThread
import android.view.TextureView
import android.widget.Switch
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.edgeviewer.app.camera.CameraController
import com.edgeviewer.app.ui.GLPreviewView

class MainActivity : AppCompatActivity() {
    private lateinit var textureView: TextureView
    private lateinit var glView: GLPreviewView
    private lateinit var txtFps: TextView
    private lateinit var switchEdge: Switch

    private var cameraController: CameraController? = null

    private var grabThread: HandlerThread? = null
    private var grabHandler: Handler? = null

    private var lastFpsTimestamp = 0L
    private var framesInSecond = 0

    private var doEdge = true
    private var lastWebPushTs = 0L

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        textureView = findViewById(R.id.textureCamera)
        glView = findViewById(R.id.glView)
        txtFps = findViewById(R.id.txtFps)
        switchEdge = findViewById(R.id.switchEdge)

        switchEdge.setOnCheckedChangeListener { _, isChecked -> doEdge = isChecked }

        if (!hasCameraPermission()) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.CAMERA), 100)
        }

        title = "Edge Viewer (${NativeBridge.nativeVersion()})"
    }

    override fun onResume() {
        super.onResume()
        if (hasCameraPermission()) startCamera()
        startGrabLoop()
    }

    override fun onPause() {
        super.onPause()
        stopGrabLoop()
        cameraController?.stop()
    }

    private fun hasCameraPermission(): Boolean {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
    }

    private fun startCamera() {
        cameraController = CameraController(this, textureView)
        cameraController?.start()
    }

    private fun startGrabLoop() {
        grabThread = HandlerThread("FrameGrab").also { it.start() }
        grabHandler = Handler(grabThread!!.looper)
        lastFpsTimestamp = System.currentTimeMillis()
        framesInSecond = 0
        scheduleNextGrab()
    }

    private fun stopGrabLoop() {
        grabHandler?.removeCallbacksAndMessages(null)
        grabThread?.quitSafely()
        try { grabThread?.join() } catch (_: InterruptedException) {}
        grabHandler = null
        grabThread = null
    }

    private fun scheduleNextGrab() {
        grabHandler?.postDelayed({
            if (!isFinishing) {
                grabFrame()
                scheduleNextGrab()
            }
        }, 16L) // ~60Hz request; actual rate will depend on processing speed
    }

    private fun grabFrame() {
        val w = textureView.width
        val h = textureView.height
        if (w <= 0 || h <= 0 || !textureView.isAvailable) return

        // Grab a bitmap from the TextureView (camera preview)
        val inBitmap = if (Build.VERSION.SDK_INT >= 26) {
            textureView.bitmap
        } else {
            Bitmap.createBitmap(textureView.width, textureView.height, Bitmap.Config.ARGB_8888).also { bmp ->
                textureView.getBitmap(bmp)
            }
        } ?: return

        val outBitmap = Bitmap.createBitmap(inBitmap.width, inBitmap.height, Bitmap.Config.ARGB_8888)
        val ok = NativeBridge.processFrame(inBitmap, outBitmap, doEdge)
        inBitmap.recycle()
        if (!ok) {
            outBitmap.recycle()
            return
        }

        // Optionally push to web server (rate-limited)
        maybePushToWeb(outBitmap)

        // Deliver to GL for rendering (GL thread will recycle the bitmap)
        glView.queueEvent { glView.setFrameBitmap(outBitmap) }

        // Update FPS
        updateFps()
    }

    private fun updateFps() {
        framesInSecond++
        val now = System.currentTimeMillis()
        if (now - lastFpsTimestamp >= 1000) {
            val fps = framesInSecond
            framesInSecond = 0
            lastFpsTimestamp = now
            runOnUiThread { txtFps.text = "FPS: $fps" }
        }
    }

    private fun maybePushToWeb(bmp: Bitmap) {
        val server = BuildConfig.WEB_SERVER_URL
        if (server.isNullOrBlank()) return
        val now = System.currentTimeMillis()
        if (now - lastWebPushTs < 500) return // ~2 FPS to web
        lastWebPushTs = now

        // Off main thread: compress and POST JSON { image: dataUrl, w, h }
        grabHandler?.post {
            try {
                val baos = java.io.ByteArrayOutputStream()
                bmp.compress(Bitmap.CompressFormat.JPEG, 70, baos)
                val base64 = android.util.Base64.encodeToString(baos.toByteArray(), android.util.Base64.NO_WRAP)
                val dataUrl = "data:image/jpeg;base64,$base64"
                postJson("$server/frame", "{" +
                        "\"image\":\"" + dataUrl + "\"," +
                        "\"w\":" + bmp.width + "," +
                        "\"h\":" + bmp.height +
                        "}")
            } catch (_: Exception) {
            }
        }
    }

    private fun postJson(urlStr: String, body: String) {
        try {
            val url = java.net.URL(urlStr)
            val conn = (url.openConnection() as java.net.HttpURLConnection).apply {
                requestMethod = "POST"
                connectTimeout = 1500
                readTimeout = 1500
                doOutput = true
                setRequestProperty("Content-Type", "application/json")
            }
            conn.outputStream.use { os ->
                os.write(body.toByteArray(Charsets.UTF_8))
            }
            conn.inputStream.use { _ -> }
            conn.disconnect()
        } catch (_: Exception) {
            // ignore network errors in demo
        }
    }
}
