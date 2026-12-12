(async()=>{
const $=id=>document.getElementById(id); let chapters=[];
const prefs={get(k,d){try{return localStorage.getItem(k)||d}catch{return d}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
let size=Math.min(36,Math.max(22,Number(prefs.get('to-leo-size',27))||27));
function applyPrefs(){document.documentElement.style.setProperty('--reader-size',size+'px');$('smaller').disabled=size<=22;$('larger').disabled=size>=36;prefs.set('to-leo-size',size)}
$('smaller').onclick=()=>{size=Math.max(22,size-2);applyPrefs()};$('larger').onclick=()=>{size=Math.min(36,size+2);applyPrefs()};applyPrefs();

// Load user-provided font files locally; save to browser storage when permitted.
const customFonts=[{key:'narration',family:'Simple Handmade Reader',name:'Simple Handmade'},{key:'dialogue',family:'Please Write Me A Song Reader',name:'Please write me a song'}];
for(const config of customFonts){
  const input=$('font-'+config.key), status=$('status-'+config.key), key='to-leo-personal-font-'+config.key;
  let active=null;
  async function loadFont(data,save){
    const face=new FontFace(config.family,'url('+JSON.stringify(data)+')',{weight:'400',style:'normal'});
    await face.load();
    if(active)document.fonts.delete(active);document.fonts.add(face);active=face;
    status.classList.add('ready');status.textContent=config.name+' loaded.';
    if(save){try{localStorage.setItem(key,data);status.textContent+=' Saved on this device.'}catch(e){status.textContent+=' Select again after reopening if needed.'}}
    progress();
  }
  input.addEventListener('change',async()=>{const file=input.files&&input.files[0];if(!file)return;status.classList.remove('ready');if(!/\.(ttf|otf|woff2?)$/i.test(file.name)){status.textContent='Please extract the ZIP and select a font file.';return}if(file.size>3000000){status.textContent='Please select a font file under 3 MB.';return}try{const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});await loadFont(data,true)}catch(e){status.textContent='Could not load this font. Please try the original TTF or OTF file.'}});
  try{const data=localStorage.getItem(key);if(data&&data.startsWith('data:'))loadFont(data,false).catch(()=>{status.textContent='Saved font could not load; please select it again.'})}catch(e){}
}

const envelope=$('envelope'), polaroid=$('polaroid');
envelope.onclick=()=>{if(envelope.classList.contains('open'))return;envelope.classList.add('open');envelope.setAttribute('aria-expanded','true');const reveal=()=>{envelope.hidden=true;polaroid.hidden=false;$('hint').textContent='Tap the photo to put it back';if(!$('app').classList.contains('reader-mode'))polaroid.focus({preventScroll:true})};if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)reveal();else setTimeout(reveal,480)};
polaroid.onclick=()=>{polaroid.hidden=true;envelope.classList.remove('open');envelope.setAttribute('aria-expanded','false');envelope.hidden=false;$('hint').textContent='Tap to open the envelope';envelope.focus({preventScroll:true})};
try {
  const response=await fetch('chapters.json',{cache:'no-cache'});
  if(!response.ok)throw new Error('Chapter index unavailable');
  chapters=await response.json();
  if(!Array.isArray(chapters)||chapters.some((c,i)=>!c.id||!c.file||!c.title||c.n!==i+1))throw new Error('Invalid chapter index');
} catch(error) {
  $('chapter-list').textContent='Could not load chapters. Please refresh the page.';
  return;
}
for(const c of chapters){const li=document.createElement('li'),a=document.createElement('a');a.className='chapter-link';a.href='#'+c.id;const n=document.createElement('span');n.className='chapter-number';n.textContent=String(c.n).padStart(2,'0');const wrap=document.createElement('span');const l=document.createElement('span');l.className='chapter-label';l.textContent='Chapter '+c.n;const title=document.createElement('span');title.className='chapter-name';title.textContent=c.title;wrap.append(l,title);const arrow=document.createElement('span');arrow.className='arrow';arrow.textContent='›';arrow.setAttribute('aria-hidden','true');a.append(n,wrap,arrow);li.append(a);$('chapter-list').append(li)}
function appendInline(el,text){for(const part of text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)){if(part.startsWith('**')&&part.endsWith('**')&&part.length>4){const b=document.createElement('strong');b.textContent=part.slice(2,-2);el.append(b)}else if(part.startsWith('*')&&part.endsWith('*')&&part.length>2){const i=document.createElement('em');i.textContent=part.slice(1,-1);el.append(i)}else el.append(document.createTextNode(part))}}
function addParagraph(raw,story=$('story')){const text=raw.trim();if(!text)return;if(text==='***'||text==='* * *'){const p=document.createElement('p');p.className='scene';p.textContent='· ♡ ·';p.setAttribute('aria-label','Scene break');story.append(p);return}const tag=text.match(/^([ELFADO]T?)\|/);if(!tag){const p=document.createElement('p');appendInline(p,text);story.append(p);return}const code=tag[1],content=text.slice(tag[0].length),speaker={E:'ellie',L:'leo',F:'fiora',A:'aiden',D:'dad',O:'owner'}[code[0]];for(const part of content.split(/("[^"]*")/g)){if(!part.trim())continue;const p=document.createElement('p');if(part.startsWith('"')&&part.endsWith('"')){p.className='bubble '+speaker+(code.endsWith('T')?' message':'');p.setAttribute('aria-label',({ellie:'Ellie',leo:'Leo',fiora:'Fiora',aiden:'Aiden',dad:"Leo's father",owner:'Shop owner'}[speaker])+(code.endsWith('T')?' text message: ':' says: ')+part.slice(1,-1));appendInline(p,part)}else{appendInline(p,part.trim())}story.append(p)}}
function renderLoaded(){const c=chapters.find(c=>'#'+c.id===location.hash);$('app').classList.toggle('reader-mode',!!c);$('progress').hidden=!c;document.title=c?c.title+' — To Leo,':'To Leo, — With love, Ellie';if(c){$('reader-label').textContent='Chapter '+String(c.n).padStart(2,'0');$('reader-title').textContent=c.title;$('story').replaceChildren();let target=$('story');for(const text of c.text.split(/\n\s*\n/)){if(text.trim()==='— Léo —'&&target===$('story')){const section=document.createElement('section'),heading=document.createElement('h2');section.className='leo-pov';section.setAttribute('aria-label',"Léo's narration");heading.className='pov-heading';heading.textContent='— Léo —';section.append(heading);target.append(section);target=section;continue}addParagraph(text,target)}$('chapter-nav').replaceChildren();for(const [idx,cls,label] of [[c.n-2,'prev','← Previous'],[c.n,'next','Next chapter →']]){const target=chapters[idx];if(!target)continue;const a=document.createElement('a');a.href='#'+target.id;a.className=cls;a.textContent=label;$('chapter-nav').append(a)}if(c.n===chapters.length){const a=document.createElement('a');a.href='#home';a.className='next';a.textContent='All chapters →';$('chapter-nav').append(a)}}window.scrollTo(0,0);if(c)$('reader-title').focus({preventScroll:true});progress()}
let renderVersion=0;
async function render(){
 const version=++renderVersion, c=chapters.find(c=>'#'+c.id===location.hash);
 if(!c||typeof c.text==='string'){renderLoaded();return}
 $('app').classList.add('reader-mode');$('progress').hidden=false;
 document.title=c.title+' — To Leo,';
 $('reader-label').textContent='Chapter '+String(c.n).padStart(2,'0');$('reader-title').textContent=c.title;
 $('story').textContent='Loading chapter…';$('chapter-nav').replaceChildren();window.scrollTo(0,0);
 try{
  const response=await fetch(c.file,{cache:'no-cache'});
  if(!response.ok)throw new Error('Chapter unavailable');
  const chapter=await response.json();
  if(chapter.id!==c.id||typeof chapter.text!=='string')throw new Error('Invalid chapter');
  c.text=chapter.text;
  if(version===renderVersion)renderLoaded();
 }catch(error){
  if(version!==renderVersion)return;
  $('story').textContent='Could not load this chapter. ';
  const retry=document.createElement('button');retry.type='button';retry.textContent='Try again';retry.onclick=render;
  $('story').append(retry);progress();
 }
}
function progress(){const max=document.documentElement.scrollHeight-innerHeight;$('progress').style.width=(max>0?Math.min(100,Math.max(0,scrollY/max*100)):0)+'%'}window.addEventListener('hashchange',render);window.addEventListener('scroll',progress,{passive:true});window.addEventListener('resize',progress);render();
})();
