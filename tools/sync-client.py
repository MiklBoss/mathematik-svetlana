"""Sync the cache-safe entry point after editing the client, QR camera or worker."""
import hashlib,re
from pathlib import Path

root=Path(__file__).resolve().parents[1]
client=(root/'family-learning.js').read_bytes().replace(b'\r\n',b'\n')
(root/'family-learning.js').write_bytes(client)
(root/'family-learning-v3.js').write_bytes(client)
html=root/'index.html'
html.write_bytes(re.sub(rb'family-learning-v3\.js\?v=[0-9a-f]+',b'family-learning-v3.js?v='+hashlib.sha256(client).hexdigest()[:12].encode(),html.read_bytes()))
worker=root/'sw.js';source=worker.read_text(encoding='utf-8')
normalized=re.sub(r"const CACHE='[^']+'", "const CACHE='STAMP'",source,count=1)
stamp=hashlib.sha256(client+(root/'family-qr.js').read_bytes()+normalized.encode()).hexdigest()[:12]
worker.write_text(re.sub(r"const CACHE='[^']+'", "const CACHE='mathematik-svetlana-family-qrfix-"+stamp+"'",source,count=1),encoding='utf-8')
print('client and PWA cache synchronized')
