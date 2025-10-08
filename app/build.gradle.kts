plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.edgeviewer.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.edgeviewer.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0"

        vectorDrawables.useSupportLibrary = true

        // Pass optional web server URL into BuildConfig
        val webServerUrl = (project.findProperty("web.server.url") as String?) ?: ""
        buildConfigField("String", "WEB_SERVER_URL", "\"${webServerUrl}\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }

    buildFeatures { buildConfig = true }

    packaging {
        jniLibs { useLegacyPackaging = true }
        resources.excludes += setOf("META-INF/LICENSE*", "META-INF/DEPENDENCIES")
    }

    externalNativeBuild {
        cmake {
            path = file("${rootDir}/jni/CMakeLists.txt")
            // version can be overridden by Android Studio
            val opencvDir = project.findProperty("opencv.dir") as String?
            // Kotlin DSL: use the arguments list rather than Groovy-style function
            val cmakeArgs = mutableListOf("-DANDROID_STL=c++_shared")
            if (!opencvDir.isNullOrBlank()) {
                cmakeArgs += "-DOpenCV_DIR=${opencvDir}"
            } else {
                println("WARNING: 'opencv.dir' not set. Set it in gradle.properties -> opencv.dir=")
            }
            arguments += cmakeArgs
        }
    }

    ndkVersion = providers.gradleProperty("android.ndkVersion").orNull
}

dependencies {
    implementation(project(":gl"))

    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.constraintlayout:constraintlayout:2.1.4")

    // Tiny embedded HTTP server for web "poll" mode
    implementation("org.nanohttpd:nanohttpd:2.3.1")
}
