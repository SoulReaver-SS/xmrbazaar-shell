package app.bazaarshell

import java.math.BigInteger
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.SecureRandom
import java.security.interfaces.ECPrivateKey
import java.security.interfaces.ECPublicKey
import java.security.spec.ECGenParameterSpec
import java.security.spec.ECPoint
import java.security.spec.ECPrivateKeySpec
import java.security.spec.ECPublicKeySpec
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.KeyAgreement
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/**
 * The keys that the site encrypts a push for, so that Google, which carries it, can't read it. Only this phone has the secret
 * one. This is Web Push as every browser does it, RFC 8291 and RFC 8188, and PushKeysTest has the example from there.
 */
class PushKeys private constructor(private val secret: BigInteger, private val open: ByteArray, private val auth: ByteArray) {
    /** What the site gets of them. */
    val public: String get() = text(open)
    val shared: String get() = text(auth)

    fun save() = listOf(secret.toByteArray(), open, auth).joinToString(".", transform = ::text)

    /** What the site wrote. Throws one of many exceptions when it is not for these keys or damaged. */
    fun decrypt(message: ByteArray): String {
        val salt = message.copyOfRange(0, 16)
        val body = 21 + (message[20].toInt() and 0xff) // a length of 4 bytes comes first, but a push is always in one piece
        val sender = message.copyOfRange(21, body)
        val agreed = KeyAgreement.getInstance("ECDH").run {
            init(factory.generatePrivate(ECPrivateKeySpec(secret, curve)))
            val half = sender.size / 2
            val point = ECPoint(BigInteger(1, sender.copyOfRange(1, half + 1)), BigInteger(1, sender.copyOfRange(half + 1, sender.size)))
            doPhase(factory.generatePublic(ECPublicKeySpec(point, curve)), true)
            generateSecret()
        }
        val first = hash(hash(auth, agreed), "WebPush: info\u0000".toByteArray() + open + sender + 1)
        val mixed = hash(salt, first)
        fun derived(name: String, size: Int) = hash(mixed, "Content-Encoding: $name\u0000".toByteArray() + 1).copyOf(size)
        val padded = Cipher.getInstance("AES/GCM/NoPadding").run {
            init(Cipher.DECRYPT_MODE, SecretKeySpec(derived("aes128gcm", 16), "AES"), GCMParameterSpec(128, derived("nonce", 12)))
            doFinal(message, body, message.size - body)
        }
        return String(padded, 0, padded.indexOfLast { it != 0.toByte() }) // after the text comes a 2, and zeros to hide its length
    }

    companion object {
        private val factory = KeyFactory.getInstance("EC")
        private fun pair() = KeyPairGenerator.getInstance("EC").apply { initialize(ECGenParameterSpec("secp256r1")) }.generateKeyPair()
        private val curve by lazy { (pair().public as ECPublicKey).params }

        fun create(): PushKeys {
            val pair = pair()
            val point = (pair.public as ECPublicKey).w
            return PushKeys(
                (pair.private as ECPrivateKey).s, byteArrayOf(4) + fixed(point.affineX) + fixed(point.affineY), ByteArray(16).also(SecureRandom()::nextBytes)
            )
        }

        fun load(saved: String): PushKeys {
            val (secret, open, auth) = saved.split(".").map { Base64.getUrlDecoder().decode(it) }
            return PushKeys(BigInteger(1, secret), open, auth)
        }

        /** A number in exactly 32 bytes. */
        private fun fixed(number: BigInteger) = number.toByteArray().let { all -> ByteArray(maxOf(0, 32 - all.size)) + all.copyOfRange(maxOf(0, all.size - 32), all.size) }
        private fun text(bytes: ByteArray) = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes)
        private fun hash(key: ByteArray, text: ByteArray) = Mac.getInstance("HmacSHA256").run { init(SecretKeySpec(key, "HmacSHA256")); doFinal(text) }
    }
}
