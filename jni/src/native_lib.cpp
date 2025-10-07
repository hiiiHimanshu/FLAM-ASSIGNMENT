#include <jni.h>

extern "C" JNIEXPORT jstring JNICALL
Java_com_edgeviewer_app_NativeBridge_nativeVersion(
        JNIEnv* env,
        jclass) {
    return env->NewStringUTF("edgeproc-1.0");
}

