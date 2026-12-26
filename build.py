"""Build the public directory. Nothing outside the named fields goes into a page."""
from pathlib import Path
from html import escape as esc
from urllib.parse import urlencode
from PIL import Image,ImageDraw,ImageFont
import sys,re,json,base64,colorsys,shutil,textwrap
from art import clean,encode,resize,verify

root=Path(__file__).resolve().parent
out=root/'public'
folder=root/'bots'
def read(f):return f.read_text(encoding='utf-8-sig')
def fail(msg):raise SystemExit('Please fix '+msg)
def keys(obj,allowed,where):
 if type(obj)!=dict:fail(where+' needs a list of named fields.')
 for k in obj:
  if k not in allowed:fail(f'{where} has an extra field. Use only {", ".join(allowed)}.')
 for k in allowed:
  if k not in obj:fail(f'{where} is missing the {k} field.')
def plain(s,where):
 if isinstance(s,str) and '<' in s:fail(f'{where} contains the character "<". Remove it or write "less than" instead.')
 if not isinstance(s,str) or re.search(r'[\x00-\x1f<>\u2014]|https?://|@|\{\{',s):fail(where+' needs plain text without links, markup, email addresses or long dashes.')
def valid(s):return isinstance(s,str) and re.fullmatch('[a-z0-9]+(-[a-z0-9]+)*',s)
def csv(s):return [x.strip() for x in s.split(',')] if s else []
def inspect_picture(path):
 try:
  raw=path.read_bytes()
  with Image.open(path) as pic:
   kind=pic.format
   pic.load()
   if kind=='WEBP':verify(raw)
   elif kind=='PNG':
    pos=8
    while pos<len(raw):
     size=int.from_bytes(raw[pos:pos+4],'big')
     chunk=raw[pos+4:pos+8]
     if chunk not in (b'IHDR',b'IDAT',b'IEND',b'PLTE',b'tRNS',b'gAMA',b'cHRM',b'sRGB',b'pHYs',b'bKGD',b'acTL',b'fcTL',b'fdAT'):raise ValueError()
     pos+=size+12
     if chunk==b'IEND':break
    if pos!=len(raw):raise ValueError()
   elif kind=='JPEG':
    if any(tag!='APP0' or not val.startswith(b'JFIF\0') or len(val)!=14 for tag,val in pic.applist) or not raw.endswith(b'\xff\xd9'):raise ValueError()
   elif kind=='GIF':
    if not raw.endswith(b';') or b'!\xfe' in raw or b'!\x01' in raw or b'!\xff' in raw.replace(b'!\xff\x0bNETSCAPE2.0',b''):raise ValueError()
   else:raise ValueError()
   if re.search(rb'(?i)(?:[a-z]:[\\/](?:users|projects|windows)[\\/]|comfyui|workflow|prompt|/(?:home|users)/)',raw):raise ValueError()
 except Exception:fail(path.name+' contains metadata or unreadable image data. Use the picture cleaner before uploading and replace this file with the clean copy.')
