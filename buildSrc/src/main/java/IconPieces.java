import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.zip.CRC32;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Makes the small pieces that change the icon Android itself has for the app.
 *
 * Newer phones put this icon on alerts, and an app cannot change it while it is installed. But an app may add pieces to
 * itself, the same way the Play Store delivers one app in parts. Each piece made here holds a single line: "app_icon is the
 * icon X now". It has no code and no picture, because the pictures are in the app already. Android only takes a piece that is
 * signed with the same key as the app and made for exactly the same version of it.
 *
 * The pieces are Android's own binary formats, written by hand, because the build tools only make whole apps.
 */
public final class IconPieces {
    /** The name the app gives to the icon Android has for it. */
    public static final String ICON = "app_icon";
    /** The icons to pick from are called this and a name. */
    public static final String PREFIX = "ic_launcher_";
    private static final int NONE = -1;

    private IconPieces() {
    }

    /**
     * @param symbols the lines of R.txt, where the build tools write down the number of everything in the app
     * @return the pieces, not signed yet, by the name of their icon
     */
    public static Map<String, byte[]> all(List<String> symbols, String app, int version) throws IOException {
        String[] kinds = new String[256];
        Map<String, Integer> icons = new TreeMap<>();
        for (String line : symbols) {
            String[] parts = line.split(" "); // int mipmap ic_launcher_santa 0x7f0c0008
            if (parts.length != 4 || !parts[0].equals("int") || !parts[3].startsWith("0x7f")) continue;
            int number = Integer.decode(parts[3]);
            kinds[number >> 16 & 0xFF] = parts[1];
            if (parts[1].equals("mipmap")) icons.put(parts[2], number);
        }
        Integer own = icons.get(ICON);
        if (own == null) throw new IOException("The app has no mipmap " + ICON);
        String[] names = new String[own >> 16 & 0xFF];
        for (int i = 0; i < names.length; i++) names[i] = kinds[i + 1] == null ? "none" : kinds[i + 1];
        Map<String, byte[]> pieces = new TreeMap<>();
        for (Map.Entry<String, Integer> icon : icons.entrySet()) {
            if (!icon.getKey().startsWith(PREFIX)) continue;
            pieces.put(icon.getKey().substring(PREFIX.length()), zip(manifest(app, version), table(app, own, names, icon.getValue())));
        }
        return pieces;
    }

