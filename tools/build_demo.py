"""Build an offline demo from a closed list of source files. No user data access."""
from pathlib import Path
from base64 import b64encode
import re

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'


def build():
    def text(name):
        return (WEB / name).read_text(encoding='utf-8')

    html = text('index.html')
    icon = b64encode((WEB / 'icon.svg').read_bytes()).decode('ascii')
    html = html.replace('href="icon.svg"', 'href="data:image/svg+xml;base64,'+icon+'"')
    html = html.replace('<title>日序</title>', '<title>日序 RiXu · 示例看板</title>')
    policy = ("default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; "
              "img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'")
    html = html.replace('<meta name="viewport"', '<meta http-equiv="Content-Security-Policy" content="'+policy+'">\n<meta name="viewport"')
    html = html.replace('<link rel="stylesheet" href="style.css">',
                        '<style>\n'+text('style.css')+'\n.date #files{font:600 12px var(--sans);letter-spacing:-.04em}\n</style>')
    html = re.sub(r'<div id="syncError".*?\n<input type="file".*?\n', '', html)
    scripts = 'icons main art space editor interpret quick pet examples personal privacy demo'.split()
    bundle = '\n'.join(text(name+'.js') for name in scripts)
    if '</script' in bundle.lower():
        raise ValueError('Inline script contains a closing tag')
    html = html[:html.index('<script src=')]+'<script>\n'+bundle+'\n</script>\n</body></html>\n'
    notice = (ROOT / 'THIRD_PARTY_NOTICES.txt').read_text(encoding='utf-8')
    return html.replace('</head>', '\n<!--\n'+notice.replace('--','—')+'\n-->\n</head>')


if __name__ == '__main__':
    (ROOT / 'demo.html').write_bytes(build().encode('utf-8'))

