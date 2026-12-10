package br.sergio.rpgfichas;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdaterPlugin extends Plugin {
    private static final long MAX_APK_BYTES = 150L * 1024 * 1024;
    private final ExecutorService downloads = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String url = call.getString("url", "");
        String version = call.getString("version", "");
        String digest = call.getString("digest", "");
        if (!version.matches("v?[0-9]+(\\.[0-9]+){1,3}") || !allowedReleaseUrl(url)) {
            call.reject("Endereço de atualização inválido.");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent permission = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName()));
            getActivity().startActivity(permission);
            call.reject("Autorize a instalação por este aplicativo e toque em Atualizar novamente.");
            return;
        }
        downloads.execute(() -> {
            File apk = new File(new File(getContext().getCacheDir(), "updates"), "rpg-fichas-" + version + ".apk");
            try {
                File folder = apk.getParentFile();
                if (!folder.exists() && !folder.mkdirs()) throw new Exception("Não foi possível preparar o download.");
                HttpURLConnection connection = connect(url);
                long expectedSize = connection.getContentLengthLong();
                if (expectedSize > MAX_APK_BYTES) throw new Exception("O APK excede o tamanho permitido.");
                MessageDigest hash = MessageDigest.getInstance("SHA-256");
                long received = 0;
                try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(apk)) {
                    byte[] buffer = new byte[64 * 1024];
                    int count;
                    while ((count = input.read(buffer)) != -1) {
                        received += count;
                        if (received > MAX_APK_BYTES) throw new Exception("O APK excede o tamanho permitido.");
                        output.write(buffer, 0, count);
                        hash.update(buffer, 0, count);
                        if (expectedSize > 0) {
                            JSObject progress = new JSObject();
                            progress.put("percent", Math.min(100, (int) (received * 100 / expectedSize)));
                            notifyListeners("downloadProgress", progress);
                        }
                    }
                } finally {
                    connection.disconnect();
                }
                if (received < 1024 || (expectedSize > 0 && received != expectedSize)) throw new Exception("Download incompleto.");
                String actual = toHex(hash.digest());
                if (digest.startsWith("sha256:") && !actual.equalsIgnoreCase(digest.substring(7))) {
                    throw new Exception("O arquivo baixado não passou na verificação.");
                }
                getActivity().runOnUiThread(() -> {
                    try {
                        Uri fileUri = FileProvider.getUriForFile(getContext(),
                            getContext().getPackageName() + ".fileprovider", apk);
                        Intent install = new Intent(Intent.ACTION_VIEW);
                        install.setDataAndType(fileUri, "application/vnd.android.package-archive");
                        install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        getActivity().startActivity(install);
                        call.resolve();
                    } catch (Exception error) {
                        call.reject("Não foi possível abrir o instalador: " + error.getMessage());
                    }
                });
            } catch (Exception error) {
                apk.delete();
                call.reject("Não foi possível baixar a atualização: " + error.getMessage());
            }
        });
    }

    private static boolean allowedReleaseUrl(String value) {
        try {
            URL url = new URL(value);
            return "https".equals(url.getProtocol()) && "github.com".equalsIgnoreCase(url.getHost())
                && url.getPath().startsWith("/stalker547/rpg-fichas-olimpo/releases/download/")
                && url.getPath().toLowerCase(Locale.ROOT).endsWith(".apk");
        } catch (Exception ignored) { return false; }
    }

    private static HttpURLConnection connect(String value) throws Exception {
        URL url = new URL(value);
        for (int redirects = 0; redirects < 6; redirects++) {
            if (!"https".equals(url.getProtocol())) throw new Exception("Redirecionamento inseguro.");
            String host = url.getHost().toLowerCase(Locale.ROOT);
            if (!host.equals("github.com") && !host.endsWith(".githubusercontent.com"))
                throw new Exception("Servidor de download inesperado.");
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(30000);
            connection.setRequestProperty("User-Agent", "RPG-Fichas-Android-Updater");
            int status = connection.getResponseCode();
            if (status == HttpURLConnection.HTTP_OK) return connection;
            if (status != HttpURLConnection.HTTP_MOVED_PERM && status != HttpURLConnection.HTTP_MOVED_TEMP
                && status != HttpURLConnection.HTTP_SEE_OTHER && status != 308) {
                connection.disconnect();
                throw new Exception("Servidor retornou " + status + ".");
            }
            String location = connection.getHeaderField("Location");
            connection.disconnect();
            if (location == null) throw new Exception("Redirecionamento sem endereço.");
            url = new URL(url, location);
        }
        throw new Exception("Muitos redirecionamentos no download.");
    }

    private static String toHex(byte[] bytes) {
        StringBuilder result = new StringBuilder(bytes.length * 2);
        for (byte value : bytes) result.append(String.format(Locale.ROOT, "%02x", value & 0xff));
        return result.toString();
    }
}