def load_bot(f):
 name=f.name
 if not valid(f.stem):fail(name+' needs a short filename in lowercase letters, numbers and hyphens.')
 header,_,bio=read(f).strip().partition('\n\n')
 d={}
 for line in header.splitlines():
  k,sep,v=line.partition(':')
  if not sep or k in d:fail(name+' needs one line per field, with a colon after each field name.')
  d[k]=v.strip()
 d.setdefault('tags','')
 d.setdefault('search','')
 d.setdefault('scenes','')
 keys(d,['name','hook','url','pictures','tags','search','source','more_url','scenes'],name)
 if re.search(r'(?im)^[a-z_]+:\s',bio):fail(name+' has a field after the blank line. Put the fields at the top and only prose below them.')
 if not d['name'] or not d['hook']:fail(name+' needs both a name and a public hook.')
 for field in ('name','hook','source','tags','search'):
  plain(d[field],f'{name} ({field})')
 for line in bio.splitlines():plain(line,f'{name} (bio)')
 if len(bio.split())>100:fail(name+' needs a shorter bio. Keep it under 100 words.')
 m=re.fullmatch(r'https://dreamjourneyai\.com/app/(?:creation|create/bot)/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})/?',d['url'],re.I)
 if not m:fail(name+' needs the DreamJourney link ending in the character ID.')
 d['url']='https://dreamjourneyai.com/app/creation/'+m[1].lower()
 if d['more_url'] and not re.fullmatch(r'https://[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/[\w/.-]*',d['more_url']):fail(name+' needs a plain https link for more_url or leave it empty.')
 for k in ['tags','search','pictures']:
  d[k]=csv(d[k])
  if len(set(d[k]))!=len(d[k]) or '' in d[k]:fail(name+' has a repeated or empty item in '+k+'.')
 if len(d['search'])>20:fail(name+' needs 20 or fewer search words or phrases. Separate them with commas.')
 if len({term.casefold() for term in d['search']})!=len(d['search']):fail(name+' repeats a search phrase. Keep it once.')
 for term in d['search']:
  if len(term)>60 or '|' in term or not any(c.isalnum() for c in term):fail(name+' needs plain search words or short phrases under 61 characters. Remove vertical bars and use commas between phrases.')
 if len(d['tags'])>24:fail(name+' has too many tags. Keep up to 24 short tags.')
 if len({t.casefold() for t in d['tags']})!=len(d['tags']):fail(name+' repeats a tag with different capitalization. Keep it once.')
 for t in d['tags']:
  if len(t)>40 or not t[0].isalnum() or not re.fullmatch(r"[\w][\w +&'’.-]*",t):fail(name+' needs short tags starting with a letter or number. Separate them with commas and remove special characters like | or #.')
 for p in d['pictures']:
  if not re.fullmatch(r'[\w -]+\.(webp|jpg|jpeg|png|gif)',p,re.I) or p not in filenames:fail(name+' needs a matching picture in bots. Check spelling, capitalization and extension.')
 scenes=[]
 for part in filter(None,(x.strip() for x in d['scenes'].split('|'))):
  p,sep,title=(x.strip() for x in part.partition('='))
  if not sep or not title or len(title)>60:fail(name+' needs scenes written as picture.webp = Scene title, with | between scenes and titles up to 60 characters.')
  plain(title,f'{name} (scenes)')
  if not re.fullmatch(r'[\w -]+\.(webp|jpg|jpeg|png|gif)',p,re.I) or p not in filenames:fail(name+' needs a matching scene picture in bots. Check spelling, capitalization and extension.')
  if p in d['pictures'] or p in [q for q,_ in scenes]:fail(name+' lists the same picture twice. Use a separate file for each scene.')
  scenes.append((p,title))
 if len(scenes)>16:fail(name+' has more than 16 scenes. Keep the best ones.')
 d['scenes']=scenes
 return dict(d,bio=bio.strip(),slug=f.stem,collections=[])
filenames=set()
for entry in folder.iterdir():
 if not entry.is_file() or entry.is_symlink() or entry.suffix.lower() not in {'.md','.jpg','.jpeg','.png','.gif','.webp'}:fail(entry.name+' in bots must be a character file or picture.')
 if entry.suffix!='.md':
  inspect_picture(entry);filenames.add(entry.name)

repo=read(root/'repository.txt').strip()
if not re.fullmatch(r'[\w-]+/[\w.-]+',repo):fail('repository.txt. Use the account name, a slash and the repository name.')
owner,project=repo.split('/')
origin='https://'+owner.lower()+'.github.io/'+('' if project.lower()==owner.lower()+'.github.io' else project+'/')
bots={f.stem:load_bot(f) for f in sorted(folder.glob('*.md'))}
if not bots:fail('bots needs at least one character file.')
seen={}
for s,b in bots.items():
 if b['url'] in seen:fail(f'{s}.md and {seen[b["url"]]}.md have the same bot link. Replace the incorrect one.')
 seen[b['url']]=s
