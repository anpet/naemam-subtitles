"""Verify the built prototype's package identity and minimal declared permissions."""
from pathlib import Path
import os
import subprocess
import sys

apk = Path(sys.argv[1]).resolve()
build_tools = (Path(sys.argv[2]) if len(sys.argv) > 2
               else Path(os.environ['ANDROID_HOME']) / 'build-tools' / '35.0.0')
aapt = build_tools / 'aapt'
output = subprocess.check_output([str(aapt), 'dump', 'permissions', str(apk)], text=True)
permissions = {
    line.split("name='", 1)[1].split("'", 1)[0]
    for line in output.splitlines()
    if line.startswith('uses-permission:')
}
expected = {
    'android.permission.SYSTEM_ALERT_WINDOW',
    'android.permission.FOREGROUND_SERVICE',
    'android.permission.FOREGROUND_SERVICE_SPECIAL_USE',
    'android.permission.POST_NOTIFICATIONS',
}
assert permissions == expected, f'Unexpected permissions: {permissions ^ expected}'
badging = subprocess.check_output([str(aapt), 'dump', 'badging', str(apk)], text=True)
assert "package: name='com.anpet.naemamsubtitles.overlaytest'" in badging
assert "versionName='0.1.0-test'" in badging
assert "sdkVersion:'26'" in badging
assert "targetSdkVersion:'36'" in badging
print('APK package, version, Android compatibility and permission checks passed.')
print(output)
