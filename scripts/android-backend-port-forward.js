const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const sdkRoots = [
  process.env.ANDROID_SDK_ROOT,
  process.env.ANDROID_HOME,
  process.env.LOCALAPPDATA
    ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk')
    : null,
  process.env.HOME
    ? path.join(process.env.HOME, 'Library', 'Android', 'sdk')
    : null,
].filter(Boolean);

const executable = process.platform === 'win32' ? 'adb.exe' : 'adb';
const adbPath =
  sdkRoots
    .map(root => path.join(root, 'platform-tools', executable))
    .find(candidate => fs.existsSync(candidate)) || 'adb';
const result = spawnSync(adbPath, ['reverse', 'tcp:5000', 'tcp:5000'], {
  stdio: 'inherit',
});

if (result.error || result.status !== 0) {
  console.warn(
    '[Android] Could not forward backend port 5000. USB-connected devices may not reach the local backend.',
  );
}
