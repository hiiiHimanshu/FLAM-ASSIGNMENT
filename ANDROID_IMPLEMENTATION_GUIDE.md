# Android App Implementation Guide

## Problem
The web viewer shows "FPS: 0 | Resolution: 0x0" because there's no live data connection between the Android app and web viewer.

## Solution: HTTP Server + Polling Architecture

### 1. Android Side: Add NanoHTTPD Server

#### A. Add NanoHTTPD Dependency
Add to `app/build.gradle.kts`:
```kotlin
dependencies {
    implementation("org.nanohttpd:nanohttpd:2.3.1")
    // ... existing dependencies
}
```

#### B. Stats Data Class
Add this to your main activity or a dedicated file:
```kotlin
data class Stats(var fps: Double = 0.0, var width: Int = 0, var height: Int = 0)

@Volatile private var latestStats = Stats()
@Volatile private var latestJpeg: ByteArray? = null

private var frameCount = 0
private var lastTs = System.nanoTime()
```

#### C. Update Frame Processing
In your frame processing function (where you call OpenCV):
```kotlin
fun onProcessedFrame(matBgra: Mat) {
    // matBgra is your OpenCV-processed frame (BGRA)
    latestStats.width = matBgra.cols()
    latestStats.height = matBgra.rows()

    frameCount++
    val now = System.nanoTime()
    val elapsed = (now - lastTs) / 1e9
    if (elapsed >= 1.0) {
        latestStats.fps = frameCount / elapsed
        frameCount = 0
        lastTs = now
    }

    // Encode JPEG (fast, small) for web viewer
    val matBgr = Mat()
    Imgproc.cvtColor(matBgra, matBgr, Imgproc.COLOR_BGRA2BGR)
    val buf = MatOfByte()
    Imgcodecs.imencode(".jpg", matBgr, buf, MatOfInt(Imgcodecs.IMWRITE_JPEG_QUALITY, 80))
    latestJpeg = buf.toArray()
    matBgr.release()
    buf.release()
}
```

#### D. HTTP Server Implementation
Add this class:
```kotlin
import fi.iki.elonen.NanoHTTPD
import java.io.ByteArrayInputStream

class TinyServer(port: Int = 8081) : NanoHTTPD(port) {
    override fun serve(session: IHTTPSession): Response {
        return when (session.uri) {
            "/stats" -> {
                val json = """{"fps":${latestStats.fps},"width":${latestStats.width},"height":${latestStats.height}}"""
                val response = newFixedLengthResponse(Response.Status.OK, "application/json", json)
                response.addHeader("Access-Control-Allow-Origin", "*")
                response
            }
            "/frame.jpg" -> {
                val bytes = latestJpeg
                if (bytes == null) {
                    newFixedLengthResponse(Response.Status.NO_CONTENT, "text/plain", "")
                } else {
                    val response = newFixedLengthResponse(Response.Status.OK, "image/jpeg", ByteArrayInputStream(bytes), bytes.size.toLong())
                    response.addHeader("Access-Control-Allow-Origin", "*")
                    response
                }
            }
            else -> newFixedLengthResponse(Response.Status.NOT_FOUND, "text/plain", "404")
        }
    }
}
```

#### E. Start Server in MainActivity
In your `onCreate()` method:
```kotlin
private lateinit var server: TinyServer

override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    
    // ... existing setup code
    
    // Start HTTP server
    server = TinyServer(8081).apply { 
        start(NanoHTTPD.SOCKET_READ_TIMEOUT, false)
        Log.d("TinyServer", "HTTP server started on port 8081")
    }
}

override fun onDestroy() {
    super.onDestroy()
    server.stop()
}
```

#### F. Fix Camera Resolution Issue
In your camera setup code:
```kotlin
// In onSurfaceTextureAvailable or when you know the chosen preview size:
val size = chosenPreviewSize // from Camera2 output configuration (e.g., Size(1280, 720))
textureView.surfaceTexture?.setDefaultBufferSize(size.width, size.height)
```

### 2. ADB Port Forwarding
On your development machine, run:
```bash
adb reverse tcp:8081 tcp:8081
```
This makes the Android app's port 8081 accessible at localhost:8081 on your computer.

### 3. Web Side (Already Implemented)
The web viewer now polls:
- `http://localhost:8081/stats` for FPS and resolution
- `http://localhost:8081/frame.jpg` for the latest processed frame

### 4. Testing Checklist

#### Quick Test Commands:
```bash
# 1. Test stats endpoint
curl http://localhost:8081/stats
# Should return: {"fps":12.5,"width":1280,"height":720}

# 2. Test frame endpoint  
curl -I http://localhost:8081/frame.jpg
# Should return: HTTP/1.1 200 OK, Content-Type: image/jpeg

# 3. Open web viewer
open http://localhost:8080
```

#### Common Issues:

**0×0 resolution:**
- Check `setDefaultBufferSize(w,h)` is called on SurfaceTexture
- Ensure your Mat is valid before encoding

**FPS stays 0:**
- Verify `onProcessedFrame()` is being called
- Check frame counter logic

**Web viewer shows errors:**
- Confirm `adb reverse tcp:8081 tcp:8081` was run
- Check Android app logs for HTTP server startup
- Verify Android app has network permissions in manifest

**CORS errors:**
- Ensure `Access-Control-Allow-Origin: *` headers are added (already included above)

### 5. Performance Notes
- JPEG quality 80 gives good balance of size vs quality
- Polling every 300ms gives smooth viewing without overwhelming the connection
- Consider reusing buffers if you need to optimize further

### 6. Android Manifest Permissions
Ensure these permissions are in `AndroidManifest.xml`:
```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.INTERNET" />
```