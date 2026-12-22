"""Regenerate the planner policy with --update after reviewed script or style changes."""
from pathlib import Path
import base64, hashlib, json, re, sys
from urllib.parse import urlsplit

path=Path("index.html")
html=path.read_text()
def hashes(tag,count):
    blocks=re.findall(f'<{tag}>(.*?)</{tag}>',html,re.S)
    if len(blocks)!=count:
        raise ValueError("Unexpected number of inline blocks")
    return " ".join("'sha256-"+base64.b64encode(hashlib.sha256(b.encode()).digest()).decode()+"'" for b in blocks)

edition=html.split('id="edition">')[1].split('</script>')[0]
if '<' in edition:
    raise ValueError("Unexpected markup in edition")
for event in json.loads(edition)['events']:
    for url in [event.get('url'),event.get('dateUrl'),event['info'].get('source')]:
        if url:
            parsed=urlsplit(url)
            if parsed.scheme!='https' or not parsed.hostname or parsed.username is not None:
                raise ValueError("Unsafe event URL for "+event['id'])
policy=("default-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; "
        "script-src "+hashes('script',3)+"; style-src "+hashes('style',2)+"; "
        "img-src 'self' data: https://tile.openstreetmap.org; manifest-src 'self'; "
        "connect-src https://api.open-meteo.com/v1/forecast "
        "https://raw.githubusercontent.com/danielpballer/Pittsburgh_Holiday_Planner/weather-cache/weather.json")
prefix='<meta http-equiv="Content-Security-Policy" content="'
if html.count(prefix)!=1 or '<meta name="referrer" content="strict-origin">' not in html:
    raise ValueError("Missing policy")
updated=re.sub(re.escape(prefix)+'[^"]*"',prefix+policy+'"',html)
if '--update' in sys.argv:
    path.write_text(updated)
elif updated!=html:
    raise ValueError("Review changes and run python3 scripts/security.py --update")
print("Verified policy, event links and referrer settings")
