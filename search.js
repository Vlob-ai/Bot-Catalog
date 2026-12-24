// No requests or model at query time. All inputs are public catalog fields.
function gallerySearch(cards, collections) {
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
  .replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
  .replace(/\bnon human\b/g,'nonhuman').replace(/\bsci fi\b/g,'scifi')
  .replace(/\bd (?:and )?d\b/g,'dnd').replace(/\bdr who\b/g,'doctor who');
 const stem=w=>w.length<4?w:w.replace(/oes$/,'o').replace(/ies$/,'y')
  .replace(/(ch|sh|x|ss)es$/,'$1').replace(/([^siu])s$/,'$1')
  .replace(/^(.{4,}?)ing$/,'$1').replace(/^(.{4,}?)ed$/,'$1');
 const stop=new Set(('a an the of and or in at by for to on into from as out is are was were be being been who whom whose that which what where how why when can could would should will have has had does do did it its this thats some someone somebody something anyone anybody one just once with about like need needs want wants looking find show give please any really very up down around get getting got going lets also maybe there here i im id my me you your we our us they their them bot bots character characters chat roleplay rp').split(' '));
 // These compound descriptions are much more precise than their individual parts.
 const compounds=new Map([
  ['femboy','feminine man'],['stepmom','step mother'],
  ['single mom','single mother'],['single dad','single father'],['bff','best friend'],
  ['next door','neighbor'],['comic relief','comedy'],
  ['science fiction','scifi'],
  ['post apocalyptic','postapocalyptic'],['time traveller','time traveler'],
  ['shape shifter','shapeshifter'],['were wolf','werewolf'],['super hero','superhero'],
  ['super heroes','superheroes'],['work mate','coworker']
 ]);
 const aliases=new Map();
 function topic(...rows){
  for(const row of rows){
   const keys=row.split(' ').map(stem);
   for(const key of keys)aliases.set(key,new Set([...(aliases.get(key)||[]),...keys]));
  }
 }
 // Temperament and tone
 topic('funny humor humour humorous comedy comic comedic hilarious silly goofy',
  'cheer cheerful happy upbeat bubbly lively sunny joyous uplifting positive optimistic','energetic hyper excitable peppy',
  'grumpy cranky irritable grouchy gruff surly moody','angry mad furious rage temper',
  'wholesome cozy cosy heartwarming comforting warmth comfort gentle','kind caring sweet compassionate nurturing supportive','encourage encouraging cheer support comfort console reassure motivate inspiring',
  'reserved quiet introvert introverted shy withdrawn','outgoing extrovert extroverted sociable',
  'mischievous playful teasing cheeky prankster','sassy sarcastic witty snarky sharp',
  'jealous possessive obsessive obsessed yandere','chaotic chaos erratic unpredictable eccentric','cold aloof distant frosty detached',
  'tsundere tsun','confident bold assertive','arrogant smug cocky conceited pompous',
  'sad melancholy depressed gloomy wistful','anxious nervous insecure worried anxiety',
  'lonely loneliness isolated solitude','mysterious enigmatic secretive','creepy eerie uncanny unsettling spooky',
  'dangerous deadly lethal','brave fearless courageous','stubborn determined persistent relentless',
  'smart clever intelligent intellectual genius brilliant','loyal faithful devoted','strong powerful strength strongest mighty',
  'rich wealthy affluent luxury','older mature elder elderly retired','handsome attractive beautiful pretty','protective protect guardian protector defend')
 // People and bonds. General words expand in one direction below.
 topic('man men male guy dude boy','woman women female girl lady',
  'wife wives waifu wifey','husband hubby husbando','boyfriend bf','girlfriend gf','crush admirer attraction','couple partners pairing',
  'mom mum mother mama maternal','dad father papa paternal','sister sis','brother bro',
  'family relatives','friend friendship buddy pal bestie','trust loyal dependable trustworthy','lonely lonesome solitude','roommate flatmate housemate',
  'coworker colleague workmate','neighbor neighbour','enemy rival nemesis adversary foe',
  'romance romantic lover love','dating date','moving move relocation relocate','living live','married marriage wedding bride groom spouse','arranged matchmaking assigned matchmaker','engaged engagement betrothed fiance fiancee',
  'breakup separated divorce divorced','cheating unfaithful infidelity','fake pretend simulated mock',
  'pair duo two doubles','trio three','ensemble cast group multiple')
 // Professions and roles
 topic('boss ceo employer executive manager supervisor director','workplace office corporate job work employee',
  'business company corporation','assistant secretary aide','lawyer attorney defender','politician politics political',
  'teacher educator instructor professor tutor teach','student pupil classmate','doctor physician medic medical',
  'therapist psychologist counselor counsellor therapy','artist painter painting','singer vocalist musician bard music',
  'actress actor acting performer','celebrity famous idol fame starlet','gamer gaming esports','streamer influencer',
  'scientist researcher research','engineer inventor tinkerer engineering','mechanic repair fixer',
  'bartender barkeep','barista cafe coffee','detective investigator sleuth investigation',
  'assassin hitman killer','criminal outlaw thief','mafia mob gangster','bodyguard guard security protector',
  'fighter warrior combat battle fighting','soldier military army','knight paladin champion',
  'marksman sniper sharpshooter','hunter slayer','cowboy gunslinger western','traveler traveller wanderer adventurer explorer',
  'royal royalty noble nobility','king monarch ruler','queen monarch ruler','hero heroine superhero superheroine',
  'villain villainess antagonist evil','heroic hero rescue save saving','antihero vigilante')
 // Beings and magic
 topic('demon demonic devil imp incubus succubus','angel celestial angelic','god goddess deity divine demigod',
  'vampire vamp vampiric dhampir','werewolf werewolves lycanthrope lycan','dragon draconic','orc orcish','goblin goblinoid','cat feline','wolf lupine',
  'elf elves elven elvish','dwarf dwarves dwarven','fae fey fairy faerie','ghost spirit phantom specter spectre',
  'alien extraterrestrial otherworldly','animal pet creature','human person mortal','nonhuman humanoid',
  'ai android robot robotic cyborg synthetic artificial','wizard mage witch sorcerer sorceress magician spellcaster',
  'magic magical spells sorcery witchcraft','shapeshifter shapeshifting transformation transform turned became',
  'divination oracle fortune prophecy seer','phone cellphone smartphone mobile')
 // Settings and genres
 topic('urban city metropolis','rural countryside country','village town','ocean sea sailing nautical',
  'forest woods woodland','snow ice winter frozen','college university campus','school academy classroom',
  'home house domestic','tavern pub bar','modern contemporary present','ancient antiquity',
  'futuristic future','scifi sciencefiction','cyberpunk cyber','apocalypse apocalyptic postapocalyptic doomsday',
  'supernatural paranormal occult','horror scary terrifying frightening','grim gritty bleak',
  'mystery suspense thriller','adventure quest journey','isekai otherworld','medieval middleages',
  'simulation simulator sim','rpg roleplaying','gaming game videogame','anime manga shonen shounen',
  'manga manhua','multiverse parallel alternate','time temporal','space cosmic galactic')
 const broader={
  spouse:'wife husband',marriage:'married wife husband wedding',romantic:'romance love date marriage',partner:'boyfriend girlfriend spouse fiance',parent:'mother father',
  sibling:'sister brother twins',child:'son daughter',royalty:'king queen princess prince duchess',
  romance:'boyfriend girlfriend wife husband',mythology:'god goddess deity',
  monster:'werewolf vampire demon dragon creature nonhuman',superhero:'heroes',celebrity:'star',rescue:'save saving protect',author:'writer poet',leader:'boss ruler president captain',school:'teacher student',family:'mother father sister brother son daughter',
  fantasy:'elf magic dragon fae wizard',weapon:'sword blade gun',sport:'skating football derby surfing',
  technology:'robot computer hacker',fandom:'anime',adventure:'exploration explorer',
  companion:'partner friend familiar',comfort:'comforting caring gentle supportive listener',
  dangerous:'deadly lethal threatening villain assassin',outlaw:'bandit criminal robber',
  fashionable:'stylish fashion model',creative:'art artist music writing',bad:'rebel rebellious criminal outlaw',
  fighting:'battle fight combat warrior',magic:'magical spell wizard witch mage',healer:'doctor medical medic',
  prisoner:'captive captivity trapped jail',nature:'outdoors forest wilderness',animal:'pet wildlife beast'
 };
 for(const [key,words] of Object.entries(broader)){
  const root=stem(key);
  aliases.set(root,new Set([...(aliases.get(root)||[]),...words.split(' ').map(stem)]));
 }
 // Public source titles and unambiguous series aliases.
 const series=[
  ['sword art online','sao swordartonline'],['lord of the rings','lotr tolkien'],
  ['a court of thorns and roses','acotar'],['honkai star rail','hsr starrail'],
  ['zenless zone zero','zzz'],['league of legends','lol'],['one punch man','opm onepunch'],
  ['doctor who','dw drwho doctorwho'],['forgotten realms','dnd dungeons dragons'],
  ['baldurs gate','bg3 baldursgate dnd'],['genshin impact','genshinimpact'],
  ['rent a girlfriend','kanokari'],['supernatural','spn'],['the inheritance cycle','eragon'],
  ['shonen jump','shounen']
 ];
 // Only vetted misspellings. Nearest-word correction can replace an unrelated
 // real word with a name. Keep literal hits ahead of spelling suggestions.
 const spelling=new Map();
 for(const line of [
  'tsundere tsundare tsundre tsudere tsundera tsunderi sundere',
  'yandere yandare yandre yander yandera','isekai isekia isikai ieskai',
  'genshin genshn gensin gensihn genshinimpac genshinn ganshin genhsin',
  'honkai honkia honki','pokemon pokmon pokeamon','baldurs baldars',
  'succubus succubas succubis sucubus succubuss','incubus incubas incubis incbus',
  'superhero superheroe superheros superheo superheroos','heroes heros heores',
  'witch whitch wicth','princess prinsess','goddess godess goddes',
  'assassin assasine','bard barrd','cyberpunk cyberpnuk',
  'vampire vampyre vampier vamprie vampir vapmire vamipre vampre',
  'werewolf warewolf werewlf werwolf werewold','wizard wizzard wisard',
  'demon deamon','dragon dragn drgaon','ghost gohst ghots',
  'angel angelll','elf elfe','cyborg cybrog','android andriod','robot robott',
  'magic maigc magick','fantasy fantasty fantacy fantay fansaty fanatsy fantatsy',
  'romance romnace romace romanse','horror horor horrer','comedy commedy comdey',
  'cyberpunk cyberpnk cyperpunk cyberpuk','supernatural supernatual supernatrual',
  'medieval medival mideval mediaeval','mystery mistery mystrey','adventure adventur adveture',
  'knight knigth knght','assassin assasin assasain asassin','warrior worrior warrier',
  'princess princesse pricness pincess','girlfriend girlfreind girlfrend girlfiend girfriend',
  'boyfriend boyfreind boyfrend boyfiend','friend freind frend','wife wiffe',
  'husband husbnd husban husbad','roommate roomate roommmate','neighbor neigbor neighboor',
  'teacher techer teachr','doctor docter','detective detecitve dectective',
  'therapist therapst therpaist','scientist scientest','protective protectve protetive',
  'wholesome wholesom wholsome','lonely lonley','grumpy grmpy','strong stong',
  'camila camilla camlia','yurekari yurikari yurekri yurikary','jaiden jaden jayden',
  'crisvof crisvov crisvoph krisvof','chrysoberyl crysoberyl chrysoberl','ningguang ninguang',
  'tighnari tignari','mizuhara mizuharra','zeomara zeomra','zephyra zefyra zefira zephira','saphira safira saphyra',
  'yukime yukimi','selina selena','cassidy cassady','suzie susie','kaitlyn katelyn',
  'quintessa quintesa','aelynn aelyn','emiee emie',
  'giada giadda','lyric lyrik','kaelan kaelen',
  'seraphina serafina','sophia sofia','kaideen kaiden','sachiel sakiel','helena hellena','neonix neonx'
 ]){
  const [word,...variants]=line.split(' ');
  for(const variant of variants)spelling.set(variant,word);
 }
 const terms=new Map(),roots=new Map();
 function add(index,key,doc,weight){
  if(!index.has(key))index.set(key,new Map());
  const postings=index.get(key);
  postings.set(doc,Math.max(weight,postings.get(doc)||0));
 }
 const docs=cards.map((card,index)=>{
  const name=normalize(card.querySelector('strong').textContent);
  const tags=card.dataset.tags.split('|').filter(Boolean);
  const groups=card.dataset.groups.split('|').filter(Boolean);
  const doc={card,index,name,tags,groups,phrases:new Set(),labels:new Set()};
  function field(value,weight){
   const text=normalize(value);
   if(!text)return;
   for(const word of text.split(' ')){
    add(terms,word,doc,weight);
    add(roots,stem(word),doc,weight);
   }
   if(weight>=9){
    doc.phrases.add(text);
    if(text.includes(' '))add(terms,text.replaceAll(' ',''),doc,weight);
   }
  }
  field(name,24);
  for(const tag of [...tags,...card.dataset.other.split('|')]){
   field(tag,11);
   doc.labels.add(normalize(tag));
  }
  for(const word of card.dataset.search.split('|'))field(word,10);
  for(const key of groups)field(collections.get(key),13);
  const source=normalize(card.dataset.source);
  field(source,14);
  for(const [title,short] of series)if(source.includes(title)){
   for(const alias of short.split(' '))field(alias,14);
  }
  field(card.querySelector('small').textContent,6);
  field(card.dataset.info,3);
  return doc;
 });
 function matches(word,last){
  const best=new Map();
  function include(list,factor,cap=Infinity){
   if(list)for(const [doc,weight] of list){
    const score=Math.min(weight,cap)*factor;
    best.set(doc,Math.max(best.get(doc)||0,score));
   }
  }
  const base=stem(word);
  include(terms.get(word),1);
  include(roots.get(base),.94);
  for(const alias of aliases.get(base)||[])if(alias!==base)include(roots.get(alias),.66,13);
  if(last&&(!terms.has(word)||word.length<=3))for(const [key,list] of terms)if(key.startsWith(word)&&key!==word)include(list,.74);
  if(!terms.has(word)&&spelling.has(word))include(terms.get(spelling.get(word)),.84);
  return best;
 }
 const broad=new Set('male man men boy guy dude he him woman women girl lady female she her human modern fantasy'.split(' '));
 function rank(value){
  const text=normalize(value.slice(0,120));
  const q=compounds.get(text)||text;
  if(!value.trim())return docs.map(doc=>({doc,full:true}));
  const tokens=q.split(' ').filter(Boolean);
  const words=[...new Set(tokens.filter(w=>!stop.has(w)))];
  if(!words.length)return [];
  const rows=new Map();
  const gender=words.find(w=>/^(male|man|guy|boy|men|female|woman|lady|girl|women)$/.test(w));
  const wanted=gender&&(/^(male|man|guy|boy|men)$/.test(gender)?'male':'female');
  for(const word of words){
   const found=matches(word,word===tokens.at(-1)&&!/\s$/.test(value));
   const specificity=1+Math.log((docs.length+1)/(found.size+1))*.25;
   for(const [doc,weight] of found){
    if(!rows.has(doc))rows.set(doc,{doc,score:0,hits:0});
    const row=rows.get(doc);
    // A lone fragment of a title, source or sentence doesn't justify a close match.
    const key=spelling.get(word)||word;
    const descriptive=aliases.has(stem(key))&&weight>=5;
    if(!broad.has(stem(word))&&(doc.labels.has(key)||doc.name===key||descriptive))row.specific=true;
    row.hits++;row.score+=weight*specificity;
   }
  }
  const ranked=[...rows.values()].filter(r=>{
   if(r.hits===words.length)return true;
   if(wanted&&r.doc.labels.has(wanted==='male'?'female':'male')&&!r.doc.labels.has(wanted))return false;
   return r.specific||r.hits>=2;
  });
  for(const row of ranked){
   const {name,groups,phrases}=row.doc;
   row.full=row.hits===words.length;
   if(name===q)row.score+=1000;
   else if(name.startsWith(q))row.score+=35;
   if(phrases.has(q))row.score+=12;
   if(wanted&&row.doc.labels.has(wanted))row.score+=8;
   if(row.doc.labels.has(q))row.score+=6;
   if(groups.some(k=>normalize(collections.get(k)).replace(/ collection$/,'')===q))row.score+=30;
  }
  return ranked.sort((a,b)=>b.hits-a.hits||b.score-a.score||a.doc.index-b.doc.index);
 }
 return {docs,rank,normalize};
}