try:groups=json.loads(read(root/'collections.json'))
except json.JSONDecodeError as e:fail(f'collections.json near line {e.lineno} or the line above. Check quotes, commas and brackets.')
if type(groups)!=list:fail('collections.json should start and end with square brackets.')
cs={}
for g in groups:
 keys(g,['id','name','description','order'],'collections.json')
 k=g['id']
 if not valid(k) or k in cs:fail('collections.json requires that each collection needs a unique lowercase id using letters, numbers and hyphens.')
 for label in ['name','description']:plain(g[label],'collections.json in '+k)
 if not g['name'] or type(g['order'])!=list or not g['order']:fail('collections.json in '+k+' needs a name and at least one member.')
 for s in g['order']:
  if not valid(s):fail('collections.json in '+k+' has an invalid bot filename in its order.')
  if s not in bots:fail(f'collections.json in {k} lists a missing bot. Check {s}.md in bots or remove its listing.')
  bots[s]['collections'].append(k)
 if len(set(g['order']))!=len(g['order']):fail('collections.json lists a bot twice in '+k+'. Remove the duplicate.')
 cs[k]=g
cover=root/'vids-character-library.png'
inspect_picture(cover)
with Image.open(cover) as im:cover_width,cover_height=im.size
if '--check' in sys.argv:print('All entries are valid.');sys.exit()
if out.is_symlink():fail('public must be a regular output folder.')
if out.exists():shutil.rmtree(out)
(out/'art').mkdir(parents=True)
shutil.copyfile(cover,out/'art'/cover.name)
def luminance(rgb):
 return sum(weight*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for weight,v in zip((.2126,.7152,.0722),rgb))
def palette(im):
 colors=im.convert('RGB').resize((64,64)).quantize(20).convert('RGB').getcolors()
 def score(item):
  count,c=item
  h,s,v=colorsys.rgb_to_hsv(*(x/255 for x in c))
  return count**.42*s**1.4*v*(1.45 if .13<h<.92 else .8)
 h,s,v=colorsys.rgb_to_hsv(*(x/255 for x in max(colors,key=score)[1]))
 light=sum(n*luminance([x/255 for x in c]) for n,c in colors)/4096>.34
 def shade(l,sat):
  return tuple(round(v*255)/255 for v in colorsys.hls_to_rgb(h,l,sat))
 bg=shade(.91 if light else .115,.46)
 ink=shade(.095 if light else .97,.30)
 accent=shade(.255 if light else .755,min(.84,max(.52,s)))
 def hexcode(rgb):return '#'+''.join('%02x'%round(v*255) for v in rgb)
 for rgb in (ink,accent):
  a,b=sorted([luminance(bg),luminance(rgb)])
  if (b+.05)/(a+.05)<4.5:fail('colour contrast check failed. Choose another cover.')
 return ';'.join('--'+k+':'+hexcode(v) for k,v in [('ink',bg),('paper',ink),('accent',accent),('line',accent),('dim',ink)])
