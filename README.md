# 🎥 Edge Viewer - Real-time Computer Vision

A cutting-edge computer vision application featuring real-time Canny edge detection across multiple platforms. Experience live camera processing at up to 60 FPS with advanced algorithms.

## 🚀 Quick Start

### Web Application

```bash
cd web
npm install
npm run build && npm run build-server
npm start
```

**Available Endpoints:**
- `http://localhost:8080` - **Modern React UI** with Framer Motion animations
- `http://localhost:8080?mode=poll` - Simple polling viewer for Android streams  
- `http://localhost:8080/mac` - Mac camera with basic edge detection
- `http://localhost:8080/mac-opencv` - Mac camera with OpenCV.js (recommended)

### Android Application

**Prerequisites:**
1. Ensure `opencv.dir` in `gradle.properties` points to OpenCV SDK's `sdk/native/jni`
2. Sync Gradle project
3. Run on Android device

**For web polling mode:**
```bash
adb reverse tcp:8081 tcp:8081
```

Minimal, real-time edge detection pipeline:
- Android Camera2 preview on `TextureView`
- Frames sent to native C++ via JNI; processed with OpenCV (Canny / Grayscale)
- Processed output rendered via OpenGL ES 2.0 (texture) on `GLSurfaceView`
- Simple TypeScript web page shows a static processed frame + stats

## Project Layout
- `app` — Android app (Kotlin) for camera + UI + JNI glue
- `jni` — C++ sources and CMake that link against OpenCV
- `gl` — Android library module with GLSurfaceView renderer and shaders
- `web` — Minimal TypeScript viewer (builds to `dist/`)

## Requirements
- Android Studio (Giraffe/Koala or newer)
- Android SDK + NDK installed
- OpenCV Android SDK (4.x)
  - Download from https://opencv.org/releases/
  - Extract and note the native CMake config path: `OpenCV-android-sdk/sdk/native/jni`

## Quick Start (Android)
1. Clone this repo.
2. Set the OpenCV path in `gradle.properties`:
   - `opencv.dir=/absolute/path/to/OpenCV-android-sdk/sdk/native/jni`
3. Open the project in Android Studio.
4. Build and run on a physical device (camera permission required).

If CMake fails to find OpenCV, double‑check `opencv.dir`.

## Controls
- Toggle “Edge” in the top bar to switch:
  - ON: Canny edge map (grayscale)
  - OFF: Plain grayscale
- FPS counter updates once per second (approximate, based on processed frames).

## Implementation Notes
- Camera input: `TextureView` + Camera2 preview stream.
- Frame grab: periodic `getBitmap()` from `TextureView` to obtain ARGB_8888 frames.
  - This is simple but CPU‑heavy; sufficient for 10–15 FPS on modern devices.
  - For higher throughput, switch to `ImageReader` (YUV_420_888) and pass planes to JNI.
- JNI processing: `jni/src/bitmap_processing.cpp`
  - Converts RGBA → Gray, runs Canny (thresholds 80/150), returns RGBA output.
  - Uses `AndroidBitmap_*` to access bitmap pixels.
- OpenGL rendering: `gl` module
  - Fullscreen quad with a single texture sample; uploads processed `Bitmap` via `GLUtils.tex(Sub)Image2D`.

## Web Viewer + Live Bridge
- Location: `web/`
- Install deps and build: `npm install && npm run build`
- Start server: `npm start` (serves `index.html` and hosts a WebSocket on `/ws`)
- Open http://localhost:8080 in your browser to see live frames.

### Extras (macOS camera tests)
- Local camera via browser (no Android required):
  - http://localhost:8080/mac — Simple `getUserMedia` page
  - http://localhost:8080/mac-opencv — `getUserMedia` + OpenCV.js demo
- These pages help validate your browser + permissions quickly.

### Send frames from Android
1. Ensure your dev machine and device are on the same LAN.
2. Find your machine IP (e.g., `192.168.1.10`).
3. Set in `gradle.properties`:
   - `web.server.url=http://192.168.1.10:8080`
4. Build + run the app. The app posts JPEG frames to `POST /frame` roughly 2 FPS. The server broadcasts to browser clients via WebSocket.

## Known Trade‑offs / Next Steps
- `TextureView.getBitmap()` is simple but not the most efficient. Using `ImageReader` and direct ByteBuffer to JNI would reduce copies and improve FPS.
- OpenGL uploads a full bitmap per frame; using PBOs or external textures could further optimize.
- You can extend shaders to implement grayscale/invert in GL as a bonus.
- Included: tiny HTTP/WS bridge in `web/src/server.ts` for live frames.

## ADB Helper
- Use `./setup_adb.sh` to set up/restart adb reverse for poll mode:
  - `./setup_adb.sh` will run `adb reverse tcp:8081 tcp:8081`

## Architecture Summary
- Kotlin (UI + Camera): `app/`
- JNI Bridge: `app/src/main/java/com/edgeviewer/app/NativeBridge.kt`
- C++ (OpenCV): `jni/src/*.cpp` via `jni/CMakeLists.txt`
- GL Renderer: `gl/src/main/java/com/edgeviewer/gl/*`
- Web: `web/`

## Build Tips
- If you have multiple ABIs in your OpenCV SDK, ensure they match your device ABI (e.g., `arm64-v8a`).
- If you hit packaging conflicts with C++ runtime, keep only one STL (this project uses `c++_shared`).

## Git Usage (Submission)
- Commit logically: scaffold → renderer → JNI → camera → web → docs.
- Push to a public repo (or private with access granted) and include screenshots/GIF in this README.

## Screenshots
- Add your device screenshots here once you run it.

---
MIT‑style educational sample. For assessment only.
