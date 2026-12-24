"""Rebuild the offline edition using the standard library, without a network."""
import base64
from pathlib import Path
ROOT = Path(__file__).resolve().parent
def read(name):
    return (ROOT / name).read_text(encoding='utf-8')
def embed(name):
    return base64.b64encode((ROOT / name).read_bytes()).decode()
scripts = ['data','terrain','props','animals','game','display','panels','controls']
js = '\n'.join(read(f'src/{part}.js') for part in scripts)
css = read('src/style.css')
for font in ('Jersey10','Nunito-Bold'):
    css = css.replace(f'@{font}@',embed('fonts/'+font+('.woff2' if font=='Jersey10' else '.woff')))
licences = '\n'.join(read(f'fonts/{font}-OFL.txt') for font in ['Jersey10','Nunito'])
page = read('src/index.html').replace('/*CSS*/',css).replace('/*JS*/',js).replace('/*OFL*/',licences)
# Keep the original repository URL and the default static site entry in sync.
for output in ('index.html', 'Main.html'):
    (ROOT / output).write_bytes(page.encode('utf-8'))
