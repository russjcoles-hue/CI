plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "uk.russ.cigame"
    compileSdk = 34

    defaultConfig {
        applicationId = "uk.russ.cigame"
        minSdk = 29
        targetSdk = 34
        // The build passes these in: the version is the newest entry in the game's patch notes plus the build number,
        // e.g. 0.4.7. The app offers an update whenever a release's version is newer than its own.
        versionCode = ((project.findProperty("appCode") as String?) ?: "1").toInt()
        versionName = (project.findProperty("appVersion") as String?) ?: "0.0.1"
    }

    // Fixed signing key so each new build installs over the last one.
    signingConfigs {
        getByName("debug") {
            storeFile = rootProject.file("ci-game.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core:1.13.1")
    implementation("androidx.webkit:webkit:1.11.0")
}
