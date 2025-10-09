# 🎥 Edge Viewer – Real-time Computer Vision

A minimal Android + OpenCV + OpenGL ES pipeline with a companion TypeScript web viewer. Camera frames are processed in native C++ and rendered in real time on device, while a lightweight web app displays sample outputs and live stats.

## Screenshots or GIF of the working app
##Sample(with Button to toggle between:
Raw camera feed
Edge-detected output)
<img width="2970" height="1772" alt="image" src="https://github.com/user-attachments/assets/d08abfeb-c4b0-4fc2-a7cf-9ee2d9498eea" />
<img width="2970" height="1772" alt="image" src="https://github.com/user-attachments/assets/dd163f4e-fe8b-4b82-87a7-b75eab676536" />

# Sample screenshots
<img width="3420" height="2214" alt="image" src="https://github.com/user-attachments/assets/4f7dab93-8b5a-4fea-837c-dfd8388eb850" />
<img width="3420" height="2214" alt="image" src="https://github.com/user-attachments/assets/f24676a1-1a51-4bd8-b731-bfb5956f4bae" />


## ✅ Features Implemented

**Android**
- Camera2 preview on `TextureView` with continuous capture.
- JNI bridge to native C++ running OpenCV Canny edge detection or grayscale conversion (`NativeBridge.processFrame`).
- OpenGL ES 2.0 renderer (`gl` module) that streams processed frames to a fullscreen texture.
- UI toggles to switch between raw and edge-processed output plus on-screen FPS counter.
- Embedded NanoHTTPD server that exposes `/stats` and `/frame.jpg` for the web client or polling tools.

**Web**
- TypeScript viewer (`web/index.html` + `src/index.ts`) that polls the Android device or receives frames through WebSocket.
- DOM overlay for live FPS and resolution readouts.
- Buildable via `npm install && npm run build`, producing deployable assets in `dist/`.

Bonus touches include optional WebSocket broadcasting, a raw/edge toggle, and `setup_adb.sh` to quickly reverse ports for local testing.



| Scenario | Preview |
| --- | --- |
| Android device sending frames, web viewer polling | `docs/screenshots/web-viewer-edge-1.png` |
| Edge toggle comparison | `docs/screenshots/web-viewer-edge-2.png` |

> Replace the placeholder paths with your actual image filenames before publishing.

## ⚙ Setup & Dependencies

### Android prerequisites
1. Install Android Studio (Giraffe/Koala or newer) with SDK 34, build tools, and the **NDK**.
2. Download the OpenCV Android SDK (4.x) from [opencv.org/releases](https://opencv.org/releases/) and extract it.
3. In the project root create/update `gradle.properties` with the absolute path to the OpenCV native directory:
   ```
   opencv.dir=/absolute/path/to/OpenCV-android-sdk/sdk/native/jni
   ```
4. (Optional) When sending frames to the local web server, set the host machine URL:
   ```
   web.server.url=http://192.168.1.10:8080
   ```
5. Sync Gradle, connect a physical Android device, and run the `app` module. Use `adb reverse tcp:8081 tcp:8081` (or `./setup_adb.sh`) so the device can reach the desktop web server during local testing.

### Web viewer
```bash
cd web
npm install
npm run build        # compile both client and server TypeScript
npm start            # node dist/server.js (serves http://localhost:8080)
```

Available endpoints:
- `http://localhost:8080/` – simple polling viewer (query `?mode=ws` for WebSocket mode).
- `http://localhost:8080/mac` and `/mac-opencv` – optional browser demos for laptop cameras.

The Android app posts JPEG frames to `POST /frame` and uses `/stats` for FPS metadata; the server re-broadcasts frames over WebSocket and serves cached JPEGs at `/frame.jpg`.

## 🧠 Architecture Overview

**Frame flow**
1. **Capture** – `MainActivity` configures Camera2 with a `TextureView` preview and an `ImageReader` (`YUV_420_888`) listener.
2. **Conversion** – Each `ImageReader` frame is converted to ARGB in Kotlin (`app/util/Yuv.kt`) and written into an input `Bitmap`.
3. **Native processing** – `NativeBridge.processFrame` hands the bitmap pair to C++ (`jni/src/bitmap_processing.cpp`) where OpenCV performs grayscale or Canny edge detection.
4. **Rendering** – The processed bitmap is uploaded to an OpenGL texture via the `gl` module (`EdgeRenderer`) and displayed in real time on a `GLSurfaceView`.
5. **Bridge to web** – The Android side exposes FPS + JPEG endpoints through `TinyServer`, while an optional HTTP POST sends base64 frames to the Node/TypeScript server (`web/src/server.ts`). The web client renders frames and overlays stats, demonstrating native-to-web integration.

**Modules**
- `/app` – Kotlin UI, Camera2 pipeline, JNI glue, embedded HTTP server.
- `/jni` – CMake project producing `libedgeproc.so`, containing all OpenCV logic.
- `/gl` – Reusable OpenGL ES 2.0 renderer and shader helpers.
- `/web` – TypeScript client + Express/WS server for viewing and testing frames.

## 🚀 Quick Start (summary)

| Target | Command |
| --- | --- |
| Android app | Open in Android Studio → set `opencv.dir` → run on device |
| Web viewer | `cd web && npm install && npm run build && npm start` |
| Polling bridge | Ensure `adb reverse tcp:8081 tcp:8081` is active |

## Known Trade-offs / Next Steps
- `ImageReader` → bitmap conversion is CPU-bound but adequate for the 10–15 FPS target; migrating to direct YUV buffers in C++ would improve throughput.
- OpenGL uploads a full bitmap each frame; advanced optimization (PBOs/external textures) left out for clarity.
- Extend `EdgeRenderer` shaders to add invert/grayscale variations or implement additional web diagnostics as future work.

## Git Workflow
- Keep commits focused (camera scaffold → JNI → GL → web → docs).
- Push to a public or shareable private repo with screenshots included for the assessment reviewers.

---
MIT-style educational sample. For assessment only.
