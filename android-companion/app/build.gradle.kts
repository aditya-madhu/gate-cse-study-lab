plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
if(file("google-services.json").exists()) apply(plugin="com.google.gms.google-services")
android {
 namespace="com.gatestudylab.companion"
 compileSdk=35
 defaultConfig { applicationId="com.gatestudylab.companion"; minSdk=26; targetSdk=34; versionCode=2; versionName="1.1" }
 compileOptions { sourceCompatibility=JavaVersion.VERSION_17; targetCompatibility=JavaVersion.VERSION_17 }
 kotlinOptions { jvmTarget="17" }
}
dependencies {
 implementation(platform("com.google.firebase:firebase-bom:33.12.0"))
 implementation("com.google.firebase:firebase-auth")
 implementation("com.google.firebase:firebase-firestore")
 implementation("androidx.credentials:credentials:1.3.0")
 implementation("androidx.credentials:credentials-play-services-auth:1.3.0")
 implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
 implementation("androidx.activity:activity-ktx:1.10.1")
 implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
 implementation("androidx.work:work-runtime-ktx:2.10.0")
 implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.9.0")
 testImplementation("junit:junit:4.13.2")
}
