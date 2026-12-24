from pathlib import Path
from PIL import Image,ImageOps,ImageSequence
import io,struct
def verify(blob):
 if blob[:4]!=b'RIFF' or blob[8:12]!=b'WEBP' or int.from_bytes(blob[4:8],'little')+8!=len(blob):raise ValueError('Invalid WebP picture')
 def chunks(b):
  while b:
   k,n=struct.unpack('<4sI',b[:8])
   if k not in (b'VP8 ',b'VP8L',b'VP8X',b'ALPH',b'ANIM',b'ANMF') or len(b)<8+n:raise ValueError('Unexpected picture metadata')
   if k==b'ANMF':chunks(b[24:8+n])
   b=b[8+n+(n%2):]
 chunks(blob[12:])
def resize(frame,w):
 im=ImageOps.exif_transpose(frame).convert('RGBA')
 if im.width>w:im=im.resize((w,round(im.height*w/im.width)),Image.Resampling.LANCZOS)
 im.info.clear()
 return im
def encode(im,q=85,**kwargs):
 out=io.BytesIO()
 im.save(out,'WEBP',quality=q,method=4,**kwargs)
 blob=out.getvalue()
 verify(blob)
 return blob
def clean(path):
 with Image.open(path) as im:
  if getattr(im,'n_frames',1)>1 and im.n_frames<=160:
   frames=[];dur=[]
   for frame in ImageSequence.Iterator(im):
    frames.append(resize(frame, min(800,int((78000000/im.n_frames*frame.width/frame.height)**.5))))
    dur.append(frame.info.get('duration') or 90)
   blob=encode(frames[0],77,save_all=True,append_images=frames[1:],duration=dur,loop=0)
   if len(blob)<=8500000:return blob
   im.seek(0)
  return encode(resize(im,1200),89)
if __name__=='__main__':
 import sys
 for name in sys.argv[1:]:
  src=Path(name)
  out=src.with_suffix('.clean.webp')
  out.write_bytes(clean(src))
  print('Clean picture saved as',out.name)
