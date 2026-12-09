"""Build the dependency-free test APK with official Android SDK tools and a JDK.

This is an alternative to Gradle for environments with only standalone SDK tools.
The test signing key stays outside the repository and is never included in the APK.
"""
import argparse
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile

parser = argparse.ArgumentParser()
parser.add_argument('--android-jar', type=Path, required=True)
parser.add_argument('--build-tools', type=Path, required=True)
parser.add_argument('--keystore', type=Path, required=True)
parser.add_argument('--out', type=Path, required=True)
args = parser.parse_args()
project = Path(__file__).resolve().parent
work = project / 'build' / 'standalone'
if work.exists():
    shutil.rmtree(work)
for name in ['generated', 'classes', 'dex']:
    (work / name).mkdir(parents=True, exist_ok=True)
args.out.mkdir(parents=True, exist_ok=True)

def run(*command):
    subprocess.run([str(part) for part in command], check=True)

android = 'http://schemas.android.com/apk/res/android'
ET.register_namespace('android', android)
manifest = ET.parse(project / 'app/src/main/AndroidManifest.xml')
manifest.getroot().set('package', 'com.anpet.naemamsubtitles.overlaytest')
manifest.find('application').set('{' + android + '}debuggable', 'true')
manifest.write(work / 'AndroidManifest.xml', encoding='utf-8', xml_declaration=True)

print('Compile Android resources', flush=True)
run(args.build_tools / 'aapt2', 'compile', '--dir', project / 'app/src/main/res',
    '-o', work / 'resources.zip')
run(args.build_tools / 'aapt2', 'link', '-I', args.android_jar,
    '--manifest', work / 'AndroidManifest.xml', '--java', work / 'generated',
    '--min-sdk-version', '26', '--target-sdk-version', '36',
    '--version-code', '1', '--version-name', '0.1.0-test',
    '-o', work / 'resources.apk', work / 'resources.zip')

print('Compile Java and Android bytecode', flush=True)
sources = sorted((project / 'app/src/main/java').rglob('*.java'))
sources += sorted((work / 'generated').rglob('*.java'))
run('java', '-m', 'jdk.compiler/com.sun.tools.javac.Main', '-source', '17', '-target', '17',
    '-Xlint:-options',
    '-encoding', 'UTF-8', '-classpath', args.android_jar, '-d', work / 'classes', *sources)
with zipfile.ZipFile(work / 'classes.jar', 'w') as jar:
    for path in sorted((work / 'classes').rglob('*.class')):
        jar.write(path, path.relative_to(work / 'classes').as_posix())
run('java', '-cp', args.build_tools / 'lib/d8.jar', 'com.android.tools.r8.D8',
    '--lib', args.android_jar, '--min-api', '26', '--output', work / 'dex',
    work / 'classes.jar')
shutil.copyfile(work / 'resources.apk', work / 'unsigned.apk')
with zipfile.ZipFile(work / 'unsigned.apk', 'a', compression=zipfile.ZIP_DEFLATED) as apk:
    for dex in sorted((work / 'dex').glob('*.dex')):
        apk.write(dex, dex.name)
run(args.build_tools / 'zipalign', '-f', '4', work / 'unsigned.apk', work / 'aligned.apk')

print('Sign and verify the test APK', flush=True)
if not args.keystore.exists():
    args.keystore.parent.mkdir(parents=True, exist_ok=True)
    run('keytool', '-genkeypair', '-keystore', args.keystore, '-storepass', 'android',
        '-keypass', 'android', '-alias', 'androiddebugkey',
        '-dname', 'CN=Android Debug,O=Android,C=US', '-keyalg', 'RSA',
        '-keysize', '2048', '-validity', '10000', '-noprompt')
    args.keystore.chmod(0o600)
output = args.out / 'Naemam_Subtitles_Overlay_Test_0.1.0.apk'
run('java', '-jar', args.build_tools / 'lib/apksigner.jar', 'sign',
    '--ks', args.keystore, '--ks-key-alias', 'androiddebugkey',
    '--ks-pass', 'pass:android', '--key-pass', 'pass:android', '--out', output,
    work / 'aligned.apk')
run('java', '-jar', args.build_tools / 'lib/apksigner.jar', 'verify',
    '--verbose', '--print-certs', output)
run(args.build_tools / 'zipalign', '-c', '4', output)
run(sys.executable, project / 'verify_apk.py', output, args.build_tools)
checksum = hashlib.sha256(output.read_bytes()).hexdigest()
(args.out / 'SHA256SUMS.txt').write_text(checksum + '  ' + output.name + '\n')
print('APK:', output, flush=True)
print('SHA-256:', checksum, flush=True)
