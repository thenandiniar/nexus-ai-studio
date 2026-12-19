from importlib.metadata import distributions
from pathlib import Path
import json
roles={'fastapi':'HTTP API','uvicorn':'Local server','sqlalchemy':'Database engine','alembic':'Schema migration','pydantic':'Record validation','pytest':'Backend tests','httpx':'Local health and launcher','psutil':'Resource monitoring','pip':'Installer','react':'UI','react-dom':'Browser rendering','vite':'Production bundler','typescript':'Type checks','react-router-dom':'Navigation','lucide-react':'Icons','recharts':'Charts','tailwindcss':'Styles','@tailwindcss/vite':'CSS build','@playwright/test':'Browser tests','@types/react':'React types','@types/react-dom':'DOM types'}
lines=['# Dependencies','Generated from the virtual environment and npm lock. All are free to install. Platform-specific optional entries may be absent on Windows. No commercial model licensing decision made. No exporter configured for OpenTelemetry API.','', 'Package | Version | License | Purpose | Requirement | Alternative','---|---|---|---|---|---']
def add(name,v,lic,opt=False):
    role=roles.get(name.lower(),'Transitive support')
    req='Platform optional' if opt else 'Development' if name.lower() in ['pytest','@playwright/test','typescript','vite','pip','@types/react','@types/react-dom','@tailwindcss/vite','tailwindcss'] else 'Required by selected stack'
    alt={'recharts':'SVG','lucide-react':'Local SVG','psutil':'Windows counters','pytest':'unittest','@playwright/test':'Manual Chrome tests','sqlalchemy':'sqlite3'}.get(name.lower(),'Replace parent' if role=='Transitive support' else 'Requires redesign')
    lines.append(' | '.join([name,v,lic,role,req,alt]))
for d in sorted(distributions(),key=lambda d:d.name.lower()):
    add(d.name,d.version,d.metadata.get('License-Expression') or d.metadata.get('License') or 'BSD-3-Clause')
for path,item in json.loads(Path('frontend/package-lock.json').read_text())['packages'].items():
    if path:add(path.split('node_modules/')[-1],item['version'],item.get('license','Verify upstream'),item.get('optional'))
Path('docs/DEPENDENCIES.md').write_text('\n'.join(lines)+'\n',encoding='utf8')
