package com.edgeviewer.app

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.SurfaceTexture
import android.hardware.camera2.*
import android.media.ImageFormat
import android.media.ImageReader
import android.os.*
import android.util.Log
import android.util.Size
import android.view.Surface
import android.view.TextureView
import android.widget.Switch
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.edgeviewer.app.ui.GLPreviewView
import java.io.ByteArrayOutputStream
import java.lang.Integer.max
import java.lang.Integer.min
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.abs

class MainActivity : ComponentActivity() {
    private lateinit var textureView: TextureView
    private lateinit var glView: GLPreviewView
    private lateinit var txtFps: TextView
    private lateinit var switchEdge: Switch
    private lateinit var switchRaw: Switch
    private lateinit var switchGlGray: Switch
    private lateinit var switchInvert: Switch

    private var cameraDevice: CameraDevice? = null
    private var captureSession: CameraCaptureSession? = null
    private var previewSize: Size = Size(1280, 720)
    private val cameraExecutor = HandlerThread("camera-bg").apply { start() }
    private val cameraHandler = Handler(cameraExecutor.looper)

    private var imageReader: ImageReader? = null
    private var inBitmap: Bitmap? = null
    private var outBitmap: Bitmap? = null
    private var argbBuffer: IntArray? = null

    private val edgeEnabled = AtomicBoolean(true)
    private val rawEnabled = AtomicBoolean(false)

    // Stats for HTTP server
    data class Stats(var fps: Double = 0.0, var width: Int = 0, var height: Int = 0)
    @Volatile private var latestStats = Stats()
    @Volatile private var latestJpeg: ByteArray? = null
    private var frameCount = 0
    private var lastFpsTs = System.nanoTime()
    private var server: com.edgeviewer.app.net.TinyServer? = null

    // Optional: post frames to local web server if configured
    private val webServerUrl: String = BuildConfig.WEB_SERVER_URL ?: ""

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        textureView = findViewById(R.id.textureCamera)
        glView = findViewById(R.id.glView)
        txtFps = findViewById(R.id.txtFps)
        switchEdge = findViewById(R.id.switchEdge)
        switchRaw = findViewById(R.id.switchRaw)
        switchGlGray = findViewById(R.id.switchGlGray)
        switchInvert = findViewById(R.id.switchInvert)

        textureView.surfaceTextureListener = object : TextureView.SurfaceTextureListener {
            override fun onSurfaceTextureAvailable(surface: SurfaceTexture, width: Int, height: Int) {
                openCamera()
            }
            override fun onSurfaceTextureSizeChanged(surface: SurfaceTexture, width: Int, height: Int) { }
            override fun onSurfaceTextureDestroyed(surface: SurfaceTexture): Boolean { closeCamera(); return true }
            override fun onSurfaceTextureUpdated(surface: SurfaceTexture) { }
        }

        // Cache toggles off UI thread
        switchEdge.setOnCheckedChangeListener { _, isChecked -> edgeEnabled.set(isChecked) }
        edgeEnabled.set(switchEdge.isChecked)
        switchRaw.setOnCheckedChangeListener { _, isChecked -> rawEnabled.set(isChecked) }
        rawEnabled.set(switchRaw.isChecked)
        val effectListener = { _: Any, _: Boolean -> updateEffectMode() }
        switchGlGray.setOnCheckedChangeListener(effectListener)
        switchInvert.setOnCheckedChangeListener(effectListener)
        updateEffectMode()

