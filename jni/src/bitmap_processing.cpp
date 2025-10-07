#include <jni.h>
#include <android/bitmap.h>
#include <opencv2/core.hpp>
#include <opencv2/imgproc.hpp>
#include <android/log.h>

#define LOG_TAG "edgeproc"
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

using namespace cv;

static bool process_rgba_bitmap(JNIEnv* env, jobject inBitmap, jobject outBitmap, bool doEdge) {
    AndroidBitmapInfo inInfo{};
    AndroidBitmapInfo outInfo{};
    if (AndroidBitmap_getInfo(env, inBitmap, &inInfo) != ANDROID_BITMAP_RESULT_SUCCESS) return false;
    if (AndroidBitmap_getInfo(env, outBitmap, &outInfo) != ANDROID_BITMAP_RESULT_SUCCESS) return false;
    if (inInfo.width != outInfo.width || inInfo.height != outInfo.height) return false;
    if (inInfo.format != ANDROID_BITMAP_FORMAT_RGBA_8888 || outInfo.format != ANDROID_BITMAP_FORMAT_RGBA_8888) return false;

    void* inPixels = nullptr;
    void* outPixels = nullptr;
    if (AndroidBitmap_lockPixels(env, inBitmap, &inPixels) != ANDROID_BITMAP_RESULT_SUCCESS) return false;
    if (AndroidBitmap_lockPixels(env, outBitmap, &outPixels) != ANDROID_BITMAP_RESULT_SUCCESS) {
        AndroidBitmap_unlockPixels(env, inBitmap);
        return false;
    }

    Mat src(inInfo.height, inInfo.width, CV_8UC4, inPixels);
    Mat dst(outInfo.height, outInfo.width, CV_8UC4, outPixels);

    try {
        Mat gray;
        cvtColor(src, gray, COLOR_RGBA2GRAY);
        if (doEdge) {
            Mat edges;
            Canny(gray, edges, 80, 150);
            cvtColor(edges, dst, COLOR_GRAY2RGBA);
        } else {
            cvtColor(gray, dst, COLOR_GRAY2RGBA);
        }
    } catch (const std::exception& e) {
        LOGE("OpenCV exception: %s", e.what());
        AndroidBitmap_unlockPixels(env, outBitmap);
        AndroidBitmap_unlockPixels(env, inBitmap);
        return false;
    }

    AndroidBitmap_unlockPixels(env, outBitmap);
    AndroidBitmap_unlockPixels(env, inBitmap);
    return true;
}

extern "C" JNIEXPORT jboolean JNICALL
Java_com_edgeviewer_app_NativeBridge_processFrame(
        JNIEnv* env,
        jclass,
        jobject inBitmap,
        jobject outBitmap,
        jboolean doEdge) {
    return process_rgba_bitmap(env, inBitmap, outBitmap, doEdge == JNI_TRUE) ? JNI_TRUE : JNI_FALSE;
}

