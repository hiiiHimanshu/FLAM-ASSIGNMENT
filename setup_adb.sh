#!/bin/bash
# ADB Setup Script for Edge Viewer Project

# Dynamically discover ADB path
ADB_PATH=""

# Check common locations for ADB
POSSIBLE_PATHS=(
    "$HOME/Library/Android/sdk/platform-tools/adb"
    "$ANDROID_HOME/platform-tools/adb"
    "$ANDROID_SDK_ROOT/platform-tools/adb"
    "/usr/local/bin/adb"
    "/opt/homebrew/bin/adb"
)

echo "🔧 Edge Viewer - ADB Setup Script"
echo "=================================="
echo "🔍 Searching for ADB installation..."

for path in "${POSSIBLE_PATHS[@]}"; do
    if [ -f "$path" ]; then
        ADB_PATH="$path"
        echo "✅ Found ADB at: $ADB_PATH"
        break
    fi
done

# Fallback to system PATH
if [ -z "$ADB_PATH" ]; then
    if command -v adb &> /dev/null; then
        ADB_PATH="adb"
        echo "✅ Found ADB in system PATH"
    else
        echo "❌ ADB not found! Please install Android SDK Platform Tools"
        echo "   Download from: https://developer.android.com/studio/releases/platform-tools"
        exit 1
    fi
fi

# Add platform-tools to PATH for this session if found in Android SDK
SDK_PLATFORM_TOOLS=$(dirname "$ADB_PATH")
if [[ "$SDK_PLATFORM_TOOLS" == *"platform-tools" ]]; then
    export PATH="$PATH:$SDK_PLATFORM_TOOLS"
    echo "📝 Added to PATH: $SDK_PLATFORM_TOOLS"
fi

echo "📱 Checking for connected devices..."
$ADB_PATH devices

echo ""
echo "🔌 Setting up port forwarding..."
if $ADB_PATH reverse tcp:8081 tcp:8081; then
    echo "✅ Port forwarding established: Device:8081 → Host:8081"
    echo ""
    echo "🎯 Ready to test!"
    echo "1. Launch the Android Edge Viewer app"
    echo "2. Open http://localhost:8080 in your browser"
    echo "3. You should see live camera feed with edge detection!"
    echo ""
    echo "📊 Test endpoints:"
    echo "   • Stats: curl http://localhost:8081/stats"
    echo "   • Frame: curl -I http://localhost:8081/frame.jpg"
else
    echo "❌ Port forwarding failed!"
    echo ""
    echo "🔍 Troubleshooting:"
    echo "1. Make sure your Android device is connected via USB"
    echo "2. Enable 'USB Debugging' in Developer Options"
    echo "3. Accept the computer authorization prompt on your device"
    echo "4. Try running: $ADB_PATH devices"
    echo ""
    echo "📱 If no devices shown:"
    echo "   • Check USB cable connection"
    echo "   • Enable Developer Options: Settings → About → Tap Build Number 7 times"
    echo "   • Enable USB Debugging: Developer Options → USB Debugging"
    echo "   • Select 'File Transfer' mode when connecting USB"
fi