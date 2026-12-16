const {
  withAndroidManifest,
  withDangerousMod,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const NETWORK_SECURITY_CONFIG_XML = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="true">
    <trust-anchors>
      <certificates src="system" />
      <certificates src="user" />
    </trust-anchors>
  </base-config>
</network-security-config>
`;

const PROGUARD_MARKER = '# Rudhvi incoming call & RTC keep rules';
const PROGUARD_RULES_BLOCK = `
${PROGUARD_MARKER}
-keep class com.rudhvi.app.** { *; }
-keepclassmembers class com.rudhvi.app.** { *; }
-keep class io.agora.** { *; }
-dontwarn io.agora.**
-keep class com.onesignal.** { *; }
-dontwarn com.onesignal.**
`;

const UPI_QUERY_SCHEMES = ['upi', 'tez', 'gpay', 'phonepe', 'paytmmp', 'bhim', 'credpay', 'amazonpay'];

const withCleartextManifest = (config) =>
  withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    const app = Array.isArray(manifest.application) ? manifest.application[0] : null;
    if (app) {
      app.$ = app.$ || {};
      app.$['android:usesCleartextTraffic'] = 'true';
      app.$['android:networkSecurityConfig'] = '@xml/network_security_config';
    }

    manifest.queries = Array.isArray(manifest.queries) ? manifest.queries : [];
    const existingIntents = manifest.queries.flatMap((q) => (Array.isArray(q.intent) ? q.intent : []));
    const existingSchemes = new Set(
      existingIntents
        .flatMap((i) => (Array.isArray(i.data) ? i.data : []))
        .map((d) => d?.$?.['android:scheme'])
        .filter(Boolean)
    );
    const missingIntents = UPI_QUERY_SCHEMES.filter((s) => !existingSchemes.has(s)).map((scheme) => ({
      action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
      data: [{ $: { 'android:scheme': scheme } }],
    }));
    if (missingIntents.length > 0) {
      manifest.queries.push({ intent: missingIntents });
    }

    return config;
  });

const withNetworkXmlAndProguard = (config) =>
  withDangerousMod(config, ['android', async (config) => {
    const platformRoot = config.modRequest.platformProjectRoot;

    // 1. Write network_security_config.xml
    const xmlDir = path.join(platformRoot, 'app', 'src', 'main', 'res', 'xml');
    fs.mkdirSync(xmlDir, { recursive: true });
    fs.writeFileSync(
      path.join(xmlDir, 'network_security_config.xml'),
      NETWORK_SECURITY_CONFIG_XML,
      'utf8'
    );

    // 2. Append ProGuard rules for custom native call modules & Agora/OneSignal
    const proguardPath = path.join(platformRoot, 'app', 'proguard-rules.pro');
    if (fs.existsSync(proguardPath)) {
      const existing = fs.readFileSync(proguardPath, 'utf8');
      if (!existing.includes(PROGUARD_MARKER)) {
        fs.writeFileSync(proguardPath, `${existing.trimEnd()}\n${PROGUARD_RULES_BLOCK}`, 'utf8');
      }
    }

    return config;
  }]);

const withAndroidBuildFixes = (config) => {
  config = withCleartextManifest(config);
  config = withNetworkXmlAndProguard(config);
  return config;
};

module.exports = withAndroidBuildFixes;