motion={}
def clip(path,width=162):
 with Image.open(path) as src:
  frames=[];durations=[]
  step=max(1,(src.n_frames+8)//9)
  for i in range(src.n_frames):
   src.seek(i);src.load()
   if not i%step:
    frames.append(resize(src,width));durations.append(0)
   durations[-1]+=src.info.get('duration') or 80
  for quality in range(45,36,-1):
   blob=encode(frames[0],quality,save_all=True,append_images=frames[1:],duration=durations,loop=0)
   uri=base64.b64encode(blob).decode()
   if not re.search('AKIA|AIza',uri):break
  if re.search('AKIA|AIza',uri) and width>150:return clip(path,width-2)
  return 'data:image/webp;base64,'+uri

images={};tiny={}
def inline(im,q):
 # Vary the WebP quality if its encoded bytes would look like a credential to a scanner.
 for quality in range(q,q-6,-1):
  data=base64.b64encode(encode(im,quality)).decode()
  if not re.search('AKIA|AIza',data):break
 return 'data:image/webp;base64,'+data
for s,b in bots.items():
 b['accent']='#ffc065' if s.startswith('day-dream') else '#ff8794'
 b['theme']=palette(Image.new('RGB',(5,5),b['accent']))
 if not b['pictures']:
  tile=Image.new('RGB',(960,960),b['accent'])
  draw=ImageDraw.Draw(tile)
  title=textwrap.fill(b['name'].encode('latin1','replace').decode('latin1'),15)
  size=min(84,800//max(1,len(title.splitlines())))
  draw.multiline_text((60,70),title,font=ImageFont.load_default(size=size),fill='#101113',spacing=14)
  draw.text((60,850),"Vid's characters",font=ImageFont.load_default(size=40),fill='#101113')
  (out/'art'/(s+'-type-sm.webp')).write_bytes(encode(tile))
  images[s+'-type']=('art/'+s+'-type',960,960,False)
 for i,p in enumerate(b['pictures']+[p for p,_ in b['scenes']]):
  try:
   src=folder/p
   try:
    large=src.read_bytes()
    verify(large)
    if Image.open(src).width>1200 or len(large)>8500000:large=clean(src)
   except (ValueError,IndexError):large=clean(src)
   with Image.open(src) as pic:
    im=resize(pic,480)
    if i==0 and b['pictures']:b['theme']=palette(im)
    thumb=encode(im,82)
    if '--preview' in sys.argv:
     tiny[p]=inline(resize(im,300),65)
     if getattr(pic,'n_frames',1)>1:motion[p]=clip(src)
   stem=f'art/{s}-{i}' if i<len(b['pictures']) else f"art/{s}-scene-{i-len(b['pictures'])+1}"
   (out/(stem+'.webp')).write_bytes(large)
   (out/(stem+'-sm.webp')).write_bytes(thumb)
   with Image.open(out/(stem+'.webp')) as test:
    images[p]=(stem,test.width,test.height,test.n_frames>1)
  except Exception:fail(f'{s}.md has a picture that cannot be read. Try saving it again as a WebP, PNG or JPG.')
def icon(paths):
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths+'"/></svg>'
arrow=icon('M4 12h16m-6-6 6 6-6 6')
shuffle=icon('M3 6h3c5 0 6 12 11 12h4m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q1-3 4-3h3m-3-3 3 3-3 3')
search=icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6')
spark='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 0l2.8 8.8L24 12l-9.2 3.2L12 24l-3.2-8.8L0 12l8.8-3.2z"/></svg>'
mark='<svg viewBox="0 0 44 36" aria-hidden="true"><path fill="currentColor" d="M0 4h10l6 20L28 4h10L19 35H9zM37 15l2 6 5 2-5 2-2 6-2-6-6-2 6-2z"/></svg>'
order=list(dict.fromkeys([s for s in 'qamari amos-taggart yurekari lorie-sting c-537-celeste ares ginny-mctavern neonix orphelia'.split() if s in bots]+list(bots)))
css=read(root/'style.css');js=read(root/'app.js')
footer='<footer>Original characters by Vid. Fan characters belong to their respective owners and are unofficial.</footer>'
def link(key):return '#'+key if offline else prefix+key+'.html'
# Horizontal and vertical focal points for tight gallery crops.
focus={'abram-vale':(0,10),'abigail-vale':(100,10),'vanessa':(95,20),'sophia':(0,24),
 'the-gag-trinity':(53,20),'chizuru-mizuhara-ichinose':(100,10),'cadoc':(4,10),
 'henry':(98,16),'bethany':(3,10),'quint':(17,5),'the-ashery-five':(55,30),
 'elias-and-nathan':(42,15),'the-dragon-strike-force':(50,10),'kaideen':(0,15),
 'serpen':(0,10),'ryu-reeya':(80,10),'the-princess':(50,12),'servette-and-seffore':(50,0),
 'crisvof':(65,10),'suzie':(50,12),'plumb':(45,18),'beth':(49,5),'emiee-karimi':(50,5)}
def art(s,i=0,big=False,hero=False):
 b=bots[s];n=esc(b['name'])
 if not b['pictures']:return f'<span class="letter" style="background:{b["accent"]}" aria-hidden="true">{spark}{n}</span>'
 p=b['pictures'][i];stem,w,h,moving=images[p]
 url=prefix+stem+'.webp'
 label=f'{n}, picture {i+1}' if big else ''
 src=('data-pic="'+esc(p)+'"') if offline else 'src="'+(url if big and not moving else prefix+stem+'-sm.webp')+'"'
 loading='eager' if hero or big and not i else 'lazy'
 x,y=focus.get(s,(50,22))
 html=f'<img {src} style="object-position:{x}% {y}%" width="{w}" height="{h}" alt="{label}" loading="{loading}">'
 if big and moving:html+=f'<button class="play js" data-motion="{esc(p) if offline else url}">Play animation</button>'
 return html
def scene_grid(s):
 b=bots[s]
 if not b['scenes']:return ''
 cards=''
 for p,title in b['scenes']:
  stem,w,h,moving=images[p]
  src=f'data-pic="{esc(p)}"' if offline else f'src="{prefix+stem}-sm.webp"'
  img=f'<img {src} width="{w}" height="{h}" alt="" loading="lazy">'
  # The published card opens the full picture. The offline preview has only small copies.
  cards+=f'<li><a href="{prefix+stem}.webp">{img}<strong>{esc(title)}</strong></a></li>' if not offline else f'<li>{img}<strong>{esc(title)}</strong></li>'
 return f'<section class="scenes"><h2>Scenes <small>{len(b["scenes"])}</small></h2><ul>{cards}</ul></section>'
# Other tags are searchable but don't take up space on profiles or in the filter row.
chip_tags=set('Female|Male|Fantasy|Romance|Sci-fi|Modern|Urban fantasy|Dark fantasy|Comedy|Mystery|Horror|Slice of life|Supernatural|Magic|Elves|Demons|Dragons|Vampires|AI & Robots|Deities|Heroes|Villains|RPG|Scenario|Anime|Games|Girlfriend|Wife|Boyfriend|Medieval'.split('|'))
def visible_tags(tags):return [t for t in tags if t in chip_tags]
def tiles(items,filterable=False,compact=False):
 content=''
 for s in items:
  b=bots[s]
  attrs=f'data-tags="{esc("|".join(visible_tags(b["tags"])))}" data-other="{esc("|".join(t for t in b["tags"] if t not in chip_tags))}" data-search="{esc("|".join(b["search"]))}" data-groups="{"|".join(b["collections"])}" data-source="{esc(b["source"])}" data-info="{esc(b["bio"])}"' if filterable else ''
  hook='' if compact else '<small>'+esc(b['hook'])+'</small>'
  content+=f'''<a class="tile" {attrs} href="{link('b/'+s)}"><span class="poster">{art(s)}</span><strong>{esc(b["name"])}</strong>{hook}</a>'''
 return '<div class="grid">'+content+'</div>'
def options(pairs):return ''.join(f'<option value="{esc(k)}">{esc(v)}</option>' for k,v in pairs)
def group_link(k):return f'<a href="{link("c/"+k)}">{esc(cs[k]["name"])} {arrow}</a>'
def home():
 featured=[s for s in ['suzie','crisvof','beth','plumb','emiee-karimi','camila-restrepo-montoya-chrysoberyl','servette-and-seffore'] if s in bots] or order[:5]
 banners=''.join(f'<a class="feature" href="{link("b/"+s)}" aria-label="{esc(bots[s]["name"])}">{art(s,hero=True)}<span>{esc("Servette & Seffore" if s=="servette-and-seffore" else bots[s]["name"].split()[0])}</span></a>' for s in featured)
 from collections import Counter
 popular=Counter(t for b in bots.values() for t in b['tags'] if t in chip_tags)
 suggestions=''.join(f'<a href="?{urlencode(dict(tag=t))}#gallery">{esc(t)} ({n})</a>' for t,n in popular.most_common(3))
 return f'''<section class="hero" aria-label="Featured portraits">{banners}</section>

 <section id="gallery"><div class="tools"><h2>Gallery <small id="count">{len(bots)}</small></h2>
 <div class="find js">{search}<input id="search" type="search" aria-label="Search characters" placeholder="Search names, tags or stories" maxlength="120" aria-controls="gallery" autocomplete="on"></div>
 <select class="js" aria-label="Filter by collection" id="group"><option value="">All collections</option>{options((k,g['name']) for k,g in cs.items())}</select></div>
 <div class="filters js" role="group" aria-label="Filter by tags"><div id="chips"></div><button id="more" aria-expanded="false" aria-controls="chips">More tags</button><button id="reset" hidden>Clear filters</button></div>
 <div id="status" class="sr" role="status" aria-atomic="true"></div>
 <nav id="sets" aria-label="Collections">{''.join(group_link(k) for k in cs)}</nav>
 <div id="empty" hidden>No matches. {'Try one of these tags '+suggestions if suggestions else 'Try a different search.'}</div>{tiles(order,True)}</section>'''
def collection(k):
 g=cs[k]
 return f'<small class="eyebrow">Collection</small><h1>{esc(g["name"])}</h1><p>{esc(g["description"])}</p>'+tiles(g['order'])
def tag_links(tags):
 tags=visible_tags(tags)
 if not tags:return ''
 links=''.join(f'<a href="{prefix if offline else prefix+"index.html"}?{urlencode(dict(tag=t))}#gallery">{esc(t)}</a>' for t in tags)
 return '<div class="profile-tags" role="group" aria-label="Browse by tag">'+links+'</div>'
def detail(s):
 b=bots[s];n=esc(b['name'])
 links=f'<a class="button" href="{esc(b["url"])}">Meet on DreamJourney {arrow}</a>' if not offline else f'<button class="button" data-offsite>Meet on DreamJourney {arrow}</button>'
 if b['more_url']:links+=f'<a class="button" href="{esc(b["more_url"])}">More {arrow}</a>' if not offline else '<button class="button" data-offsite>More</button>'
 identity=b['name']+' ('+s+'.md)'
 params=urlencode(dict(template='scene-request.yml',title='Scene request for '+identity,bot=identity))
 request=f'<a class="button primary" href="https://github.com/{repo}/issues/new?{esc(params)}">Request a scene {arrow}</a>' if not offline else f'<button class="button primary" data-request="{esc(identity)}">Request a scene {arrow}</button>'
 source='<p class="credit">Fan work based on '+esc(b['source'])+'</p>' if b['source'] else ''
 pics=''.join('<figure>'+art(s,i,big=True)+'</figure>' for i in range(max(1,len(b['pictures']))))
 related=''
 for k in b['collections']:
  g=cs[k];others=[v for v in g['order'] if v!=s]
  if others:
   related+=f'''<section class="related"><div><h2>Also in {esc(g['name'])}</h2><a href="{link('c/'+k)}">See all {len(g['order'])} {arrow}</a></div>{tiles(others,compact=True)}</section>'''
 bio=''.join('<p>'+esc(p)+'</p>' for p in b['bio'].split('\n\n') if p.strip())
 return f'''<article class="{'long' if len(n)>23 or len(b['hook']+b['bio'])>150 else 'short'}"><div class="portraits">{pics}</div><div class="bio">
 {tag_links(b['tags'])}<h1>{n}</h1><p class="hook">{esc(b["hook"])}</p>{bio}
 <div class="actions">{request}<small>Requests are public and require a free GitHub account.</small>{links}</div>{source}</div></article>{scene_grid(s)}{related}'''

mock='''<dialog id="request"><form method="dialog"><small class="eyebrow">Preview only</small><h2>Request a scene</h2><p>Nothing will be sent. Keep requests non-explicit and leave out personal details.</p>
<label>Bot<input id="bot" required></label><label>Scene idea<textarea rows="4" required></textarea></label>
<label>Mood or tone (optional)<select><option>Choose a mood</option><option>Funny</option><option>Cozy</option><option>Romantic</option><option>Tense</option><option>Bittersweet</option></select></label>
<label>Anything to avoid (optional)<textarea rows="2"></textarea></label><button class="button primary" formnovalidate>Close preview</button></form></dialog>'''
shutil.copytree(root/'fonts',out/'fonts')
shutil.copyfile(root/'clean.html',out/'clean.html')
def fonts():
 rules=''
 for name,face,weight in [('Anybody','Anybody',800),('Barlow','Barlow',400),('Barlow-Semi','Barlow',600)]:
  file='fonts/'+name+'.woff2'
  url='data:font/woff2;base64,'+base64.b64encode((root/file).read_bytes()).decode() if offline else prefix+file
  rules+=f'@font-face{{font-family:{face};font-weight:{weight};font-display:swap;src:url("{url}") format("woff2")}}'
 return rules
def page(key,body,title='',pic=''):
 name=esc(title+' | ' if title else '')+"Vid’s characters"
 homeurl='#home' if offline else prefix+'index.html'
 meta=''
 if not offline:
  meta=f'<link rel="canonical" href="{origin+key}.html"><meta property="og:title" content="{name}"><meta property="og:url" content="{origin+key}.html"><meta property="og:type" content="website">'
  if key=='index':
   meta+=f'''<meta property="og:image" content="{origin}art/{cover.name}">
   <meta property="og:image:type" content="image/png"><meta property="og:image:width" content="{cover_width}"><meta property="og:image:height" content="{cover_height}">
   <meta property="og:image:alt" content="Vid’s Character Library, gold lettering over a dragon on black"><meta name="twitter:card" content="summary_large_image">'''
  elif pic:meta+=f'<meta property="og:image" content="{origin+images[pic][0]}-sm.webp"><meta name="twitter:card" content="summary_large_image">'
 else:meta='''<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">'''
 return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{name}</title>{meta}<style>{fonts()}{css}</style></head>
 <body style="{bots[key[2:]]['theme'] if key.startswith('b/') else ''}"><a class="skip" href="#main">Skip to content</a><header><a class="brand" href="{homeurl}">{mark}Vid’s characters</a>
 <button class="js surprise">{shuffle} Surprise me</button></header><main id="main" tabindex="-1">
 <a class="back" href="{homeurl}" {'hidden' if key=='index' else ''}>{arrow} Gallery</a>{body}</main>{footer}
 {mock if offline else ''}<script>{read(root/'search.js') if key=='index' else ''}
{js}</script></body></html>'''
def first(s):return next(iter(bots[s]['pictures']),s+'-type')
offline=False;prefix=''
(out/'index.html').write_text(page('index',home()),encoding='utf8')
prefix='../'
for path,d,fn in [('b',bots,detail),('c',cs,collection)]:
 (out/path).mkdir()
 for k,v in d.items():
  key=path+'/'+k
  image=first(k if path=='b' else v['order'][0])
  prefix='../'
  (out/(key+'.html')).write_text(page(key,fn(k),v['name'],image),encoding='utf8')
  if path=='b':
   # Both URLs use the bot filename. Directory pages need one more ../ for local assets.
   prefix='../../'
   (out/key).mkdir()
   (out/key/'index.html').write_text(page(key,fn(k),v['name'],image),encoding='utf8')
# Pages serves this document from arbitrary depths. Use absolute URLs for all links.
prefix=origin
missing=f'''<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Page unavailable | Vid’s characters</title><style>{fonts()}{css}
main{{max-width:44rem;margin:12vh auto}}main .button{{margin:8px 14px 0 0}}</style></head>
<body><header><a class="brand" href="{origin}">{mark}Vid’s characters</a></header>
<main><small class="eyebrow">404</small><h1>This page is off the shelf.</h1>
<p>The link may have changed, or the character may be taking a break.</p>
<a class="button primary" href="{origin}">Back to the gallery {arrow}</a>
<a class="button" href="{origin}index.html#search">{search} Search characters</a></main>{footer}
<script>if(location.pathname.endsWith('.html/'))location.replace(location.pathname.slice(0,-1)+location.search+location.hash)</script>
</body></html>'''
(out/'404.html').write_text(missing,encoding='utf8')
def build_quiz():
 src=root/'scene-quiz'
 dest=out/'scene-quiz'
 dest.mkdir()
 held=set()
 if '--hold-back' in sys.argv:
  held=set(json.loads(read(Path(sys.argv[sys.argv.index('--hold-back')+1]))))
 for name in ('index.html','quiz.css','quiz.js','rounds.json'):
  shutil.copyfile(src/name,dest/name)
 shutil.copytree(root/'fonts',dest/'fonts')
 for spec in json.loads(read(src/'rounds.json')):
  data,notes=spec['data'],spec['key']
  payload=json.loads(read(src/data))
  lookup=json.loads(base64.b64decode(json.loads(read(src/notes)),validate=True))
  scenes=[s for s in payload['scenes'] if s['bot'] not in held]
  ids=[v['id'] for s in scenes for v in s['versions']]
  if not scenes or len(set(ids))!=2*len(scenes) or len({s['ref'] for s in scenes})!=len(scenes):
   fail(data+' needs distinct scene references and two unique versions per scene.')
  if any(len({lookup.get(v['id']) for v in s['versions']})!=2 for s in scenes) or set(ids)-lookup.keys():
   fail(notes+' does not match the scenes.')
  if len(scenes)==len(payload['scenes']) and set(ids)==lookup.keys():
   for name in (data,notes):shutil.copyfile(src/name,dest/name)
  else:
   payload['scenes']=scenes
   filtered={k:lookup[k] for k in sorted(ids)}
   encoded=base64.b64encode(json.dumps(filtered,separators=(',',':')).encode()).decode()
   (dest/data).write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
   (dest/notes).write_text(json.dumps(encoded)+'\n',encoding='utf8')
build_quiz()
if '--preview' in sys.argv:
 offline=True;prefix=''
 body='<div id="home">'+home()+'</div>'
 for path,d,fn in [('b',bots,detail),('c',cs,collection)]:
  for k,v in d.items():body+=f'<template id="{path}/{k}" data-title="{esc(v["name"])}" data-theme="{v.get('theme','')}">{fn(k)}</template>'
 fallback=''
 for s in order:
  b=bots[s]
  photo=''
  if b['pictures']:
   with Image.open(folder/first(s)) as im:
    uri=inline(resize(im,96),48)
    photo=f'<img alt="" src="{uri}">'
  fallback+=f'<section>{photo}<h2>{esc(b["name"])}</h2><p>{esc(b["hook"])}</p><p>{esc(b["bio"])}</p></section>'
 body+='<dialog id="offline"><h2>Offline preview</h2><p>This button opens DreamJourney on the published site.</p><form method="dialog"><button>Close</button></form></dialog>'
 for family in ['anybody','barlow']:
  body+='<template class="licence">'+esc(read(root/'fonts'/(family+'-OFL.txt')))+'</template>'
 body+='<noscript><style>#home,.surprise{display:none}</style>'+fallback+'</noscript>'
 body+='<div id="view" hidden></div><script type="application/json" id="pics">'+json.dumps([tiny,motion])+'</script>'
 preview=Path(sys.argv[sys.argv.index('--preview')+1])
 preview.write_text(page('index',body),encoding='utf8')
 if preview.stat().st_size>=11000000:fail('the preview is too large. Lower the small picture quality.')
print('Built',len(bots),'profiles and',len(cs),'collections.')