        if (hasCameraPermission()) {
            if (textureView.isAvailable) openCamera()
        } else {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.CAMERA), REQ_CAMERA)
        }

        // Start embedded HTTP server (poll mode)
        server = com.edgeviewer.app.net.TinyServer(
            8081,
            getStatsJson = {
                val s = latestStats
                "{" + "\"fps\":${s.fps},\"width\":${s.width},\"height\":${s.height}}"
            },
            getJpegBytes = { latestJpeg }
        ).also {
            try { it.start(fi.iki.elonen.NanoHTTPD.SOCKET_READ_TIMEOUT, false) } catch (_: Exception) {}
        }
    }
    private fun updateEffectMode() {
        val gray = switchGlGray.isChecked
        val inv = switchInvert.isChecked
        val mode = when {
            gray && inv -> 3
            gray -> 1
            inv -> 2
            else -> 0
        }
        glView.setEffectMode(mode)
    }

    override fun onDestroy() {
        super.onDestroy()
        try { server?.stop() } catch (_: Throwable) {}
        closeCamera()
        cameraExecutor.quitSafely()
    }

    private fun hasCameraPermission(): Boolean =
        ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQ_CAMERA && grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) {
            if (textureView.isAvailable) openCamera()
        }
    }

    private fun openCamera() {
        val mgr = getSystemService(Context.CAMERA_SERVICE) as CameraManager
        val cameraId = mgr.cameraIdList.firstOrNull { id ->
            val chars = mgr.getCameraCharacteristics(id)
            chars.get(CameraCharacteristics.LENS_FACING) == CameraCharacteristics.LENS_FACING_BACK
        } ?: mgr.cameraIdList.first()

        val characteristics = mgr.getCameraCharacteristics(cameraId)
        val map = characteristics.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP)
        val choices = map?.getOutputSizes(SurfaceTexture::class.java) ?: arrayOf(Size(1280, 720))
        previewSize = chooseOptimalSize(choices.toList(), 1280, 720)

        textureView.surfaceTexture?.setDefaultBufferSize(previewSize.width, previewSize.height)

        if (!hasCameraPermission()) return
        mgr.openCamera(cameraId, object : CameraDevice.StateCallback() {
            override fun onOpened(device: CameraDevice) {
                cameraDevice = device
                startPreview()
            }
            override fun onDisconnected(device: CameraDevice) { device.close(); cameraDevice = null }
            override fun onError(device: CameraDevice, error: Int) { Log.e(TAG, "Camera error: $error"); device.close(); cameraDevice = null }
        }, cameraHandler)
    }

    private fun startPreview() {
        val device = cameraDevice ?: return
        val surfaceTexture = textureView.surfaceTexture ?: return
        surfaceTexture.setDefaultBufferSize(previewSize.width, previewSize.height)
        val surface = Surface(surfaceTexture)

        // ImageReader for YUV frames
        imageReader?.close()
        imageReader = ImageReader.newInstance(previewSize.width, previewSize.height, ImageFormat.YUV_420_888, 2).apply {
            setOnImageAvailableListener({ reader ->
                val image = reader.acquireLatestImage() ?: return@setOnImageAvailableListener
                try {
                    val w = image.width
                    val h = image.height
                    var argb = argbBuffer
                    if (argb == null || argb.size != w * h) {
                        argb = IntArray(w * h)
                        argbBuffer = argb
                    }
                    com.edgeviewer.app.util.Yuv.yuv420ToArgb8888(image, argb)

                    // Ensure bitmaps match
                    var inBmp = inBitmap
                    var outBmp = outBitmap
                    if (inBmp == null || inBmp.width != w || inBmp.height != h) {
                        inBmp?.recycle(); outBmp?.recycle()
                        inBmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
                        outBmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
                        inBitmap = inBmp
                        outBitmap = outBmp
                    }
                    inBmp!!.setPixels(argb, 0, w, 0, 0, w, h)

                    if (rawEnabled.get()) {
                        // Show raw camera frame without JNI processing
                        glView.setFrame(inBmp.copy(inBmp.config, false))

                        // Update stats/FPS
                        frameCount++
                        val now = System.nanoTime()
                        val elapsed = (now - lastFpsTs) / 1e9
                        if (elapsed >= 1.0) {
                            val fps = frameCount / elapsed
                            frameCount = 0
                            lastFpsTs = now
                            latestStats = latestStats.copy(fps = fps, width = w, height = h)
                            runOnUiThread { txtFps.text = "FPS: ${"%.1f".format(fps)}" }
                        } else {
                            latestStats = latestStats.copy(width = w, height = h)
                        }

                        // Prepare JPEG for poll endpoint
                        try {
                            val baos = ByteArrayOutputStream()
                            inBmp.compress(Bitmap.CompressFormat.JPEG, 80, baos)
                            latestJpeg = baos.toByteArray()
                        } catch (_: Throwable) {}

                        if (webServerUrl.isNotBlank()) {
                            sendFrameToWeb(inBmp)
                        }
                    } else {
                        val ok = NativeBridge.processFrame(inBmp, outBmp!!, edgeEnabled.get())
                        if (ok) {
                            glView.setFrame(outBmp.copy(outBmp.config, false))

                            // Update stats/FPS
                            frameCount++
                            val now = System.nanoTime()
                            val elapsed = (now - lastFpsTs) / 1e9
                            if (elapsed >= 1.0) {
                                val fps = frameCount / elapsed
                                frameCount = 0
                                lastFpsTs = now
                                latestStats = latestStats.copy(fps = fps, width = w, height = h)
                                runOnUiThread { txtFps.text = "FPS: ${"%.1f".format(fps)}" }
                            } else {
                                latestStats = latestStats.copy(width = w, height = h)
                            }

                            // Prepare JPEG for poll endpoint
                            try {
                                val baos = ByteArrayOutputStream()
                                outBmp.compress(Bitmap.CompressFormat.JPEG, 80, baos)
                                latestJpeg = baos.toByteArray()
                            } catch (_: Throwable) {}

                            if (webServerUrl.isNotBlank()) {
                                sendFrameToWeb(outBmp)
                            }
                        }
                    }
                } catch (t: Throwable) {
                    Log.e(TAG, "Frame processing error", t)
                } finally {
                    try { image.close() } catch (_: Throwable) {}
                }
            }, cameraHandler)
        }

        val requestBuilder = device.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW).apply {
            addTarget(surface)
            imageReader?.surface?.let { addTarget(it) }
            set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_PICTURE)
            set(CaptureRequest.CONTROL_AE_MODE, CaptureRequest.CONTROL_AE_MODE_ON)
        }

        val targets = mutableListOf(surface)
        imageReader?.surface?.let { targets.add(it) }
        device.createCaptureSession(targets, object : CameraCaptureSession.StateCallback() {
            override fun onConfigured(session: CameraCaptureSession) {
                captureSession = session
                session.setRepeatingRequest(requestBuilder.build(), null, cameraHandler)
            }
            override fun onConfigureFailed(session: CameraCaptureSession) {
                Log.e(TAG, "Capture session config failed")
            }
        }, cameraHandler)
    }

    private fun sendFrameToWeb(bmp: Bitmap) {
        try {
            val baos = ByteArrayOutputStream()
            bmp.compress(Bitmap.CompressFormat.JPEG, 80, baos)
            val bytes = baos.toByteArray()
            val b64 = android.util.Base64.encodeToString(bytes, android.util.Base64.NO_WRAP)
            val json = "{" +
                    "\"image\":\"data:image/jpeg;base64,$b64\"," +
                    "\"w\":${bmp.width},\"h\":${bmp.height}}"

            val url = URL("$webServerUrl/frame")
            (url.openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                connectTimeout = 1000
                readTimeout = 1000
                doOutput = true
                setRequestProperty("Content-Type", "application/json")
                outputStream.use { it.write(json.toByteArray()) }
                // Read response to actually send request
                inputStream.buffered().use { it.readBytes() }
                disconnect()
            }
        } catch (t: Throwable) {
            // Ignore network errors to avoid impacting local rendering
        }
    }

    private fun closeCamera() {
        try { captureSession?.close() } catch (_: Throwable) {}
        try { cameraDevice?.close() } catch (_: Throwable) {}
        try { imageReader?.close() } catch (_: Throwable) {}
        captureSession = null
        cameraDevice = null
        imageReader = null
    }

    private fun chooseOptimalSize(choices: List<Size>, reqW: Int, reqH: Int): Size {
        if (choices.isEmpty()) return Size(reqW, reqH)
        val targetArea = reqW * reqH
        var best = choices.first()
        var bestScore = Int.MAX_VALUE
        for (s in choices) {
            val area = s.width * s.height
            val score = abs(area - targetArea)
            if (score < bestScore) { bestScore = score; best = s }
        }
        // Clamp to sane bounds
        val w = min(max(best.width, 640), 1920)
        val h = min(max(best.height, 480), 1080)
        return Size(w, h)
    }

    companion object {
        private const val TAG = "MainActivity"
        private const val REQ_CAMERA = 100
    }
}
