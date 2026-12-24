import com.android.apksig.ApkSigner
import com.android.build.api.artifact.SingleArtifact
import java.security.KeyStore
import java.security.PrivateKey
import java.security.cert.X509Certificate

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val buildNumber = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()

android {
    namespace = "app.bazaarshell"
    compileSdk = 35

    defaultConfig {
        applicationId = "app.bazaarshell"
        minSdk = 26
        targetSdk = 35
        versionCode = buildNumber
        versionName = "0.1.$buildNumber-alpha"
    }

    // One fixed key, so a new build installs over the old one and keeps your login. It lives in the
    // repository's secrets. Without it, as in a fork, the build is signed with a throwaway key.
    val signingKey = System.getenv("SIGNING_KEY_FILE")
    signingConfigs {
        if (signingKey != null) create("release") {
            storeFile = file(signingKey)
            storeType = "PKCS12"
            storePassword = System.getenv("SIGNING_PASSWORD")
            keyAlias = "bazaar-shell"
            keyPassword = System.getenv("SIGNING_PASSWORD")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            vcsInfo.include = false
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }

    // The same code gives the same app. Left in, this list for the Play Store is encrypted anew in every build.
    dependenciesInfo {
        includeInApk = false
        includeInBundle = false
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

/** Makes a small signed piece for every app icon, which goes into the app. What they do: buildSrc/src/main/java/IconPieces.java */
abstract class IconPiecesTask : DefaultTask() {
    @get:InputFile
    abstract val symbols: RegularFileProperty

    @get:Input
    abstract val app: Property<String>

    @get:Input
    abstract val version: Property<Int>

    // The same key as the app itself.
    @get:Internal
    var key: com.android.build.api.dsl.ApkSigningConfig? = null

    @get:OutputDirectory
    abstract val output: DirectoryProperty

    @TaskAction
    fun make() {
        val key = key!!
        val store = KeyStore.getInstance(key.storeFile!!, key.storePassword!!.toCharArray())
        val signer = ApkSigner.SignerConfig.Builder(
            "icons",
            store.getKey(key.keyAlias, key.keyPassword!!.toCharArray()) as PrivateKey,
            store.getCertificateChain(key.keyAlias).map { it as X509Certificate },
        ).build()
        val folder = output.get().asFile.resolve("icons").apply { deleteRecursively(); mkdirs() }
        val pieces = IconPieces.all(symbols.get().asFile.readLines(), app.get(), version.get())
        pieces.forEach { (name, piece) ->
            val plain = temporaryDir.resolve("$name.zip").apply { writeBytes(piece) }
            ApkSigner.Builder(listOf(signer)).setInputApk(plain).setOutputApk(folder.resolve("$name.apk"))
                .setMinSdkVersion(26).setV1SigningEnabled(false).setV2SigningEnabled(true).setV3SigningEnabled(false).setV4SigningEnabled(false)
                .build().sign()
        }
        logger.lifecycle("${pieces.size} icons: ${pieces.keys.joinToString()}")
    }
}

androidComponents {
    onVariants { variant ->
        val name = variant.name.replaceFirstChar(Char::uppercase)
        val pieces = tasks.register<IconPiecesTask>("make${name}IconPieces") {
            symbols = variant.artifacts.get(SingleArtifact.RUNTIME_SYMBOL_LIST)
            app = "app.bazaarshell"
            version = buildNumber
            key = android.buildTypes.getByName(variant.buildType!!).signingConfig
            outputs.upToDateWhen { false } // the key may be another one
            dependsOn("validateSigning$name") // makes the throwaway key if there is none yet
        }
        variant.sources.assets?.addGeneratedSourceDirectory(pieces, IconPiecesTask::output)
    }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.1.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.work:work-runtime-ktx:2.10.0")
    implementation("org.jsoup:jsoup:1.18.3")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303") // Android has its own, but not in unit tests
}
