const {
  withAndroidManifest,
  withMainApplication,
  withAndroidStyles,
  withDangerousMod,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const SERVICE_CLASS = 'com.rudhvi.app.notification.IncomingCallNotificationService';
const ACTIVITY_CLASS = 'com.rudhvi.app.IncomingCallActivity';
const FG_SERVICE_CLASS = 'com.rudhvi.app.CallForegroundService';
const MODULE_MARKER = 'add(com.rudhvi.app.IncomingCallPackage())';

const KOTLIN_SOURCE_DIR = path.join(__dirname, 'incoming-call', 'android');
const RINGTONE_SOURCE = path.join(__dirname, '..', 'assets', 'sounds', 'incoming_ringtone.wav');

const REQUIRED_PERMISSIONS = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.USE_FULL_SCREEN_INTENT',
  'android.permission.WAKE_LOCK',
  'android.permission.VIBRATE',
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MICROPHONE',
  'android.permission.FOREGROUND_SERVICE_CAMERA',
  'android.permission.SYSTEM_ALERT_WINDOW',
];

const KOTLIN_FILES = [
  'IncomingCallNotifications.kt',
  'IncomingCallModule.kt',
  'IncomingCallPackage.kt',
  'IncomingCallActivity.kt',
  'CallForegroundService.kt',
];

const withIncomingCallManifest = (config) =>
  withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;

    if (!Array.isArray(manifest['uses-permission'])) {
      manifest['uses-permission'] = [];
    }
    const existingPerms = manifest['uses-permission'].map((p) => p.$ && p.$['android:name']);
    REQUIRED_PERMISSIONS.forEach((name) => {
      if (!existingPerms.includes(name)) {
        manifest['uses-permission'].push({ $: { 'android:name': name } });
      }
    });

    const app = Array.isArray(manifest.application) ? manifest.application[0] : null;
    if (!app) return config;

    if (!Array.isArray(app['meta-data'])) app['meta-data'] = [];
    const existingMeta = app['meta-data'].map((m) => m.$ && m.$['android:name']);
    if (!existingMeta.includes('com.onesignal.NotificationServiceExtension')) {
      app['meta-data'].push({
        $: {
          'android:name': 'com.onesignal.NotificationServiceExtension',
          'android:value': SERVICE_CLASS,
        },
      });
    }

    if (!Array.isArray(app.activity)) app.activity = [];
    const existingActivities = app.activity.map((a) => a.$ && a.$['android:name']);
    if (!existingActivities.includes(ACTIVITY_CLASS)) {
      app.activity.push({
        $: {
          'android:name': ACTIVITY_CLASS,
          'android:exported': 'false',
          'android:launchMode': 'singleTop',
          'android:theme': '@style/Theme.App.IncomingCall',
          'android:screenOrientation': 'portrait',
          'android:configChanges':
            'keyboard|keyboardHidden|orientation|screenSize|screenLayout|uiMode',
          'android:showWhenLocked': 'true',
          'android:turnScreenOn': 'true',
          'android:excludeFromRecents': 'true',
        },
      });
    }

    if (!Array.isArray(app.service)) app.service = [];
    const existingFgService = app.service.find((s) => s.$ && s.$['android:name'] === FG_SERVICE_CLASS);
    if (existingFgService) {
      existingFgService.$['android:foregroundServiceType'] = 'microphone|camera';
    } else {
      app.service.push({
        $: {
          'android:name': FG_SERVICE_CLASS,
          'android:exported': 'false',
          'android:foregroundServiceType': 'microphone|camera',
        },
      });
    }

    return config;
  });

const withIncomingCallMainApplication = (config) =>
  withMainApplication(config, (config) => {
    let contents = config.modResults.contents;
    if (contents.includes(MODULE_MARKER)) return config;

    const anchor = '// add(MyReactNativePackage())';
    if (contents.includes(anchor)) {
      contents = contents.replace(anchor, `${anchor}\n              ${MODULE_MARKER}`);
    } else {
      contents = contents.replace(
        'PackageList(this).packages.apply {',
        `PackageList(this).packages.apply {\n              ${MODULE_MARKER}`
      );
    }
    config.modResults.contents = contents;
    return config;
  });

const withIncomingCallStyles = (config) =>
  withAndroidStyles(config, (config) => {
    const xml = config.modResults;
    if (!Array.isArray(xml?.resources?.style)) {
      xml.resources = xml.resources || {};
      xml.resources.style = [];
    }
    const styles = xml.resources.style;
    if (styles.some((s) => s.$ && s.$.name === 'Theme.App.IncomingCall')) return config;
    styles.push({
      $: { name: 'Theme.App.IncomingCall', parent: 'android:Theme.Translucent.NoTitleBar' },
      item: [
        { $: { name: 'android:windowBackground' }, _: '@android:color/transparent' },
        { $: { name: 'android:windowIsTranslucent' }, _: 'true' },
        { $: { name: 'android:windowNoTitle' }, _: 'true' },
        { $: { name: 'android:statusBarColor' }, _: '@android:color/transparent' },
      ],
    });
    config.modResults = xml;
    return config;
  });

const withIncomingCallSources = (config) =>
  withDangerousMod(config, ['android', async (config) => {
    const platformRoot = config.modRequest.platformProjectRoot;
    const javaDir = path.join(platformRoot, 'app', 'src', 'main', 'java', 'com', 'rudhvi', 'app');
    const notifDir = path.join(javaDir, 'notification');
    const rawDir = path.join(platformRoot, 'app', 'src', 'main', 'res', 'raw');

    fs.mkdirSync(notifDir, { recursive: true });
    fs.mkdirSync(rawDir, { recursive: true });

    const androidPackage = config.android?.package || 'com.rudhvi.app';

    for (const file of KOTLIN_FILES) {
      const src = path.join(KOTLIN_SOURCE_DIR, file);
      if (fs.existsSync(src)) {
        let content = fs.readFileSync(src, 'utf8');
        if (androidPackage !== 'com.rudhvi.app' && /\bR\./.test(content) && !content.includes(`import ${androidPackage}.R`)) {
          content = content.replace('package com.rudhvi.app', `package com.rudhvi.app\n\nimport ${androidPackage}.R`);
        }
        fs.writeFileSync(path.join(javaDir, file), content, 'utf8');
      }
    }
    const serviceSrc = path.join(KOTLIN_SOURCE_DIR, 'notification', 'IncomingCallNotificationService.kt');
    if (fs.existsSync(serviceSrc)) {
      fs.copyFileSync(serviceSrc, path.join(notifDir, 'IncomingCallNotificationService.kt'));
    }

    if (fs.existsSync(RINGTONE_SOURCE)) {
      fs.copyFileSync(RINGTONE_SOURCE, path.join(rawDir, 'incoming_ringtone.wav'));
    }

    const logoSrc = path.join(__dirname, '..', 'assets', 'icon.png');
    const drawableDir = path.join(platformRoot, 'app', 'src', 'main', 'res', 'drawable');
    if (!fs.existsSync(drawableDir)) fs.mkdirSync(drawableDir, { recursive: true });
    if (fs.existsSync(logoSrc)) {
      fs.copyFileSync(logoSrc, path.join(drawableDir, 'rudhvi_logo.png'));
    }

    return config;
  }]);

const withIncomingCall = (config) => {
  config = withIncomingCallManifest(config);
  config = withIncomingCallMainApplication(config);
  config = withIncomingCallStyles(config);
  config = withIncomingCallSources(config);
  return config;
};

module.exports = withIncomingCall;