    private static byte[] zip(byte[] manifest, byte[] table) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(out)) {
            add(zip, "AndroidManifest.xml", manifest);
            add(zip, "resources.arsc", table);
        }
        return out.toByteArray();
    }

    /** Not packed, because Android reads them right out of the file, and with a fixed date, so every build is the same. */
    private static void add(ZipOutputStream zip, String name, byte[] data) throws IOException {
        CRC32 crc = new CRC32();
        crc.update(data);
        ZipEntry entry = new ZipEntry(name);
        entry.setMethod(ZipEntry.STORED);
        entry.setSize(data.length);
        entry.setCrc(crc.getValue());
        entry.setTimeLocal(LocalDateTime.of(1981, 1, 1, 1, 1, 2));
        zip.putNextEntry(entry);
        zip.write(data);
        zip.closeEntry();
    }

    /** The list of resources, with one line in it. */
    private static byte[] table(String app, int own, String[] kinds, int target) {
        int kind = own >> 16 & 0xFF;
        int entry = own & 0xFFFF;
        byte[] names = strings(kinds);
        byte[] keys = strings(ICON);
        byte[] values = strings();

        int rules = 16 + 4 * (entry + 1);
        int line = 84 + 4 * (entry + 1) + 16;
        int body = 288 + names.length + keys.length + rules + line;
        ByteBuffer out = buffer(12 + values.length + body);
        chunk(out, 0x0002, 12, 12 + values.length + body).putInt(1).put(values);
        chunk(out, 0x0200, 288, body).putInt(own >>> 24);
        byte[] name = app.getBytes(StandardCharsets.UTF_16LE);
        out.put(name).put(new byte[256 - name.length]);
        out.putInt(288).putInt(0).putInt(288 + names.length).putInt(0).putInt(0).put(names).put(keys);

        chunk(out, 0x0202, 16, rules).put((byte) kind).put((byte) 0).putShort((short) 0).putInt(entry + 1);
        for (int i = 0; i < entry; i++) out.putInt(0);
        out.putInt(0x0400); // differs by the version of Android

        chunk(out, 0x0201, 84, line).put((byte) kind).put((byte) 0).putShort((short) 0).putInt(entry + 1).putInt(84 + 4 * (entry + 1));
        // For Android 8 and newer, which is every phone the app runs on. That beats the line in the app, which is for any version.
        // Android reads the icon while it installs the app. It knows its own version then, but not the screen yet.
        out.putInt(64).put(new byte[20]).putShort((short) 26).put(new byte[38]);
        for (int i = 0; i < entry; i++) out.putInt(NONE);
        out.putInt(0);
        out.putShort((short) 8).putShort((short) 0).putInt(0).putShort((short) 8).put((byte) 0).put((byte) 1).putInt(target);
        return out.array();
    }

    private static byte[] manifest(String app, int version) throws IOException {
        String space = "http://schemas.android.com/apk/res/android";
        List<String> words = List.of("versionCode", "hasCode", "android", space, "package", app, "split", "icon", "manifest", "application");
        int android = words.indexOf(space);
        ByteArrayOutputStream body = new ByteArrayOutputStream();
        body.write(strings(words.toArray(new String[0])));
        body.write(chunk(buffer(16), 0x0180, 8, 16).putInt(0x0101021B).putInt(0x0101000C).array()); // what the first two words mean to Android
        int prefix = words.indexOf("android");
        body.write(node(0x0100, prefix, android));
        body.write(start(words.indexOf("manifest"), new int[][]{
            {android, words.indexOf("versionCode"), NONE, 0x10, version},
            {NONE, words.indexOf("package"), words.indexOf(app), 3, words.indexOf(app)},
            {NONE, words.indexOf("split"), words.indexOf("icon"), 3, words.indexOf("icon")},
        }));
        body.write(start(words.indexOf("application"), new int[][]{{android, words.indexOf("hasCode"), NONE, 0x12, 0}}));
        body.write(node(0x0103, NONE, words.indexOf("application")));
        body.write(node(0x0103, NONE, words.indexOf("manifest")));
        body.write(node(0x0101, prefix, android));
        return chunk(buffer(8 + body.size()), 0x0003, 8, 8 + body.size()).put(body.toByteArray()).array();
    }

    private static byte[] node(int type, int first, int second) {
        return chunk(buffer(24), type, 16, 24).putInt(1).putInt(NONE).putInt(first).putInt(second).array();
    }

    /** @param attributes for each its namespace, name, text, type and value */
    private static byte[] start(int name, int[][] attributes) {
        int size = 36 + 20 * attributes.length;
        ByteBuffer out = chunk(buffer(size), 0x0102, 16, size).putInt(1).putInt(NONE).putInt(NONE).putInt(name);
        out.putShort((short) 20).putShort((short) 20).putShort((short) attributes.length).putShort((short) 0).putShort((short) 0).putShort((short) 0);
        for (int[] a : attributes) out.putInt(a[0]).putInt(a[1]).putInt(a[2]).putShort((short) 8).put((byte) 0).put((byte) a[3]).putInt(a[4]);
        return out.array();
    }

    private static byte[] strings(String... words) {
        int size = 0;
        for (String word : words) size += word.length() + 3;
        int start = 28 + 4 * words.length;
        int whole = start + (size + 3) / 4 * 4;
        ByteBuffer out = chunk(buffer(whole), 0x0001, 28, whole).putInt(words.length).putInt(0).putInt(0x100).putInt(words.length == 0 ? 0 : start).putInt(0);
        int at = 0;
        for (String word : words) {
            out.putInt(at);
            at += word.length() + 3;
        }
        for (String word : words) out.put((byte) word.length()).put((byte) word.length()).put(word.getBytes(StandardCharsets.US_ASCII)).put((byte) 0);
        return out.array();
    }

    private static ByteBuffer buffer(int size) {
        return ByteBuffer.allocate(size).order(ByteOrder.LITTLE_ENDIAN);
    }

    private static ByteBuffer chunk(ByteBuffer out, int type, int header, int size) {
        return out.putShort((short) type).putShort((short) header).putInt(size);
    }
}
