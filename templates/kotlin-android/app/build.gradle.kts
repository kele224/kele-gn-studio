// {{APP_NAME}} — {{SIGNATURE}}
plugins {
    id("com.android.application") version "8.4.0"
    id("org.jetbrains.kotlin.android") version "1.9.24"
}

android {
    namespace = "{{APP_ID}}"
    compileSdk = 34

    defaultConfig {
        applicationId = "{{APP_ID}}"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.0")
}
