"""Restore the original 1920x1080 video from two transport parts."""
import hashlib
from pathlib import Path
base=Path(__file__).resolve().parent
target=base/'Yujian-Promo.mp4'
data=b''.join((base/'master'/f'Yujian-Promo.mp4.{i:03d}').read_bytes() for i in (1,2))
if hashlib.sha256(data).hexdigest()!='20b757134e6f531994b703eb1a26def9c3a0ecc4beb2071ed14854ac77b4c649':
    raise ValueError('Incomplete video. Download both parts from the same commit.')
if not target.exists():
    target.write_bytes(data)
elif target.read_bytes()!=data:
    raise FileExistsError('A different video already exists. Choose a clean directory.')
print('Verified 1080p master:',target)
