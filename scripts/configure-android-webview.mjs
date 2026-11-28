import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const javaPath = path.join(
  process.cwd(),
  'android',
  'app',
  'src',
  'main',
  'java',
  'com',
  'ntech',
  'bcsman',
  'MainActivity.java'
);

const source = `package com.ntech.bcsman;

import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView webView = getBridge().getWebView();
        // The HTTPS API is cross-origin from the local Capacitor WebView.
        // Allow its Secure, SameSite=None HttpOnly session cookie to persist.
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);
    }
}
`;

await mkdir(path.dirname(javaPath), { recursive: true });
await writeFile(javaPath, source, 'utf8');
console.log('Configured Android WebView to accept the API host session cookie.');
