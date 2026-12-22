"""Check the proposed single-file planner against the last published data."""
import json, re, subprocess, sys
from pathlib import Path
from datetime import date

def read(html):
    data = json.loads(html.split('id="edition">',1)[1].split('</script>',1)[0])
    events = {}
    for e in data['events']:
        key = e['id']
        if not re.fullmatch(r'[a-zA-Z0-9_-]+', key) or key in events or key in ('__proto__','constructor','prototype'):
            raise ValueError(f'Duplicate or invalid event ID {key}')
        if not e['dateKeys'] or any(not data['start'] <= d <= data['end'] or date.fromisoformat(d).isoformat()!=d for d in e['dateKeys']):
            raise ValueError(f'Invalid dates for {key}')
        events[key] = e
    return data['storageKey'],events

def check(before,after):
    old_key,old=read(before)
    new_key,new=read(after)
    if new_key!=old_key:
        raise ValueError('Storage key changed. Migrate existing data first.')
    for token in ["hiddenKey=storageKey+'-hidden'", "itineraryKey=storageKey+'-itinerary'","localStorage.getItem(storageKey)","localStorage.setItem(storageKey,", "localStorage.getItem(hiddenKey)","localStorage.getItem(itineraryKey)"]:
        if token not in after:
            raise ValueError('Review storage compatibility for '+token)
    if re.search(r'localStorage\.clear\s*\(',after):
        raise ValueError('Unexpected storage reset')
    for key,e in old.items():
        if key not in new:
            raise ValueError(f'Published event ID missing or renamed: {key}')
        candidate=new[key]
        if e['name']!=candidate['name'] and e.get('url')!=candidate.get('url'):
            raise ValueError(f'Possible ID reuse for {key}. Review identity before changing both title and URL.')
        lost=set(e['dateKeys'])-set(candidate['dateKeys'])
        if lost:
            raise ValueError(f'Itinerary dates removed from {key}: {sorted(lost)}')
    print(f'{len(old)} published IDs retained, {len(new)-len(old)} added.')

if __name__=='__main__':
    after=Path('index.html').read_text()
    for ref in set(sys.argv[1:]):
        check(subprocess.check_output(['git','show',ref+':index.html'],text=True),after)
