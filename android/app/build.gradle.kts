plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val keystoreFilePath = System.getenv("KEYSTORE_FILE")
val hasReleaseSigning = !keystoreFilePath.isNullOrBlank() && file(keystoreFilePath).exists()

android {
    namespace = "online.qiutao20.bus2"
    compileSdk = 34

    defaultConfig {
        applicationId = "online.qiutao20.bus2"
        minSdk = 24
        targetSdk = 34
        versionCode = 2
        versionName = "1.1.0"

        buildConfigField("String", "REMOTE_BASE_URL", "\"https://bus2.qiutao20.online/\"")
        buildConfigField("String", "CAMPUS_REMOTE_BASE_URL", "\"https://nudtbus.online/\"")
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = file(keystoreFilePath!!)
                storePassword = System.getenv("KEYSTORE_PASSWORD") ?: ""
                keyAlias = System.getenv("KEY_ALIAS") ?: ""
                keyPassword = System.getenv("KEY_PASSWORD") ?: ""
            }
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ""
        }
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = if (hasReleaseSigning) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        buildConfig = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
