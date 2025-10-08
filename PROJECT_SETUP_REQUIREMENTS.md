# 📋 Complete Project Setup Requirements Checklist

## 🔧 Development Environment Requirements

### 📱 Android Development
- [ ] **Android Studio** (Giraffe/Koala or newer)
  - Download from: https://developer.android.com/studio
  - Required for building Android project
- [ ] **Android SDK** (API level 24-34)
  - Install via Android Studio SDK Manager
  - Target SDK: API 34, Min SDK: API 24
- [ ] **Android NDK** (for C++ compilation)
  - Install via Android Studio SDK Manager
  - Required for OpenCV native code
- [ ] **CMake** (for native builds)
  - Install via Android Studio SDK Manager
  - Required for JNI compilation

### 🎯 OpenCV Setup (CRITICAL)
- [ ] **OpenCV Android SDK** (4.x)
  - Download from: https://opencv.org/releases/
  - Extract to accessible location
  - **MUST UPDATE**: `gradle.properties` with path:
    ```properties
    opencv.dir=/absolute/path/to/OpenCV-android-sdk/sdk/native/jni
    ```

### 🌐 Web Development
- [ ] **Node.js** (v18+) ✅ ALREADY INSTALLED
  - Current version: v23.9.0
- [ ] **npm** (comes with Node.js) ✅ ALREADY INSTALLED
- [ ] **TypeScript** ✅ ALREADY INSTALLED
  - Installed via npm in web directory

### ☕ Java Development
- [ ] **Java JDK** (17+) ✅ ALREADY INSTALLED
  - Current version: Java 24.0.2
  - Required for Android builds

## 📱 Hardware Requirements

### Device Requirements
- [ ] **Physical Android Device** (API 24+)
  - Camera required (not emulator)
  - USB debugging enabled
  - Developer options enabled
- [ ] **USB Cable** for device connection
- [ ] **Computer with USB ports**

## 🔌 VS Code Extensions (Recommended)

### Android Development
- [ ] **Android iOS Emulator** (by DiemasMichiels)
  - Extension ID: `diemas-michiels.emulate`
- [ ] **Kotlin Language** (by fwcd)
  - Extension ID: `fwcd.kotlin`
- [ ] **Gradle Language Support** (by naco-siren)
  - Extension ID: `naco-siren.gradle-language`

### C++ Development
- [ ] **C/C++** (by Microsoft)
  - Extension ID: `ms-vscode.cpptools`
- [ ] **CMake Tools** (by Microsoft)
  - Extension ID: `ms-vscode.cmake-tools`

### Web Development
- [ ] **TypeScript and JavaScript** ✅ ALREADY AVAILABLE
  - Built into VS Code
- [ ] **Live Server** (by Ritwick Dey)
  - Extension ID: `ritwickdey.liveserver`
  - For web development testing

### Git & Version Control
- [ ] **GitLens** (by GitKraken)
  - Extension ID: `eamodio.gitlens`
- [ ] **Git Graph** (by mhutchie)
  - Extension ID: `mhutchie.git-graph`

## 🛠️ Build Tools & Dependencies

### Gradle Dependencies ✅ ALREADY CONFIGURED
- [x] NanoHTTPD server library
- [x] AndroidX libraries
- [x] OpenGL ES support

### NPM Dependencies ✅ ALREADY INSTALLED
- [x] TypeScript compiler
- [x] Express.js server
- [x] WebSocket support

## 🔗 Network Setup

### ADB Configuration
- [ ] **ADB (Android Debug Bridge)**
  - Comes with Android SDK
  - Must be in PATH or use Android Studio terminal
- [ ] **Port Forwarding Setup**
  ```bash
  adb reverse tcp:8081 tcp:8081
  ```

### Firewall Configuration
- [ ] **Allow port 8080** (Web server)
- [ ] **Allow port 8081** (Android HTTP server)

## 📂 File System Permissions

### Directory Access
- [ ] **Read/Write access** to project directory
- [ ] **OpenCV SDK path** must be accessible
- [ ] **Android SDK path** configured

## 🧪 Testing Requirements

### Basic Functionality Test
- [ ] Camera permission granted on device
- [ ] Web server accessible at http://localhost:8080
- [ ] Android HTTP server responding at http://localhost:8081/stats
- [ ] Frame processing working (edge detection toggle)

## ⚡ Quick Setup Commands

### 1. OpenCV Configuration
```bash
# Download OpenCV Android SDK first, then:
echo "opencv.dir=/path/to/OpenCV-android-sdk/sdk/native/jni" >> gradle.properties
```

### 2. Web Server Setup
```bash
cd web
npm install  # ✅ Already done
npm run build  # ✅ Already done
npm start
```

### 3. Android Setup
```bash
# Open in Android Studio
# Build project
# Connect device
adb reverse tcp:8081 tcp:8081
# Run app
```

### 4. VS Code Extensions (Optional but Recommended)
```bash
code --install-extension ms-vscode.cpptools
code --install-extension fwcd.kotlin
code --install-extension diemas-michiels.emulate
```

## 🚨 Known Issues & Solutions

### OpenCV Not Found
**Problem**: CMake can't find OpenCV
**Solution**: Ensure `opencv.dir` in `gradle.properties` points to correct path

### Camera Permission Denied
**Problem**: App crashes on camera access
**Solution**: Grant camera permission in device settings

### Web Server Connection Refused
**Problem**: localhost:8080 not accessible
**Solution**: Ensure web server is running (`npm start`)

### ADB Device Not Found
**Problem**: Android device not detected
**Solution**: Enable USB debugging, accept computer authorization

## ✅ Final Verification Checklist

- [ ] OpenCV path configured in gradle.properties
- [ ] Android Studio can build project without errors
- [ ] Physical device connected and authorized
- [ ] Web server running on port 8080
- [ ] ADB port forwarding configured
- [ ] Camera permission granted on device
- [ ] All npm dependencies installed

## 🎯 Success Indicators

When everything is set up correctly, you should see:
1. ✅ Android app launches with camera preview
2. ✅ Edge detection toggle works
3. ✅ FPS counter updates in real-time
4. ✅ Web viewer shows live stats and frames
5. ✅ No compilation errors in Android Studio
6. ✅ TypeScript builds without errors

---

**🔥 The only critical missing piece is OpenCV Android SDK configuration!**