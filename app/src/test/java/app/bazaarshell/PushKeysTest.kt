package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertThrows
import org.junit.Test
import java.util.Base64

class PushKeysTest {
    private fun bytes(text: String) = Base64.getUrlDecoder().decode(text)

    /** The example in RFC 8291, section 5. */
    private val keys = PushKeys.load(
        "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94.BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4.BTBZMqHH6r4Tts7J_aSIgg"
    )
    private val message = bytes(
        "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN"
    )

    @Test
    fun readsTheExampleOfTheStandard() = assertEquals("When I grow up, I want to be a watermelon", keys.decrypt(message))

    @Test
    fun othersCannotReadIt() {
        assertThrows(Exception::class.java) { PushKeys.create().decrypt(message) }
        assertThrows(Exception::class.java) { keys.decrypt(message.copyOf().also { it[it.size - 1] = 0 }) }
        assertThrows(Exception::class.java) { keys.decrypt(ByteArray(3)) }
    }

    @Test
    fun staysTheSameWhenSaved() {
        assertEquals(keys.save(), PushKeys.load(keys.save()).save())
        repeat(300) { // some numbers start with a zero, which must not get lost
            val made = PushKeys.create()
            assertEquals(65, bytes(made.public).size)
            assertEquals(16, bytes(made.shared).size)
            val again = PushKeys.load(made.save())
            assertEquals(made.public, again.public)
            assertEquals(made.save(), again.save())
        }
        assertNotEquals(PushKeys.create().public, PushKeys.create().public)
    }
}
