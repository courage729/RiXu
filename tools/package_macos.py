"""Build the Apple Silicon app and disk image. Run from a clean source checkout."""
import argparse
import hashlib
import json
from pathlib import Path
import plistlib
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
DESKTOP = ROOT / 'desktop'
META = json.loads((DESKTOP / 'package.json').read_text())
VERSION = META['version']
IDENTIFIER = 'app.rixu.board'
SCRIPTS = 'main.cjs screen.cjs capture.cjs preload.cjs store.cjs package.json'
ASSETS = ('art.js capture.js editor.js examples.js files.js icon.svg icons.js index.html '
          'interpret.js main.js personal.js pet.js privacy.js quick.js space.js start.js style.css')


def run(*args):
    subprocess.run(args, check=True)


def plist(file):
    return plistlib.loads(file.read_bytes())


def copy(source, dest):
    if not source.is_file() or source.is_symlink():
        raise ValueError(source)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(source.read_bytes())


def executable(source, dest, name, identifier):
    fields = plist(source / 'Info.plist')
    old = fields['CFBundleExecutable']
    if Path(old).name != old:
        raise ValueError(old)
    binary = dest / 'MacOS' / name
    copy(source / 'MacOS' / old, binary)
    binary.chmod(0o755)
    copy(source / 'PkgInfo', dest / 'PkgInfo')
    for k in list(fields):
        if k.endswith('UsageDescription') or k in {
            'CFBundleIconName', 'CFBundleDocumentTypes', 'CFBundleURLTypes', 'CFBundleIconFile',
            'ElectronAsarIntegrity', 'UTExportedTypeDeclarations', 'NSAppTransportSecurity'
        }:
            del fields[k]
    fields.update(CFBundleName=name, CFBundleExecutable=name, CFBundleDisplayName=name,
                  CFBundleIdentifier=identifier, CFBundleVersion=VERSION,
                  CFBundleShortVersionString=VERSION, NSHumanReadableCopyright='日序 · RiXu')
    (dest / 'Resources').mkdir(exist_ok=True)
    if name == 'RiXu':
        fields.update(CFBundleIconFile='RiXu.icns', NSHighResolutionCapable=True,
                      LSApplicationCategoryType='public.app-category.productivity')
    (dest / 'Info.plist').write_bytes(plistlib.dumps(fields))
    return old


def bundle(runtime, app):
    source = runtime / 'Contents'
    frameworks = source / 'Frameworks'
    f = frameworks / 'Electron Framework.framework/Resources/Info.plist'
    if plist(f)['CFBundleVersion'] != META['devDependencies']['electron']:
        raise ValueError('Electron version mismatch')
    run('codesign', '--verify', '--strict', '--deep', runtime)
    dest = app / 'Contents'
    old = executable(source, dest, 'RiXu', IDENTIFIER)
    run('lipo', dest / 'MacOS/RiXu', '-verify_arch', 'arm64')
    for lib in ('Electron Framework', 'Squirrel', 'Mantle', 'ReactiveObjC'):
        name = lib + '.framework'
        run('ditto', '--norsrc', '--noextattr', '--noacl', frameworks / name, dest / 'Frameworks' / name)
    for suffix in ('', ' (Plugin)', ' (Renderer)', ' (GPU)'):
        name = 'RiXu Helper' + suffix
        ident = IDENTIFIER + '.helper' + ('.' + suffix[2:-1].lower() if suffix else '')
        executable(frameworks / (old + ' Helper' + suffix + '.app/Contents'),
                   dest / 'Frameworks' / (name + '.app/Contents'), name, ident)
    res = dest / 'Resources'
    for lang in (source / 'Resources').glob('*.lproj'):
        if re.fullmatch(r'[\w-]+\.lproj', lang.name):
            (res / lang.name).mkdir(parents=True)
    for name in ('LICENSE', 'LICENSES.chromium.html'):
        origin = runtime.parent / name
        if not origin.exists():
            origin = source / 'Resources' / name
        copy(origin, res / name)
    copy(ROOT / 'THIRD_PARTY_NOTICES.txt', res / 'THIRD_PARTY_NOTICES.txt')
    copy(DESKTOP / 'RiXu.icns', res / 'RiXu.icns')
    for name in SCRIPTS.split():
        copy(DESKTOP / name, res / 'app' / name)
    for name in ASSETS.split():
        copy(ROOT / 'web' / name, res / 'web' / name)
    page = res / 'web/index.html'
    csp = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
           "img-src 'self' data:; base-uri 'none'; form-action 'none'")
    page.write_text(page.read_text().replace('<head>', '<head>\n<meta http-equiv="Content-Security-Policy" content="'+csp+'">'))
    run('codesign', '--force', '--deep', '--sign', '-', '--timestamp=none', app)
    run('codesign', '--verify', '--strict', '--deep', app)


def image(app, out):
    from dmgbuild import build_dmg
    background = out / 'background.png'
    run('swift', '-module-cache-path', out / 'ModuleCache', ROOT / 'tools/background.swift', background)
    dmg = out / ('RiXu-' + VERSION + '-macOS-arm64.dmg')
    build_dmg(str(dmg), 'RiXu ' + VERSION, settings={
        'icon': str(DESKTOP / 'RiXu.icns'),
        'files': [str(app)], 'symlinks': {'Applications': '/Applications'},
        'background': str(background), 'format': 'UDZO', 'filesystem': 'HFS+',
        'window_rect': ((220, 165), (640, 390)), 'icon_size': 108, 'text_size': 14,
        'icon_locations': {'RiXu.app': (155, 191), 'Applications': (485, 191)},
        'show_status_bar': False, 'show_tab_view': False, 'show_toolbar': False,
        'show_sidebar': False, 'show_pathbar': False, 'default_view': 'icon-view'
    })
    run('hdiutil', 'verify', dmg)
    checksum = hashlib.sha256(dmg.read_bytes()).hexdigest()
    dmg.with_suffix('.dmg.sha256').write_text(checksum + '  ' + dmg.name + '\n')
    print(dmg, checksum)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--runtime', type=Path, default=DESKTOP / 'node_modules/electron/dist/Electron.app')
    parser.add_argument('--out', type=Path, default=ROOT / 'dist')
    parser.add_argument('--app-only', action='store_true')
    args = parser.parse_args()
    if sys.platform != 'darwin':
        parser.error('Build on macOS')
    target = args.out.resolve()
    target.mkdir(parents=True, exist_ok=False)
    bundle(args.runtime.resolve(), target / 'RiXu.app')
    if not args.app_only:
        image(target / 'RiXu.app', target)
