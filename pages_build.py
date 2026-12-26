"""Cloudflare Pages — keep npm run build and dist; also produce site."""
import importlib.util,os,sys,subprocess,shutil,tempfile
from pathlib import Path
if Path('dist').exists():
    raise SystemExit('Use a clean build directory. dist/ is already present.')
preview=os.getenv('CF_PAGES_BRANCH','')!='main'
with tempfile.TemporaryDirectory(prefix="da-libs-") as deps:
    env=dict(os.environ)
    if not all(importlib.util.find_spec(name) for name in ('markdown_it','yaml','pygments')):
        subprocess.run([sys.executable,'-m','pip','install','--disable-pip-version-check',
                        '--target',deps,'-r','requirements.txt'],check=True)
        env['PYTHONPATH']=deps+os.pathsep+env.get('PYTHONPATH','')
    subprocess.run([sys.executable,'build.py','--demo' if preview else '--cloud'],check=True,env=env)
if preview:
    # Only the static local demo is public in previews. Keep the live API out.
    Path('site/_headers').open('a').write('\n/*\n  X-Robots-Tag: noindex, nofollow\n')
    Path('site/robots.txt').write_text('User-agent: *\nDisallow: /\n')
    Path('site/v7-preview.txt').write_text('DevAhmad V7 preview. Local data only.\n')
shutil.copytree('site','dist')
print('DevAhmad V7', 'local preview' if preview else 'production', 'built to dist/')
