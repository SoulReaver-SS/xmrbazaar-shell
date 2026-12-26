package app.bazaarshell

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.Message
import android.os.Messenger
import android.os.RemoteException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import java.io.IOException

/**
 * The only thing here that talks to Google: it asks Google Play services on the phone for an address that a site can send push
 * to. That is what Google's own library does as well, but this needs none of it, and no project at Google either. Only used
 * while you have native notifications on.
 */
object PlayServices {
    private const val PACKAGE = "com.google.android.gms"
    private const val ASK = 1 // the kind of request that gets an answer

    /**
     * The same one every time for the same id.
     * @param site the public key of the site's push server. Nobody else can send to the address.
     */
    suspend fun address(context: Context, site: String, id: String): String {
        val answer = ask(context, request(site, id))
        val said = answer.getString("registration_id") ?: throw IOException(answer.getString("error") ?: "no address")
        return said.removePrefix(kid(id)).removePrefix(":").ifEmpty { throw IOException("empty address") }
    }

    /** Whatever is still sent there afterwards arrives nowhere. */
    suspend fun forget(context: Context, site: String, id: String) {
        ask(context, request(site, id).apply { putString("delete", "1") })
    }

    /** What arrives says for which id it is. */
    fun subtype(id: String) = "wp:$id"
    private fun kid(id: String) = "0:$id"

    private fun request(site: String, id: String) = Bundle().apply {
        putString("scope", "GCM")
        // Newer and older versions of Play services read different names.
        listOf("sender", "subscription", "X-subscription").forEach { putString(it, site) }
        listOf("subtype", "X-subtype").forEach { putString(it, subtype(id)) }
        putString("kid", kid(id)) // comes back in front of the address
    }

    private suspend fun ask(context: Context, request: Bundle): Bundle = withContext(Dispatchers.Main) {
        val answer = CompletableDeferred<Bundle>()
        val answers = Messenger(object : Handler(Looper.getMainLooper()) {
            override fun handleMessage(message: Message) {
                val said = message.data.getBundle("data")
                if (said == null) answer.completeExceptionally(IOException("Google Play services is too old")) else answer.complete(said)
            }
        })
        val connection = object : ServiceConnection {
            override fun onServiceConnected(name: ComponentName, service: IBinder) {
                val message = Message.obtain(null, ASK, 1, 0)
                message.replyTo = answers
                message.data = Bundle().apply {
                    putBoolean("oneWay", false)
                    putString("pkg", context.packageName)
                    putBundle("data", request)
                }
                try {
                    Messenger(service).send(message)
                } catch (e: RemoteException) {
                    answer.completeExceptionally(IOException(e))
                }
            }

            override fun onServiceDisconnected(name: ComponentName) {
                answer.completeExceptionally(IOException("Google Play services stopped"))
            }

            override fun onNullBinding(name: ComponentName) = onServiceDisconnected(name)
        }
        try {
            val there = context.bindService(Intent("com.google.android.c2dm.intent.REGISTER").setPackage(PACKAGE), connection, Context.BIND_AUTO_CREATE)
            if (!there) throw IOException("Google Play services is not on this phone, or turned off")
            withTimeoutOrNull(20_000) { answer.await() } ?: throw IOException("Google Play services did not answer")
        } catch (e: SecurityException) {
            throw IOException("Google Play services refused", e)
        } finally {
            context.unbindService(connection)
        }
    }
}
