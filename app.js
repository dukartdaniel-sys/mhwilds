(function(){
"use strict";
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const A=v=>Array.isArray(v)?v:[], O=v=>v&&typeof v==="object"?v:{}, N=v=>Number.isFinite(Number(v))?Number(v):null;
const E=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const F=v=>N(v)===null?"–":new Intl.NumberFormat().format(N(v));
const P=v=>N(v)===null?"–":F(v)+"%", Z=v=>N(v)===null?"–":F(v)+" z";
const L={ "great-sword":"Großschwert","long-sword":"Langschwert","sword-shield":"Schwert & Schild","dual-blades":"Doppelklingen","hammer":"Hammer","hunting-horn":"Jagdhorn","lance":"Lanze","gunlance":"Gewehrlanze","switch-axe":"Morph-Axt","charge-blade":"Energieklinge","insect-glaive":"Insektenglefe","light-bowgun":"Leichtes Bogengewehr","heavy-bowgun":"Schweres Bogengewehr","bow":"Bogen","head":"Kopf","chest":"Brust","arms":"Arme","waist":"Taille","legs":"Beine","low":"Niedriger Rang","high":"Hoher Rang","master":"Meisterrang","large":"Großes Monster","small":"Kleines Monster","target-reward":"Quest-Belohnung","carve":"Schnitzen","carve-severed":"Abgetrenntes Teil schnitzen","broken-part":"Teilbruch","wound-destroyed":"Wunde zerstört","tempered-wound-destroyed":"Temperierte Wunde zerstört","endemic-capture":"Lebensform gefangen","slinger-gather":"Schleuder-Sammelobjekt","carve-rotten":"Verrottetes Schnitzmaterial","carve-crystallized":"Kristallisiertes Schnitzmaterial","broken-fragment":"Bruchstück","hunt":"Jagd","kill":"Erlegen","capture":"Fangen","collect":"Sammeln","transport":"Transport","arena":"Arena","boss-rush":"Boss-Rush","repel":"Vertreiben","main":"Hauptmission","side":"Nebenaktivität","extra":"Zusatzaktivität","optional":"Optionale Quest","assignment":"Auftrag","weapon":"Waffe","armor":"Rüstung","fire":"Feuer","water":"Wasser","ice":"Eis","thunder":"Donner","dragon":"Drache","normal":"Normal","pierce":"Durchschlag","spread":"Streuung","slicing":"Schnitt","sticky":"Kleben","cluster":"Streubombe","wyvern":"Wyvern","wyvernblast":"Wyvernblast","close-range":"Nahkampf","power":"Kraft","exhaust":"Ausdauer","recover":"Heilung","demon":"Kraft","armor":"Rüstung","tranq":"Betäubung","poison":"Gift","sleep":"Schlaf","paralysis":"Lähmung","blastblight":"Explosion","stun":"Betäubung","slash":"Schnitt","blunt":"Wucht","pierce":"Fernkampf"};
const label=v=>S.lang==="en"?String(v||"Unknown").replace(/-/g," ").replace(/\b\w/g,c=>c.toUpperCase()):(L[String(v||"")]||String(v||"Nicht hinterlegt").replace(/-/g," ").replace(/\b\w/g,c=>c.toUpperCase()));
const files={gathering:"gathering-spots.json",weapons:"weapons.json",monsters:"monsters.json",armor:"armor.json",armorSets:"armor-sets.json",skills:"skills.json",decorations:"decorations.json",items:"items.json",locations:"locations.json",missions:"missions.json",charms:"charms.json",motionValues:"motion-values.json",ailments:"ailments.json",partNames:"part-names.json",metadata:"metadata.json"};
const types=["great-sword","long-sword","sword-shield","dual-blades","hammer","hunting-horn","lance","gunlance","switch-axe","charge-blade","insect-glaive","light-bowgun","heavy-bowgun","bow"], slots=["head","chest","arms","waist","legs"];
const S={lang:"de",route:"home",search:"",filter:"",armorRank:"all",itemIndex:{},data:{},loadErrors:[],ready:false,build:{weapon:"",head:"",chest:"",arms:"",waist:"",legs:"",charm:"",decorations:{}},saved:[],progressTab:"weapons",progressWeaponType:"great-sword",progressArmorRank:"all",progress:{weapons:{},armor:{}}};
const D=k=>A(S.data[k]), byId=(a,id)=>A(a).find(x=>String(x.id)===String(id)), name=x=>x&&(x.name||x.title)||"Nicht hinterlegt", badge=(t,c)=>'<span class="badge '+(c||"")+'">'+E(t)+'</span>';
const art=(cls,txt,img)=>'<div class="item-art art-'+E(cls||"default")+'"><span class="art-fallback">'+E(txt||"◈")+'</span>'+(img?'<img class="catalog-thumb" src="'+E(img)+'" alt="" loading="lazy" decoding="async" onerror="this.remove()">':'')+'</div>';
const weaponArt=(kind,w)=>'<div class="item-art art-weapon">'+(w&&w.imageUrl?'<img class="weapon-thumb" src="'+E(w.imageUrl)+'" alt="'+E(name(w))+'" loading="lazy" decoding="async" onerror="this.remove()">':'')+'<svg viewBox="0 0 64 64" role="img" aria-label="'+E(label(kind))+'"><use href="./assets/weapon-classes.svg#'+E(kind)+'"></use></svg></div>';
const itemName=c=>name(O(c).item||c);
const costs=list=>A(list).map(c=>{const it=O(c.item||c);const id=it.id;const nm=name(it);return '<button class="cost-row cost-link" type="button" data-farm-material="'+E(id==null?"":id)+'" data-farm-name="'+E(nm)+'"><span class="cost-name">'+E(nm)+' <small>⌖ '+(S.lang==="de"?"Fundorte anzeigen":"Show locations")+'</small></span><b>× '+F(c.quantity)+'</b></button>'}).join("")||'<p class="muted">Keine Materialkosten hinterlegt.</p>';
const statGrid=list=>'<div class="detail-stats">'+list.map(x=>'<div><small>'+E(x[0])+'</small><b>'+E(x[1])+'</b></div>').join("")+'</div>';
const skillChips=list=>A(list).length?'<div class="skill-chips">'+A(list).map(s=>'<span><b>'+E(name(s.skill||s))+'</b><small>Lv. '+F(s.level)+'</small></span>').join("")+'</div>':'<p class="muted">Keine Skills hinterlegt.</p>';
const kindIcon=k=>({ore:"⛏",scale:"◈",hide:"▰",bone:"⌁",gem:"◆",potion:"⚗",mushroom:"✿",wing:"⌑",tail:"⌁",claw:"⌖",shell:"⬡",crystal:"◇",bug:"✧",fish:"≈",meat:"◆",plant:"❀",pill:"●",trap:"⌑"})[k]||"◈";
const searchFilter=(arr)=>A(arr).filter(x=>!S.search||JSON.stringify(x).toLowerCase().includes(S.search.toLowerCase()));
function title(k,t,d,n){return '<div class="section-head"><div><div class="eyebrow">'+E(k)+'</div><h1>'+E(t)+'</h1><p>'+E(d)+'</p></div><div class="count-box"><b>'+F(n)+'</b><small>Einträge</small></div></div>'}
async function load(){
 const failures=[];
 const rows=await Promise.all(Object.entries(files).map(async([k,f])=>{try{const url=k==="gathering"?"./data/gathering-spots.json":"./data/"+S.lang+"/"+f;const r=await fetch(url+"?v="+S.lang,{cache:"no-cache"});if(!r.ok)throw new Error("HTTP "+r.status);return[k,await r.json()]}catch(_){failures.push(k);return[k,k==="metadata"?{}:[]]}}));
 S.data=Object.fromEntries(rows);S.loadErrors=failures;S.ready=true;buildItemIndex();
 const m=O(S.data.metadata),pill=$(".data-pill");$("#dataStatus").textContent=D("weapons").length?(S.loadErrors.length?"Teilweise geladen":"Datenbank online"):"Datenquelle nicht erreichbar";$("#dataStatus").title=S.loadErrors.length?"Nicht geladen: "+S.loadErrors.join(", "):"Alle Datenbereiche geladen";if(pill){pill.classList.toggle("partial",S.loadErrors.length>0&&D("weapons").length>0);pill.classList.toggle("offline",!D("weapons").length)}
 $("#lastUpdated").textContent=m.generatedAt?"Aktualisiert "+new Date(m.generatedAt).toLocaleString(S.lang==="de"?"de-DE":"en-GB"):"Datenstand unbekannt";
 render();
}
function home(){
 const m=O(S.data.metadata), quick=[["Build zusammenstellen","Waffe, Rüstung, Talisman und Dekorationen kombinieren.","build","✦"],["Monster-Drops finden","Schnitz-, Wund- und Bruchbelohnungen ansehen.","monsters","♜"],["Material-Verwendungen","Finde alle Waffen und Rüstungsteile, die ein Material benötigen.","items","◈"],["Waffenbaum ansehen","Angriff, Element, Slots und Upgrade-Kosten vergleichen.","weapons","⚔"]];
 const metrics=[["Waffen",D("weapons").length,"⚔","weapons"],["Rüstungsteile",D("armor").length,"⬡","armor"],["Monster",D("monsters").length,"♜","monsters"],["Materialien",D("items").length,"◈","items"],["Dekorationen",D("decorations").length,"◇","decorations"],["Skills",D("skills").length,"✦","skills"]];
 return '<section class="hero"><div class="hero-copy"><div class="eyebrow"><span class="live-dot"></span> HUNTER DATABASE · '+E(m.version?m.version.slice(0,10):"FIELD DATA")+'</div><h1>Dein nächster<br><em>Jagdplan</em> beginnt hier.</h1><p>Alle Ausrüstungsdaten, Monster-Drops, Materialien und Skills in einer übersichtlichen Datenbank – mit Build-Planer und Material-Rückwärtssuche.</p><div class="hero-actions"><button class="primary-btn" data-go="build">Build erstellen ↗</button><button class="ghost-btn" data-go="weapons">Waffen erkunden</button></div><div class="hero-note">DE / EN · automatische Datenaktualisierung · Desktop & Mobile</div></div><div class="hero-visual"><div class="ring"></div><div class="ring ring-two"></div><div class="hero-emblem">W<span>✦</span>H</div><div class="visual-caption">FIELD<br>RESEARCH <b>001</b></div><div class="visual-stamp">WILDS<br>HUNTER<br>HUB</div></div></section>'+
 '<div class="metric-grid">'+metrics.map(x=>'<button class="metric-card" data-go="'+x[3]+'"><span>'+x[2]+'</span><b>'+F(x[1])+'</b><small>'+x[0]+'</small></button>').join("")+'</div>'+
 '<section class="content-block"><div class="block-heading"><div><div class="eyebrow">14 WAFFENKLASSEN</div><h2>Wähle deinen Kampfstil</h2></div><button class="text-btn" data-go="weapons">Alle Waffen ansehen →</button></div><div class="type-grid">'+types.map(k=>'<button class="type-chip" data-type="'+k+'"><span>'+E(label(k))+'</span><small>'+F(D("weapons").filter(w=>w.kind===k).length)+' Waffen</small></button>').join("")+'</div></section>'+
 '<section class="content-block"><div class="block-heading"><div><div class="eyebrow">DEIN JÄGER-WERKZEUG</div><h2>Direkt zum Ziel</h2></div></div><div class="quick-grid">'+quick.map(q=>'<button class="quick-card" data-go="'+q[2]+'"><span class="quick-icon">'+q[3]+'</span><b>'+q[0]+'</b><small>'+q[1]+'</small><i>↗</i></button>').join("")+'</div></section>'+
 '<section class="notice-row"><span>ⓘ</span><div><b>Transparente Datenlage</b><p>Materialkosten, Werte und Drop-Raten erscheinen nur, wenn sie in der Datenquelle enthalten sind. Fehlende Werte werden nicht geschätzt.</p></div></section>';
}
function weaponFeatureTags(w){
 const tags=[];
 A(w.specials).forEach(s=>{const val=s[s.kind];const d=O(s.damage);tags.push(label(val||s.kind)+" "+F(d.display||d.raw)+(s.hidden?" · versteckt":""))});
 if(A(w.coatings).length)tags.push("Beschichtungen: "+A(w.coatings).map(label).join(", "));
 if(w.phial)tags.push("Phiole: "+label(typeof w.phial==="string"?w.phial:O(w.phial).kind));
 if(w.shell)tags.push("Schussart: "+label(w.shell)+" · Stufe "+F(w.shellLevel));
 if(A(w.ammo).length)tags.push(A(w.ammo).length+" Munitionsarten");
 if(O(w.melody).songs)tags.push("Melodien: "+A(w.melody.songs).length);
 if(w.specialAmmo)tags.push("Spezialmunition: "+label(w.specialAmmo));
 if(w.kinsectLevel!=null)tags.push("Kinsekten-Stufe +"+F(w.kinsectLevel));
 return tags;
}
function weaponFeatureDetails(w){
 let html="",specials=A(w.specials);
 if(specials.length)html+='<h3>Element & Status</h3><div class="detail-chips">'+specials.map(s=>{const d=O(s.damage);return '<span>'+E(label(s[s.kind]||s.kind))+' · '+F(d.display||d.raw)+(s.hidden?' · verborgen':'')+'</span>'}).join("")+'</div>';
 if(A(w.coatings).length)html+='<h3>Bogen-Beschichtungen</h3><div class="detail-chips">'+A(w.coatings).map(v=>'<span>'+E(label(v))+'</span>').join("")+'</div>';
 if(w.phial)html+='<h3>Phial</h3><div class="detail-chips"><span>'+E(label(typeof w.phial==="string"?w.phial:O(w.phial).kind))+(O(w.phial).damage?' · '+F(O(O(w.phial).damage).display||O(O(w.phial).damage).raw):'')+'</span></div>';
 if(w.shell)html+='<h3>Gewehrlanzen-Schuss</h3><div class="detail-chips"><span>'+E(label(w.shell))+' · Stufe '+F(w.shellLevel)+'</span></div>';
 if(A(w.ammo).length)html+='<h3>Munition</h3><div class="table-wrap"><table><thead><tr><th>Typ</th><th>Stufe</th><th>Magazin</th><th>Schnellfeuer</th></tr></thead><tbody>'+A(w.ammo).map(a=>'<tr><td>'+E(label(a.kind))+'</td><td>'+F(a.level)+'</td><td>'+F(a.capacity)+'</td><td>'+(a.rapid?'Ja':'–')+'</td></tr>').join("")+'</tbody></table></div>';
 if(w.specialAmmo)html+='<h3>Spezialmunition</h3><div class="detail-chips"><span>'+E(label(w.specialAmmo))+'</span></div>';
 const melody=O(w.melody);
 if(A(melody.songs).length)html+='<h3>Jagdhorn-Melodien</h3><div class="note-row">'+A(melody.notes).map(n=>'<span class="note note-'+E(n)+'">'+E(label(n))+'</span>').join("")+'</div><div class="simple-list">'+A(melody.songs).map(s=>'<div class="simple-row compact"><div class="simple-main"><b>'+E(name(s))+'</b><small>Notenfolge: '+A(s.sequence).map(label).map(E).join(" → ")+'</small></div></div>').join("")+'</div>';
 if(w.echoBubble||w.echoWave)html+='<h3>Echo-Effekte</h3><div class="detail-chips">'+(w.echoBubble?'<span>Echo-Blase: '+E(name(w.echoBubble))+'</span>':"")+(w.echoWave?'<span>Echo-Welle: '+E(name(w.echoWave))+'</span>':"")+'</div>';
 if(w.kinsectLevel!=null)html+='<h3>Kinsekten-Level</h3><div class="detail-chips"><span>Kinsekten-Level +'+F(w.kinsectLevel)+'</span></div>';
 return html;
}
function weaponCard(w){
 const d=O(w.damage),craft=O(w.crafting),tags=weaponFeatureTags(w);
 return '<article class="data-card" data-open="weapon" data-id="'+E(w.id)+'">'+weaponArt(w.kind,w)+'<div class="card-main"><div class="card-top">'+badge(label(w.kind),"type")+' '+badge("R"+(w.rarity||"?"),"rarity")+'</div><h3>'+E(name(w))+'</h3><div class="stat-line"><span>Angriff <b>'+F(d.display||d.raw)+'</b></span><span>Affinität <b>'+P(w.affinity)+'</b></span></div><div class="card-meta">'+(tags.slice(0,2).map(t=>'<span>'+E(t)+'</span>').join("")||'<span>Keine Zusatzeigenschaften hinterlegt</span>')+'</div><div class="card-bottom"><span>Slots '+(A(w.slots).join(" · ")||"–")+'</span><span>'+(A(craft.craftingMaterials).length||A(craft.upgradeMaterials).length?"Kosten hinterlegt":"Kosten fehlen")+' ↗</span></div></div></article>';
}
function weapons(){
 let list=searchFilter(D("weapons")).filter(w=>!S.filter||S.filter==="all"||w.kind===S.filter);
 const sort=$("#weaponSort")&&$("#weaponSort").value;
 if(sort==="damage")list.sort((a,b)=>(N(O(b.damage).raw)||0)-(N(O(a.damage).raw)||0));
 if(sort==="rarity")list.sort((a,b)=>(N(b.rarity)||0)-(N(a.rarity)||0));
 if(sort==="name")list.sort((a,b)=>name(a).localeCompare(name(b),S.lang==="de"?"de":"en"));
 return title("ARSENAL","Waffen-Datenbank","Alle 14 Waffengattungen mit Stats, Elementen, Slots, Skills, Ammo/Coatings und Schmiede- bzw. Upgrade-Kosten.",D("weapons").length)+
 '<div class="filter-row"><select id="weaponType" class="filter-select"><option value="">Alle Waffentypen</option>'+types.map(k=>'<option value="'+k+'" '+(S.filter===k?"selected":"")+'>'+E(label(k))+'</option>').join("")+'</select><select id="weaponSort" class="filter-select"><option value="name">Name A–Z</option><option value="damage">Angriff absteigend</option><option value="rarity">Seltenheit absteigend</option></select><span class="result-count">'+F(list.length)+' Treffer</span></div>'+
 (list.length?'<div class="card-grid">'+list.map(weaponCard).join("")+'</div>':'<div class="empty-state">Keine Waffen gefunden.</div>');
}
function armorCard(a){
 const d=O(a.defense),r=O(a.resistances);
 return '<article class="data-card" data-open="armor" data-id="'+E(a.id)+'">'+art("armor",label(a.kind).slice(0,2).toUpperCase(),a.imageUrl)+'<div class="card-main"><div class="card-top">'+badge(label(a.kind),"type")+' '+badge(label(a.rank),"rank")+' '+badge("R"+(a.rarity||"?"),"rarity")+'</div><h3>'+E(name(a))+'</h3><div class="stat-line"><span>Verteidigung <b>'+F(d.base)+' / '+F(d.max)+'</b></span><span>Skills <b>'+A(a.skills).length+'</b></span></div><div class="resist-row">'+["fire","water","ice","thunder","dragon"].map(k=>'<span>'+label(k).slice(0,2)+' '+(N(r[k])===null?"–":(r[k]>0?"+":"")+r[k])+'</span>').join("")+'</div><div class="card-bottom"><span>Slots '+(A(a.slots).join(" · ")||"–")+'</span><span>Details ↗</span></div></div></article>';
}
function armor(){
 let list=searchFilter(D("armor")).filter(a=>(!S.filter||a.kind===S.filter)&&(S.armorRank==="all"||a.rank===S.armorRank));
 return title("ARMORY","Rüstung & Sets","Jedes Kopf-, Brust-, Arm-, Taillen- und Beinteil: Verteidigung, Widerstände, Slots, Skills und Materialien.",D("armor").length)+
 '<div class="filter-row"><select id="armorType" class="filter-select"><option value="">Alle Rüstungsslots</option>'+slots.map(k=>'<option value="'+k+'" '+(S.filter===k?"selected":"")+'>'+label(k)+'</option>').join("")+'</select><select id="armorRank" class="filter-select"><option value="all" '+(S.armorRank==="all"?"selected":"") +'>Alle Ränge</option><option value="low" '+(S.armorRank==="low"?"selected":"") +'>Niedrig</option><option value="high" '+(S.armorRank==="high"?"selected":"") +'>Hoch</option><option value="master" '+(S.armorRank==="master"?"selected":"") +'>Meisterrang</option></select><span class="result-count">'+F(list.length)+' Treffer</span></div>'+
 '<div class="set-strip"><b>'+F(D("armorSets").length)+' Rüstungssets</b><span>inkl. Set-Boni und Gruppen-Skills</span><button class="text-btn" data-open="sets">Set-Übersicht →</button></div><div class="card-grid">'+list.map(armorCard).join("")+'</div>';
}
function monsters(){
 const list=searchFilter(D("monsters")).filter(m=>!S.filter||m.kind===S.filter);
 return title("BESTIARIUM","Monster & Schwachstellen","Große und kleine Monster, Fundgebiete, Hitzones, Körperteile sowie Schnitz-, Wund- und Bruchbelohnungen.",D("monsters").length)+
 '<div class="filter-row"><select id="monsterKind" class="filter-select"><option value="">Alle Monster</option><option value="large">Große Monster</option><option value="small">Kleine Monster</option></select><span class="result-count">'+F(list.length)+' Treffer</span></div>'+
 '<div class="card-grid">'+list.map(m=>'<article class="data-card" data-open="monster" data-id="'+E(m.id)+'">'+art("monster","♜",m.imageUrl)+'<div class="card-main"><div class="card-top">'+badge(label(m.kind),"type")+' '+badge(label(m.species),"rank")+'</div><h3>'+E(name(m))+'</h3><p class="card-desc">'+E(m.description||m.features||"")+'</p><div class="card-bottom"><span>'+F(A(m.rewards).length)+' Drop-Einträge</span><span>'+F(A(m.locations).length)+' Gebiete ↗</span></div></div></article>').join("")+'</div>';
}
function buildItemIndex(){
 const ix={};function entry(id){const k=String(id);if(!ix[k])ix[k]={sources:[],crafts:[]};return ix[k]}function addSource(id,src){if(id!=null)entry(id).sources.push(src)}function addCraft(id,src){if(id!=null)entry(id).crafts.push(src)}
 D("monsters").forEach(m=>A(m.rewards).forEach(r=>A(r.conditions).forEach(c=>addSource(O(r.item).id,{type:"monster",name:name(m),condition:c,loc:A(m.locations).map(name).join(", ")}))));
 D("missions").forEach(m=>A(O(m.rewards).items).forEach(r=>addSource(O(r.item).id,{type:"quest",name:name(m),condition:{kind:"quest-reward",chance:r.chance,quantity:r.amount,rank:""},loc:name(O(m.objective).location)})));
 D("weapons").forEach(w=>{const c=O(w.crafting);A(c.craftingMaterials).concat(A(c.upgradeMaterials)).forEach(m=>addCraft(O(m.item).id,{type:"weapon",name:name(w)}))});
 D("armor").forEach(a=>A(O(a.crafting).materials).forEach(m=>addCraft(O(m.item).id,{type:"armor",name:name(a)})));
 D("charms").forEach(ch=>A(ch.ranks).forEach(r=>A(O(r.crafting).materials).forEach(m=>addCraft(O(m.item).id,{type:"charm",name:name(r)}))));
 D("items").forEach(out=>A(out.recipes).forEach(recipe=>A(recipe.inputs).forEach(input=>addCraft(input.id,{type:"recipe",name:"Rezept für: "+name(out)}))));S.itemIndex=ix;
}
function sourceIndex(id){return S.itemIndex[String(id)]||{sources:[],crafts:[]};}
function items(){
 const list=searchFilter(D("items"));
 return title("MATERIAL-LAGER","Materialien & Items","Fundquellen rückwärts durchsuchen: Monster-Drops mit Bedingung und Chance, Quest-Belohnungen, Rezepte und Ausrüstungsbedarf.",D("items").length)+
 '<div class="filter-row"><span class="result-count">'+F(list.length)+' Materialien</span><span class="muted small">Öffne ein Material für Fundquellen & Verwendungen.</span></div><div class="card-grid">'+list.map(i=>{const ix=sourceIndex(i.id);return '<article class="data-card" data-open="item" data-id="'+E(i.id)+'">'+art(O(i.icon).kind,kindIcon(O(i.icon).kind),i.imageUrl)+'<div class="card-main"><div class="card-top">'+badge("Seltenheit "+(i.rarity||"?"),"rarity")+' '+badge(label(O(i.icon).kind),"type")+'</div><h3>'+E(name(i))+'</h3><p class="card-desc">'+E(i.description||"")+'</p><div class="card-bottom"><span>Tragelimit '+F(i.carryLimit)+'</span><span>'+F(ix.sources.length)+' Fundbedingungen ↗</span></div></div></article>'}).join("")+'</div>';
}
function skills(){
 const list=searchFilter(D("skills"));
 return title("JÄGER-WISSEN","Fähigkeiten & Skills","Skill-Beschreibungen, Level-Effekte und Rückverknüpfungen zu Rüstung, Waffen, Dekorationen und Talismanen.",D("skills").length)+
 '<div class="simple-list">'+list.map(s=>'<article class="simple-row" data-open="skill" data-id="'+E(s.id)+'"><div class="simple-symbol">'+(s.imageUrl?'<img class="catalog-symbol-thumb" src="'+E(s.imageUrl)+'" alt="" loading="lazy" onerror="this.remove()">':"✦")+'</div><div class="simple-main"><b>'+E(name(s))+'</b><p>'+E(s.description||"")+'</p><small>'+E(label(s.kind))+' · '+A(s.ranks).length+' Level</small></div><span class="arrow">↗</span></article>').join("")+'</div>';
}
function decorations(){
 const list=searchFilter(D("decorations"));
 return title("SCHMUCK","Dekorationen","Alle Juwelen mit Slot-Stufe, Ausrüstungsgruppe und Skill-Effekten. Kombinierte Dekorationen sind einzeln erfasst.",D("decorations").length)+
 '<div class="card-grid">'+list.map(d=>'<article class="data-card" data-open="decoration" data-id="'+E(d.id)+'">'+art("decoration","◇",d.imageUrl)+'<div class="card-main"><div class="card-top">'+badge(label(d.kind),"type")+' '+badge("Slot "+F(d.slot),"rarity")+'</div><h3>'+E(name(d))+'</h3><p class="card-desc">'+E(d.description||"")+'</p><div class="card-bottom"><span>Rarität '+F(d.rarity)+'</span><span>Details ↗</span></div></div></article>').join("")+'</div>';
}
function charms(){
 const list=searchFilter(D("charms"));
 return title("TALISMANE","Talismane & Stufen","Jede Talisman-Linie mit Stufen, Skills, Seltenheit, Herstellbarkeit und Materialkosten.",D("charms").length)+
 '<div class="simple-list">'+list.map(c=>'<article class="simple-row" data-open="charm" data-id="'+E(c.id)+'"><div class="simple-symbol">'+(c.imageUrl?'<img class="catalog-symbol-thumb" src="'+E(c.imageUrl)+'" alt="" loading="lazy" onerror="this.remove()">':"◉")+'</div><div class="simple-main"><b>'+E(name(A(c.ranks)[0]||c))+'</b><p>'+A(c.ranks).map(name).map(E).join(" · ")+'</p><small>'+A(c.ranks).length+' Stufen'+(c.randomized?" · Zufalls-Talisman":"")+'</small></div><span class="arrow">↗</span></article>').join("")+'</div>';
}
function missions(){
 const list=searchFilter(D("missions"));
 return title("AUFTRÄGE","Quests & Missionen","Haupt-, Neben- und optionale Aufträge mit Zielen, Fundgebieten, Voraussetzungen und Belohnungen.",D("missions").length)+
 '<div class="simple-list">'+list.map(m=>'<article class="simple-row" data-open="mission" data-id="'+E(m.id)+'"><div class="simple-symbol">⚑</div><div class="simple-main"><b>'+E(name(m))+'</b><p>'+E(m.description||"")+'</p><small>'+E(label(m.kind))+' · '+(O(m.chapter).major?"Kapitel "+m.chapter.major+"."+m.chapter.minor:"")+' · '+E(label(O(m.objective).kind))+'</small></div><span class="arrow">↗</span></article>').join("")+'</div>';
}

function gathering(){
 const data=S.data.gathering||{}, regions=A(data.regions), q=S.gatherQuery||"", kind=S.gatherKind||"all", region=S.gatherRegion||"all", focus=S.gatherMaterial||"";
 const matches=(s)=>!focus||A(O(s.materials)[S.lang]).some(n=>normMaterial(n)===normMaterial(focus))||A(O(s.materials)[S.lang==="de"?"en":"de"]).some(n=>normMaterial(n)===normMaterial(focus));
 const filtered=regions.filter(r=>(region==="all"||r.id===region)).map(r=>({...r,spots:A(r.spots).filter(s=>(kind==="all"||s.kind===kind)&&matches(s)&&(!q||JSON.stringify(s).toLowerCase().includes(q.toLowerCase())))})).filter(r=>r.spots.length);
 const total=regions.reduce((n,r)=>n+A(r.spots).length,0);
 const kindName=k=>S.lang==="de"?({ore:"Erzvorkommen",bone:"Knochenhaufen",bug:"Insekten"}[k]||k):({ore:"Mining outcrops",bone:"Bonepiles",bug:"Insects"}[k]||k);
 const glyph=k=>({ore:"⛏",bone:"⌁",bug:"✧"}[k]||"⌖");
 const opts=regions.map(r=>'<option value="'+E(r.id)+'" '+(region===r.id?"selected":"")+'>'+E(O(r.name)[S.lang]||r.id)+'</option>').join("");
 const focusBar=focus?'<div class="farm-focus"><div><small>'+(S.lang==="de"?"MATERIAL AUS DEINER AUSRÜSTUNG":"MATERIAL FROM YOUR EQUIPMENT")+'</small><b>'+E(focus)+'</b><span>'+(S.lang==="de"?"Passende Sammelgebiete sind hervorgehoben.":"Matching gathering regions are highlighted.")+'</span></div><button type="button" data-clear-farm>Alle Materialien anzeigen ×</button></div>':"";
 return title(S.lang==="de"?"FARM-ROUTEN":"GATHERING ROUTES",S.lang==="de"?"Interaktive Ressourcenkarte":"Interactive resource map",S.lang==="de"?"Wähle ein Material direkt aus den Schmiedekosten oder suche hier nach einem Rohstoff.":"Open this map from a crafting cost or search for a resource.",total)+
 focusBar+
 '<div class="gather-toolbar"><input id="gatherSearch" type="search" placeholder="'+(S.lang==="de"?"Material oder Gebiet suchen …":"Search material or area …")+'" value="'+E(q)+'"><select id="gatherRegion"><option value="all">'+(S.lang==="de"?"Alle Regionen":"All regions")+'</option>'+opts+'</select><select id="gatherKind"><option value="all">'+(S.lang==="de"?"Alle Sammelarten":"All gathering types")+'</option><option value="ore" '+(kind==="ore"?"selected":"")+'>'+kindName("ore")+'</option><option value="bone" '+(kind==="bone"?"selected":"")+'>'+kindName("bone")+'</option><option value="bug" '+(kind==="bug"?"selected":"")+'>'+kindName("bug")+'</option></select></div>'+
 '<div class="gather-note"><b>'+(S.lang==="de"?"So liest du die Karte":"How to read this map")+'</b><span>'+(S.lang==="de"?"Die Gebietsnummern sind bestätigte Sammelbereiche aus Guides. Exakte Koordinaten einzelner Knoten sind nicht verfügbar – die Darstellung ist bewusst eine klare Gebietsübersicht und keine erfundene GPS-Karte.":"Area numbers are confirmed gathering zones from guides. Exact coordinates for individual nodes are unavailable, so this is a clear zone overview rather than invented GPS pins.")+'</span></div>'+
 (filtered.length?'<div class="gather-grid">'+filtered.map(r=>{
   const spots=r.spots.map(s=>{
     const areas=A(s.areas).map(a=>{const nums=(a.match(/\d+/g)||[]);return '<button class="gather-area-chip" type="button" title="'+E(a)+'"><b>'+E(nums.length?nums.join(" · "):"⌖")+'</b><span>'+E(a.replace(/Gebiete? |Areas? /gi,""))+'</span></button>'}).join("");
     return '<article class="gather-spot"><div class="gather-spot-icon">'+glyph(s.kind)+'</div><div class="gather-spot-body"><div class="gather-spot-title"><b>'+E(kindName(s.kind))+'</b></div><div class="gather-areas">'+areas+'</div><small>'+(S.lang==="de"?"Typische Materialien":"Typical materials")+': '+E(A(O(s.materials)[S.lang]).join(" · "))+'</small></div></article>';
   }).join("");
   return '<section class="gather-region"><div class="gather-region-head"><div><div class="eyebrow">REGION</div><h2>'+E(O(r.name)[S.lang]||r.id)+'</h2></div><span class="gather-region-count">'+r.spots.length+' '+(S.lang==="de"?"Sammeltypen":"resource types")+'</span></div><div class="gather-region-map"><div class="map-grid-lines"></div><div class="map-region-label">'+E(O(r.name)[S.lang]||r.id)+'</div><div class="map-points">'+r.spots.map((s,i)=>'<span class="map-point map-'+E(s.kind)+'" style="--point:'+i+'">'+glyph(s.kind)+'</span>').join("")+'</div><small>'+(S.lang==="de"?"Gebietsübersicht · keine exakten Koordinaten":"Area overview · not exact coordinates")+'</small></div>'+spots+'</section>';
 }).join("")+'</div>':'<div class="empty-state">'+(S.lang==="de"?"Für dieses Material sind in der aktuellen Sammeldatenbank keine passenden Gebiete hinterlegt.":"No matching gathering areas are currently listed for this material.")+'</div>')+
 '<div class="gather-sources"><b>'+(S.lang==="de"?"Quellen & weiterführende Karten":"Sources & detailed maps")+'</b>'+A(data.sources).map(s=>'<a href="'+E(s.url)+'" target="_blank" rel="noreferrer">'+E(s.name)+' ↗</a>').join("")+'</div>';
}
function normMaterial(v){return String(v||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"")}

function locations(){
 const list=searchFilter(D("locations"));
 return title("WELTKARTE","Gebiete & Camps","Alle bekannten Gebiete, Zonen und Camps mit Fundorten und Sicherheitsstufen.",D("locations").length)+
 '<div class="card-grid">'+list.map(l=>'<article class="data-card" data-open="location" data-id="'+E(l.id)+'">'+art("location","⌖")+'<div class="card-main"><h3>'+E(name(l))+'</h3><div class="stat-line"><span>Zonen <b>'+F(l.zoneCount)+'</b></span><span>Camps <b>'+A(l.camps).length+'</b></span></div><div class="card-bottom"><span>Gebiet ansehen</span><span>↗</span></div></div></article>').join("")+'</div>';
}
function findCharmRank(id){for(const c of D("charms"))for(const r of A(c.ranks))if(String(r.id)===String(id))return{charm:c,rank:r};return null}
function build(){
 if(!S.build.weapon&&D("weapons").length)S.build.weapon=String(D("weapons")[0].id);
 const opt=(list,sel,empty)=>'<option value="">'+empty+'</option>'+list.map(x=>'<option value="'+E(x.id)+'" '+(String(x.id)===String(sel)?"selected":"")+'>'+E(name(x))+'</option>').join("");
 const control=(key,t,list,sel,empty)=>'<label class="build-field"><span>'+t+'</span><select data-build="'+key+'">'+opt(list,sel,empty)+'</select></label>';
 let fields=control("weapon","Waffe",D("weapons"),S.build.weapon,"Waffe wählen");
 slots.forEach(k=>fields+=control(k,label(k),D("armor").filter(a=>a.kind===k),S.build[k],"Rüstungsteil wählen"));
 const charmOpts=[];D("charms").forEach(c=>A(c.ranks).forEach(r=>charmOpts.push({id:r.id,name:r.name||name(r)})));
 fields+=control("charm","Talisman",charmOpts,S.build.charm,"Keinen Talisman");
 const equipment=[["weapon",byId(D("weapons"),S.build.weapon)],...slots.map(k=>[k,byId(D("armor"),S.build[k])])],totals={},decoRows=[];
 function addSkills(list){A(list).forEach(s=>{const n=name(s.skill||s);totals[n]=(totals[n]||0)+(N(s.level)||0)})}
 equipment.forEach(([key,g])=>{if(!g)return;addSkills(g.skills);A(g.slots).forEach((max,i)=>{const id=key+"-"+i,chosen=S.build.decorations[id]||"",kind=key==="weapon"?"weapon":"armor";const choices=D("decorations").filter(d=>d.kind===kind&&N(d.slot)<=N(max));const deco=byId(D("decorations"),chosen);if(deco&&choices.some(d=>String(d.id)===String(deco.id)))addSkills(deco.skills);else if(deco)delete S.build.decorations[id];decoRows.push('<div class="deco-row"><b>'+E(key==="weapon"?"Waffe":label(key))+'</b><label class="deco-select"><span>Slot '+(i+1)+' · Stufe '+F(max)+'</span><select data-deco="'+id+'"><option value="">Leer lassen</option>'+choices.map(d=>'<option value="'+E(d.id)+'" '+(String(d.id)===String(chosen)?"selected":"")+'>'+E(name(d))+' (S'+F(d.slot)+')</option>').join("")+'</select></label></div>')})});
 const activeBonuses=[], armorPieces=slots.map(k=>byId(D("armor"),S.build[k])).filter(Boolean), setCounts={}, groupCounts={}, seenSets={};
 armorPieces.forEach(piece=>{const sid=O(piece.armorSet).id;if(sid!=null)setCounts[sid]=(setCounts[sid]||0)+1;});
 armorPieces.forEach(piece=>{const sid=O(piece.armorSet).id;if(sid==null||seenSets[sid])return;seenSets[sid]=true;const set=byId(D("armorSets"),sid);if(!set)return;const gid=O(set.groupBonusSkill).id;if(gid!=null)groupCounts[gid]=(groupCounts[gid]||0)+setCounts[sid];});
 function applyBonus(skill,count,type){if(!skill)return;const rank=A(skill.ranks).filter(r=>r.setPiecesRequired!=null&&count>=Number(r.setPiecesRequired)).sort((a,b)=>(N(a.level)||0)-(N(b.level)||0)).pop();if(!rank)return;const target=byId(D("skills"),skill.id)||skill;const n=name(target);totals[n]=(totals[n]||0)+(N(rank.level)||0);activeBonuses.push({name:n,level:rank.level,required:rank.setPiecesRequired,type:type});}
 Object.entries(setCounts).forEach(([sid,count])=>{const set=byId(D("armorSets"),sid);if(set)applyBonus(set.setBonusSkill,count,"Set-Bonus");});
 Object.entries(groupCounts).forEach(([gid,count])=>{const set=D("armorSets").find(s=>String(O(s.groupBonusSkill).id)===String(gid));if(set)applyBonus(set.groupBonusSkill,count,"Gruppenbonus");});
 const charm=findCharmRank(S.build.charm);if(charm)addSkills(charm.rank.skills);
 const weapon=byId(D("weapons"),S.build.weapon);
 return title("LOADOUT LAB","Build-Planer","Wähle Waffe, fünf Rüstungsslots, Talisman und passende Dekorationen. Skill-Level werden direkt aufsummiert.",1)+
 '<div class="planner-grid"><section class="planner-panel"><div class="panel-head"><div><div class="eyebrow">01 · AUSRÜSTUNG</div><h2>Dein Loadout</h2></div><span class="panel-mark">WH / 01</span></div><div class="build-fields">'+fields+'</div><div class="panel-subhead"><b>Dekorationen</b><small>Nur passende Slots werden angeboten</small></div><div class="deco-list">'+(decoRows.join("")||'<p class="muted">Wähle zuerst Ausrüstung mit Dekorationsslots.</p>')+'</div><div class="build-actions"><button class="primary-btn" id="saveBuild">Build speichern</button><button class="ghost-btn" id="copyBuild">Link teilen ↗</button><button class="ghost-btn" id="resetBuild">Zurücksetzen</button></div></section><aside class="planner-panel skill-panel"><div class="panel-head"><div><div class="eyebrow">02 · SKILL-SUMME</div><h2>Aktive Skills</h2></div><span class="panel-mark">Σ</span></div><div class="skill-total-list">'+Object.entries(totals).sort((a,b)=>b[1]-a[1]).map(([n,v])=>'<div class="skill-total"><span>'+E(n)+'</span><b>Lv. '+F(v)+'</b></div>').join("")+(Object.keys(totals).length?"":'<p class="muted">Wähle Ausrüstung oder Dekorationen, um Skills zu sehen.</p>')+'</div>'+(activeBonuses.length?'<div class="bonus-list"><b>Aktive Set- & Gruppenboni</b>'+activeBonuses.map(b=>'<div class="bonus-active"><span>'+E(b.type+" · "+b.name+" · ab "+b.required+" Teilen")+'</span><strong>Lv. '+F(b.level)+'</strong></div>').join("")+'</div>':"")+'<div class="build-summary"><b>Ausgewähltes Set</b><p>'+E(name(weapon))+'</p><small>'+slots.map(k=>E(name(byId(D("armor"),S.build[k])))).join(" · ")+'</small></div></aside></div>'+
 '<section class="content-block"><div class="block-heading"><div><div class="eyebrow">DEINE BUILDS</div><h2>Gespeicherte Loadouts</h2></div><span class="muted small">Nur in diesem Browser</span></div><div class="saved-builds">'+(S.saved.map((b,i)=>'<div class="saved-build"><div><b>'+E(b.name)+'</b><small>'+E(b.summary)+'</small></div><button data-load-build="'+i+'">Laden</button><button data-delete-build="'+i+'">×</button></div>').join("")||'<p class="muted">Noch keine Builds gespeichert.</p>')+'</div></section>';
}

function progressStatus(category,id){
 const values=O(O(S.progress)[category]);
 return values[String(id)]||"none";
}
function progressButton(category,id){
 const state=progressStatus(category,id),de=S.lang==="de";
 const text=state==="crafted"?(de?"Hergestellt":"Crafted"):state==="unlocked"?(de?"Freigeschaltet":"Unlocked"):(de?"Markieren":"Mark");
 return '<button class="progress-mark progress-'+state+'" type="button" data-progress-mark="'+E(category)+'" data-progress-id="'+E(id)+'"><span class="progress-mark-dot"></span>'+text+'</button>';
}
function changeProgress(category,id){
 if(!S.progress[category])S.progress[category]={};
 const key=String(id),current=progressStatus(category,key);
 if(current==="none")S.progress[category][key]="unlocked";
 else if(current==="unlocked")S.progress[category][key]="crafted";
 else delete S.progress[category][key];
 try{localStorage.setItem("whh-progression-v1",JSON.stringify(S.progress))}catch(_){}
 render();
}
function loadProgress(){
 try{
  const saved=JSON.parse(localStorage.getItem("whh-progression-v1")||"{}");
  S.progress={weapons:O(saved.weapons),armor:O(saved.armor)};
 }catch(_){S.progress={weapons:{},armor:{}}}
}
function progressCounters(category,ids){
 const marked=ids.filter(id=>progressStatus(category,id)!=="none").length;
 const crafted=ids.filter(id=>progressStatus(category,id)==="crafted").length;
 return {marked,crafted,total:ids.length};
}
function progressWeaponTree(){
 const de=S.lang==="de",type=S.progressWeaponType||"great-sword";
 const all=D("weapons").filter(w=>w.kind===type);
 const byWeapon=new Map(all.map(w=>[String(w.id),w]));
 function depth(w,seen){
  const c=O(w.crafting),prev=O(c.previous),id=String(w.id);
  if(!prev.id||seen.has(id))return 0;
  const parent=byWeapon.get(String(prev.id));
  if(!parent)return 0;
  const next=new Set(seen);next.add(id);
  return 1+depth(parent,next);
 }
 const entries=all.filter(w=>!S.search||JSON.stringify([name(w),w.description,O(w.crafting).previous,O(w.crafting).branches]).toLowerCase().includes(S.search.toLowerCase()));
 const columns=new Map();
 entries.forEach(w=>{
  const c=O(w.crafting),rawCol=c.column==null?null:N(c.column),col=rawCol===null?depth(w,new Set()):Math.max(0,rawCol);
  const rawRow=c.row==null?null:N(c.row),bucket=columns.get(col)||[];
  bucket.push({weapon:w,row:rawRow===null?bucket.length:rawRow});
  columns.set(col,bucket);
 });
 const colKeys=Array.from(columns.keys()).sort((a,b)=>a-b);
 const ids=all.map(w=>w.id),counts=progressCounters("weapons",ids);
 const typeSelect='<label class="progress-select"><span>'+(de?"Waffengattung":"Weapon type")+'</span><select id="progressWeaponType">'+types.map(k=>'<option value="'+E(k)+'" '+(k===type?"selected":"")+'>'+E(label(k))+'</option>').join("")+'</select></label>';
 const colHtml=colKeys.map(col=>{
  const nodes=columns.get(col).sort((a,b)=>a.row-b.row||name(a.weapon).localeCompare(name(b.weapon)));
  return '<section class="weapon-path-column"><div class="weapon-path-column-head"><span>'+(de?"Baum-Spalte ":"Tree column ")+(col+1)+'</span><b>'+nodes.length+'</b></div>'+' <div class="weapon-path-nodes">'+nodes.map(({weapon:w})=>{
   const c=O(w.crafting),prev=O(c.previous),children=all.filter(x=>String(O(O(x.crafting).previous).id)===String(w.id));
   const state=progressStatus("weapons",w.id),craftText=c.craftable?(de?"Direkt schmiedbar":"Direct forge"):prev.name?(de?"Upgrade":"Upgrade"):(de?"Basiswaffe":"Base weapon");
   const next=children.length?children.map(name).map(E).join(" · "):A(c.branches).map(name).map(E).join(" · ");
   const imageNote=w.imageIsTypeIcon?(de?"Wilds-Waffentyp-Icon":"Wilds weapon-type icon"):"";
   return '<article class="weapon-path-node status-'+state+'"><div class="weapon-node-top">'+weaponArt(w.kind,w)+'<div class="weapon-node-title"><small>'+(de?"RARITÄT R":"RARITY R")+F(w.rarity)+'</small><b>'+E(name(w))+'</b><span>'+E(craftText)+'</span></div></div>'+(prev.name?'<div class="weapon-node-relation"><small>'+(de?"Vorher":"From")+'</small><span>← '+E(prev.name)+'</span></div>':'<div class="weapon-node-relation"><small>'+(de?"Startpunkt":"Start node")+'</small><span>◆ '+(de?"Direkt verfügbar":"Directly forgeable")+'</span></div>')+(next?'<div class="weapon-node-relation"><small>'+(de?"Weiter zu":"Leads to")+'</small><span>→ '+next+'</span></div>':'<div class="weapon-node-relation"><small>'+(de?"Pfad":"Path")+'</small><span>'+(de?"Endstufe":"Final form")+'</span></div>')+'<div class="weapon-node-foot"><span>'+F(A(c.craftingMaterials).length+A(c.upgradeMaterials).length)+' '+(de?"Materialarten":"material types")+'</span><span>'+imageNote+'</span></div><div class="weapon-node-actions">'+progressButton("weapons",w.id)+'<button class="path-detail-btn" data-open="weapon" data-id="'+E(w.id)+'" type="button">'+(de?"Details":"Details")+' ↗</button></div></article>';
  }).join("")+'</div></section>';
 }).join("");
 return '<div class="progress-toolbar">'+typeSelect+'<div class="progress-stat-strip"><span><b>'+F(counts.marked)+'</b> / '+F(counts.total)+' '+(de?"markiert":"marked")+'</span><span><b>'+F(counts.crafted)+'</b> '+(de?"hergestellt":"crafted")+'</span></div></div><p class="progress-explain">'+(de?"Der Baum folgt den echten Vorwaffen- und Folgewaffen-Verknüpfungen aus den Spieldaten. Rarität zeigt die Ausrüstungsstufe; die Markierungen speicherst du selbst auf diesem Gerät.":"The tree follows the actual previous/next weapon links from game data. Rarity shows equipment tier; progress marks are saved locally on this device.")+'</p>'+(entries.length?'<div class="weapon-path-scroll"><div class="weapon-path-grid">'+colHtml+'</div></div>':'<div class="empty-state">'+(de?"Keine Waffen in dieser Gattung gefunden.":"No weapons found for this type.")+'</div>');
}
function progressArmorPath(){
 const de=S.lang==="de",rankFilter=S.progressArmorRank||"all",allPieces=D("armor");
 let sets=D("armorSets").map(set=>{
  const pieces=allPieces.filter(p=>String(O(p.armorSet).id)===String(set.id)).sort((a,b)=>slots.indexOf(a.kind)-slots.indexOf(b.kind));
  const rank=pieces.some(p=>p.rank==="master")?"master":pieces.some(p=>p.rank==="high")?"high":(pieces[0]&&pieces[0].rank)||"unknown";
  const rarity=pieces.reduce((v,p)=>Math.max(v,N(p.rarity)||0),0);
  return {set,pieces,rank,rarity};
 }).filter(x=>x.pieces.length);
 if(S.search)sets=sets.filter(x=>(name(x.set)+" "+x.pieces.map(name).join(" ")).toLowerCase().includes(S.search.toLowerCase()));
  const displaySets=rankFilter==="all"?sets:sets.filter(x=>x.rank===rankFilter);
 const rankSort={low:0,high:1,master:2};sets.sort((a,b)=>(rankSort[a.rank]??9)-(rankSort[b.rank]??9)||a.rarity-b.rarity||name(a.set).localeCompare(name(b.set)));
 const ids=allPieces.map(p=>p.id),counts=progressCounters("armor",ids);
 const rankSelect='<label class="progress-select"><span>'+(de?"Rang":"Rank")+'</span><select id="progressArmorRank"><option value="all" '+(rankFilter==="all"?"selected":"")+'>'+(de?"Alle Ränge":"All ranks")+'</option><option value="low" '+(rankFilter==="low"?"selected":"")+'>'+(de?"Niedriger Rang":"Low rank")+'</option><option value="high" '+(rankFilter==="high"?"selected":"")+'>'+(de?"Hoher Rang":"High rank")+'</option><option value="master" '+(rankFilter==="master"?"selected":"")+'>'+(de?"Meisterrang":"Master Rank")+'</option></select></label>';
 const rankOrder=["low","high","master"],rankTrack='<div class="armor-rank-route">'+rankOrder.map((rank,index)=>{const rankSets=sets.filter(x=>x.rank===rank),stageIds=rankSets.flatMap(x=>x.pieces.map(p=>p.id)),stageCounts=progressCounters("armor",stageIds),stageName=rank==="low"?(de?"Niedriger Rang":"Low Rank"):rank==="high"?(de?"Hoher Rang":"High Rank"):(de?"Meisterrang":"Master Rank"),stageLabel=rank==="low"?(de?"ABSCHNITT 1":"STAGE 1"):rank==="high"?(de?"ABSCHNITT 2":"STAGE 2"):"ENDGAME";return '<button type="button" class="armor-rank-route-step '+(rankFilter===rank?"active":"")+'" data-armor-rank-select="'+rank+'"><span class="armor-rank-route-index">'+(index+1)+'</span><span class="armor-rank-route-copy"><small>'+stageLabel+'</small><b>'+stageName+'</b><em>'+F(rankSets.length)+' '+(de?"Sets":"sets")+' · '+F(stageCounts.crafted)+' '+(de?"hergestellt":"crafted")+'</em></span></button>'}).join('<span class="armor-rank-route-connector">→</span>')+'</div>',rankHtml=rankOrder.filter(rank=>rankFilter==="all"||rank===rankFilter).map(rank=>{
  const rankSets=displaySets.filter(x=>x.rank===rank);
  const rarities=Array.from(new Set(rankSets.map(x=>x.rarity))).sort((a,b)=>a-b);
  if(!rankSets.length)return "";
  return '<section class="armor-rank-stage"><div class="armor-rank-head"><div><div class="eyebrow">'+(rank==="low"?(de?"ERSTER ABSCHNITT":"FIRST STAGE"):rank==="high"?(de?"ZWEITER ABSCHNITT":"SECOND STAGE"):(de?"MEISTER-ABSCHNITT":"MASTER STAGE"))+'</div><h2>'+E(label(rank))+'</h2><p>'+(rank==="low"?(de?"Grundausrüstung und frühe Schmiede-Stufen":"Early equipment and forge tiers"):rank==="high"?(de?"Hochrangige Ausrüstung mit stärkeren Materialien":"High-rank equipment and higher-tier materials"):(de?"Meisterrang-Ausrüstung und späte Schmiede-Stufen":"Master Rank equipment and late forge tiers"))+'</p></div><b>'+rankSets.length+' '+(de?"Sets":"sets")+'</b></div>'+rarities.map(rarity=>{
   const raritySets=rankSets.filter(x=>x.rarity===rarity);
   return '<section class="armor-rarity-stage"><div class="rarity-stage-head"><span>RARITY '+F(rarity)+'</span><small>'+raritySets.length+' '+(de?"Sets":"sets")+'</small></div><div class="armor-path-grid">'+raritySets.map(x=>{
    const set=x.set,pieces=x.pieces,marked=pieces.filter(p=>progressStatus("armor",p.id)!=="none").length,crafted=pieces.filter(p=>progressStatus("armor",p.id)==="crafted").length,image=set.imageUrl||(pieces[0]&&pieces[0].imageUrl)||"",costsCount=pieces.reduce((v,p)=>v+A(O(p.crafting).materials).length,0);
    return '<article class="armor-path-set"><div class="armor-path-set-head">'+art("armor","SET",image)+'<div><div class="card-top">'+badge(label(x.rank),"rank")+' '+badge("R"+x.rarity,"rarity")+'</div><h3>'+E(name(set))+'</h3><small>'+marked+'/'+pieces.length+' '+(de?"markiert":"marked")+' · '+crafted+' '+(de?"hergestellt":"crafted")+'</small></div></div><div class="armor-set-progress"><span style="width:'+(pieces.length?marked/pieces.length*100:0)+'%"></span></div><div class="armor-path-pieces">'+pieces.map(p=>{
     const state=progressStatus("armor",p.id),costs=A(O(p.crafting).materials),materialText=costs.slice(0,2).map(m=>name(O(m.item||m))+" ×"+F(m.quantity)).join(" · ");
     return '<div class="armor-path-piece status-'+state+'"><button class="armor-piece-open" type="button" data-open="armor" data-id="'+E(p.id)+'">'+art("armor",label(p.kind).slice(0,2).toUpperCase(),p.imageUrl)+'<span><b>'+E(label(p.kind))+'</b><small>'+E(name(p))+'</small><em>'+E(materialText||(de?"Materialkosten in Details":"Materials in details"))+'</em></span></button>'+progressButton("armor",p.id)+'</div>';
    }).join("")+'</div><div class="armor-path-set-foot"><span>'+costsCount+' '+(de?"Materialposten über 5 Teile":"material entries across pieces")+'</span><button class="path-detail-btn" type="button" data-open="armor" data-id="'+E(pieces[0].id)+'">'+(de?"Set ansehen":"View set")+' ↗</button></div></article>';
   }).join("")+'</div></section>';
  }).join("")+'</section>';
 }).join("");
 return rankTrack+'<div class="progress-toolbar">'+rankSelect+'<div class="progress-stat-strip"><span><b>'+F(counts.marked)+'</b> / '+F(counts.total)+' '+(de?"Teile markiert":"pieces marked")+'</span><span><b>'+F(counts.crafted)+'</b> '+(de?"hergestellt":"crafted")+'</span></div></div><p class="progress-explain">'+(de?"Die Ausrüstung ist nach Niedrig-, Hoch- und Meisterrang sowie Seltenheit sortiert. Folge den drei Abschnitten wie einem Ausrüstungspfad. Exakte Jägerrang-Grenzen werden nur angezeigt, wenn sie in den Spieldaten stehen. Markiere jedes Teil selbst als freigeschaltet oder hergestellt.":"Equipment is grouped into low, high, and Master Rank by rarity. Follow the three stages as an equipment progression path. Exact Hunter Rank gates are shown only when the game data provides them. Mark each piece as unlocked or crafted yourself.")+'</p>'+(rankHtml?'<div class="armor-rank-board">'+rankHtml+'</div>':'<div class="empty-state">'+(de?"Keine Rüstungssets für diese Suche gefunden.":"No armor sets found.")+'</div>');
}
function progression(){
 const de=S.lang==="de",tab=S.progressTab||"weapons",markedW=Object.values(O(S.progress.weapons)).filter(x=>x==="unlocked"||x==="crafted").length,markedA=Object.values(O(S.progress.armor)).filter(x=>x==="unlocked"||x==="crafted").length;
 return title("JÄGERPFAD",de?"Waffen- & Rüstungsfortschritt":"Weapon & armor progression",de?"Folge den echten Upgrade-Verzweigungen, entdecke Ausrüstungsstufen und verfolge deine eigenen Freischaltungen.":"Follow real upgrade branches, browse equipment tiers, and track your own unlocks.",D("weapons").length+D("armor").length)+
 '<div class="progress-overview-strip"><div><small>'+(de?"WAFFEN MARKIERT":"WEAPONS MARKED")+'</small><b>'+F(markedW)+' / '+F(D("weapons").length)+'</b></div><div><small>'+(de?"RÜSTUNGSTEILE MARKIERT":"ARMOR PIECES MARKED")+'</small><b>'+F(markedA)+' / '+F(D("armor").length)+'</b></div><button type="button" class="progress-reset-btn" data-progress-reset>'+(de?"Fortschritt zurücksetzen":"Reset progress")+'</button></div>'+
 '<div class="progress-tabs"><button type="button" data-progress-tab="weapons" class="'+(tab==="weapons"?"active":"")+'">⚔ '+(de?"Waffenbaum":"Weapon trees")+'</button><button type="button" data-progress-tab="armor" class="'+(tab==="armor"?"active":"")+'">⬡ '+(de?"Rüstungspfad":"Armor path")+'</button></div>'+
 (tab==="armor"?progressArmorPath():progressWeaponTree())+
 '<p class="progress-local-note">'+(de?"Deine Markierungen bleiben lokal in diesem Browser gespeichert. Sie werden nicht automatisch aus deinem Spielstand ausgelesen.":"Your progress marks are saved locally in this browser. They are not read automatically from your game save.")+'</p>';
}

function render(){
 if(!S.ready)return;
 const pages={home,weapons,armor,build,monsters,items,skills,decorations,charms,missions,locations,gathering,progression};
 $("#app").innerHTML=(pages[S.route]||home)();
 $("#searchStrip").classList.toggle("hidden",S.route==="build");
 $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.route===S.route));
}
function weaponTrailHTML(current){
 const all=D("weapons").filter(w=>w.kind===current.kind),byWeapon=new Map(all.map(w=>[String(w.id),w])),chain=[],seen=new Set();let node=current;
 while(node&&!seen.has(String(node.id))){seen.add(String(node.id));chain.unshift(node);const prev=O(O(node.crafting).previous);node=prev.id!=null?(byWeapon.get(String(prev.id))||null):(prev.name?all.find(w=>name(w)===prev.name)||null:null)}
 const de=S.lang==="de";
 return '<div class="weapon-detail-path">'+chain.map((w,index)=>{const d=O(w.damage),c=O(w.crafting),next=chain[index+1],nextName=next?name(next):"",branches=A(c.branches).map(name).filter(n=>n&&n!==nextName),alt=branches.length?'<small class="weapon-branch-extra">'+(de?"Weitere Abzweigungen: ":"Other branches: ")+E(branches.join(" · "))+'</small>':"",step=index+1;return '<div class="weapon-detail-step '+(String(w.id)===String(current.id)?"active":"")+'"><span class="weapon-step-index">'+(de?"PFADSCHRITT ":"PATH STEP ")+String(step).padStart(2,"0")+'</span><b>'+E(name(w))+'</b><small>R'+F(w.rarity)+' · '+(de?"Angriff ":"Attack ")+E(d.display||d.raw||"–")+'</small><em>'+(index===0?(de?"Startwaffe":"Starting weapon"):(c.craftable?(de?"Schmiedestufe":"Forge stage"):(de?"Upgrade":"Upgrade")))+'</em>'+alt+'</div>'+(index<chain.length-1?'<span class="weapon-detail-arrow">→</span>':"")}).join("")+'</div>';
}

function detail(kind,id){
 let x=null,h="";
 if(kind==="weapon"){
 x=byId(D("weapons"),id);if(!x)return;const d=O(x.damage),c=O(x.crafting),specials=A(x.specials);
 h='<div class="detail-hero">'+weaponArt(x.kind,x)+'<div><div class="eyebrow">WAFFE · '+E(label(x.kind))+'</div><h2>'+E(name(x))+'</h2><p>'+E(x.description||"")+'</p>'+badge("R"+(x.rarity||"?"),"rarity")+'</div></div>'+statGrid([["Angriff (Rohwert)",F(d.raw)],["Angriff (Anzeige)",F(d.display)],["Affinität",P(x.affinity)],["Verteidigungsbonus",F(x.defenseBonus)],["Elderseal",x.elderseal?label(x.elderseal):"–"],["Slots",A(x.slots).join(" · ")||"–"]])+weaponFeatureDetails(x)+
 (x.sharpness?'<h3>Schärfe</h3>'+sharpness(x.sharpness):"")+(A(x.skills).length?'<h3>Waffen-Skills</h3>'+skillChips(x.skills):"")+
 '<h3>'+(S.lang==="de"?"Upgrade-Pfad bis zur aktuellen Waffe":"Upgrade path to current weapon")+'</h3>'+weaponTrailHTML(x)+'<div class="tree-row">'+(O(c.previous).name?"Vorher: "+E(c.previous.name):"Startwaffe")+' → '+(A(c.branches).map(name).map(E).join(" · ")||"Keine weiteren Abzweigungen")+'</div>'+
 '<h3>Herstellung & Upgrade</h3><div class="two-col"><div><b>Schmieden · '+Z(c.craftingZennyCost)+'</b>'+costs(c.craftingMaterials)+'</div><div><b>Upgrade · '+Z(c.upgradeZennyCost)+'</b>'+costs(c.upgradeMaterials)+'</div></div>'+rawExtras(x,["name","description","id","gameId","imageUrl","kind","rarity","damage","affinity","defenseBonus","elderseal","slots","skills","sharpness","handicraft","crafting","element","status","specials","coatings","phial","shell","shellLevel","ammo","melody","echoBubble","echoWave","specialAmmo","kinsectLevel"]);
 }else if(kind==="armor"){
 x=byId(D("armor"),id);if(!x)return;const d=O(x.defense),r=O(x.resistances),c=O(x.crafting);
 h='<div class="detail-hero">'+art("armor",label(x.kind).slice(0,2).toUpperCase(),x.imageUrl)+'<div><div class="eyebrow">RÜSTUNG · '+E(label(x.kind))+'</div><h2>'+E(name(x))+'</h2><p>'+E(x.description||"")+'</p>'+badge(label(x.rank),"rank")+' '+badge("R"+(x.rarity||"?"),"rarity")+'</div></div>'+statGrid([["Verteidigung",F(d.base)],["Max. Verteidigung",F(d.max)],["Dekoslots",A(x.slots).join(" · ")||"–"],["Rüstungsset",name(x.armorSet)]])+'<h3>Elementwiderstände</h3><div class="resistance-grid">'+["fire","water","ice","thunder","dragon"].map(k=>'<div><small>'+label(k)+'</small><b class="'+(N(r[k])>0?"positive":N(r[k])<0?"negative":"")+'">'+(N(r[k])>0?"+":"")+F(r[k])+'</b></div>').join("")+'</div><h3>Skills</h3>'+skillChips(x.skills)+'<h3>Herstellung · '+Z(c.zennyCost)+'</h3>'+costs(c.materials);
 }else if(kind==="monster"){
 x=byId(D("monsters"),id);if(!x)return;const size=O(x.size),weak=A(x.weaknesses),resists=A(x.resistances),variants=A(x.variants);
 h='<div class="detail-hero">'+art("monster","♜",x.imageUrl)+'<div><div class="eyebrow">BESTIARIUM · '+E(label(x.species))+'</div><h2>'+E(name(x))+'</h2><p>'+E(x.description||x.features||"")+'</p>'+badge(label(x.kind),"type")+'</div></div>'+
 statGrid([["Basis-Leben",F(x.baseHealth)],["Gebiete",A(x.locations).map(name).join(", ")||"–"],["Körperteile",A(x.parts).length],["Drop-Einträge",A(x.rewards).length]])+
 (size.base!=null?'<h3>Größe & Kronen</h3>'+statGrid([["Basisgröße",F(size.base)],["Mini-Krone bis",F(size.mini)],["Silberkrone ab",F(size.silver)],["Goldkrone ab",F(size.gold)]]):"")+
 (weak.length?'<h3>Schwächen</h3>'+genericCards(weak.map(w=>({name:label(w[w.kind]),description:"Stufe "+F(w.level)+(w.condition?" · "+w.condition:" · Immer aktiv")}))):"")+
 (resists.length?'<h3>Widerstände</h3>'+genericCards(resists.map(v=>({name:label(v[v.kind]),description:v.condition?"Bedingung: "+v.condition:"Immer aktiv"}))):"")+
 (variants.length?'<h3>Varianten</h3>'+genericCards(variants.map(v=>({name:name(v),description:label(v.kind)}))):"")+
 (x.tips?'<h3>Jagdhinweise</h3><p class="muted">'+E(x.tips)+'</p>':"")+
 '<h3>Fundgebiete</h3><div class="generic-grid">'+A(x.locations).map(l=>'<div class="generic-card"><b>'+E(name(l))+'</b><small>'+F(l.zoneCount)+' Zonen</small></div>').join("")+'</div>'+
 '<h3>Hitzones & Körperteile</h3><div class="table-wrap"><table><thead><tr><th>Teil</th><th>Teil-LP</th><th>Kinsekten-Extrakt</th><th>Schnitt</th><th>Wucht</th><th>Fernkampf</th><th>Feuer</th><th>Wasser</th><th>Donner</th><th>Eis</th><th>Drache</th><th>Betäubung</th></tr></thead><tbody>'+A(x.parts).map(p=>{const m=O(p.multipliers);return'<tr><td>'+E(partLabel(p))+'</td><td>'+F(p.health)+'</td><td>'+E(label(p.kinsectEssence))+'</td>'+["slash","blunt","pierce","fire","water","thunder","ice","dragon","stun"].map(k=>'<td>'+(N(m[k])===null?"–":Math.round(m[k]*100)+"%")+'</td>').join("")+'</tr>'}).join("")+'</tbody></table></div><h3>Belohnungen & Drops</h3><div class="drop-list">'+A(x.rewards).map(r=>'<div class="drop-item"><div><b>'+E(itemName(r))+'</b><small>'+A(r.conditions).map(c=>label(c.kind)+" · "+label(c.rank)+" · "+F(c.quantity)+"×"+(c.part?" · Teil "+E(rewardPartName(x,c)):"")).join("<br>")+'</small></div><div class="chance-stack">'+A(r.conditions).map(c=>'<span>'+P(c.chance)+'</span>').join("")+'</div></div>').join("")+'</div>';
 }else if(kind==="item"){
 x=byId(D("items"),id);if(!x)return;const ix=sourceIndex(x.id);
 h='<div class="detail-hero">'+art(O(x.icon).kind,kindIcon(O(x.icon).kind),x.imageUrl)+'<div><div class="eyebrow">MATERIAL · SELTENHEIT '+E(x.rarity||"?")+'</div><h2>'+E(name(x))+'</h2><p>'+E(x.description||"")+'</p></div></div>'+statGrid([["Rarität",F(x.rarity)],["Tragelimit",F(x.carryLimit)],["Verkaufswert",Z(x.value)],["Icon-Typ",label(O(x.icon).kind)]])+'<h3>Woher bekomme ich es?</h3>'+
 (ix.sources.length?'<div class="drop-list">'+ix.sources.map(s=>'<div class="drop-item"><div><b>'+E(s.name)+'</b><small>'+E(s.loc)+' · '+label(s.condition.kind)+' · '+label(s.condition.rank)+' · Menge '+F(s.condition.quantity)+'</small></div><span class="chance">'+P(s.condition.chance)+'</span></div>').join("")+'</div>':'<p class="muted">Keine Monster- oder Questquelle in den verfügbaren Daten erfasst. Prüfe Beschreibung und Rezept.</p>')+
 '<h3>Herstellungsrezepte</h3>'+(A(x.recipes).length?A(x.recipes).map(r=>'<div class="recipe-box"><b>Ergebnis: '+F(r.amount)+'×</b><div class="generic-grid">'+A(r.inputs).map(i=>'<div class="generic-card"><b>'+E(name(i))+'</b></div>').join("")+'</div></div>').join(""):'<p class="muted">Kein Rezept hinterlegt.</p>')+
 '<h3>Wofür wird es benötigt?</h3>'+(ix.crafts.length?'<div class="simple-list">'+ix.crafts.slice(0,120).map(s=>'<div class="simple-row compact"><div class="simple-symbol">'+(s.type==="weapon"?"⚔":s.type==="armor"?"⬡":s.type==="recipe"?"⚗":"◉")+'</div><div class="simple-main"><b>'+E(s.name)+'</b><small>'+label(s.type)+'</small></div></div>').join("")+'</div>':'<p class="muted">Keine Verwendungen in den erfassten Ausrüstungskosten gefunden.</p>');
 }else if(kind==="skill"){
 x=byId(D("skills"),id);if(!x)return;h='<div class="eyebrow">SKILL</div><h2>'+E(name(x))+'</h2><p>'+E(x.description||"")+'</p><h3>Level & Effekte</h3>'+A(x.ranks).map(r=>'<div class="skill-rank"><b>Level '+F(r.level)+'</b><span>'+E(r.description||"")+'</span></div>').join("");
 }else if(kind==="decoration"){
 x=byId(D("decorations"),id);if(!x)return;h='<div class="eyebrow">DEKORATION</div><h2>'+E(name(x))+'</h2><p>'+E(x.description||"")+'</p>'+statGrid([["Ausrüstung",label(x.kind)],["Slot-Stufe",F(x.slot)],["Rarität",F(x.rarity)]])+'<h3>Skills</h3>'+skillChips(x.skills);
 }else if(kind==="charm"){
 x=byId(D("charms"),id);if(!x)return;h='<div class="detail-hero">'+art("talisman","◉",x.imageUrl)+'<div><div class="eyebrow">TALISMAN</div><h2>'+E(name(A(x.ranks)[0]||x))+'</h2><p>'+(x.randomized?"Zufällig generierter Talisman":"Herstellbare Talisman-Linie")+'</p></div></div>'+A(x.ranks).map(r=>'<section class="rank-box"><h3>'+E(name(r))+' · Level '+F(r.level)+'</h3><p>'+E(r.description||"")+'</p>'+skillChips(r.skills)+'<b>Materialkosten · '+Z(O(r.crafting).zennyCost)+'</b>'+costs(O(r.crafting).materials)+'</section>').join("");
 }else if(kind==="mission"){
 x=byId(D("missions"),id);if(!x)return;const o=O(x.objective),r=O(x.rewards),target=O(O(o.target).monster);
 h='<div class="eyebrow">MISSION · '+E(label(x.kind))+'</div><h2>'+E(name(x))+'</h2><p>'+E(x.description||"")+'</p>'+statGrid([["Kapitel",O(x.chapter).major?x.chapter.major+"."+x.chapter.minor:"–"],["Ziel",label(o.kind)],["Gebiet",name(o.location)],["Zenny",Z(r.zenny)],["HR-Punkte",F(r.hunterRankPoints)],["Gildenpunkte",F(r.guildPoints)]])+'<h3>Aufgabe</h3><p>'+E(target.name||label(o.kind))+'</p>'+(A(x.tasks).length?'<h3>Schritte</h3><div class="generic-grid">'+A(x.tasks).map(t=>'<div class="generic-card"><b>'+E(t.label)+'</b></div>').join("")+'</div>':"")+'<h3>Belohnungen</h3>'+A(r.items).map(i=>'<div class="drop-item"><b>'+E(itemName(i))+'</b><span>'+F(i.amount)+'× · '+P(i.chance)+'</span></div>').join("");
 }else if(kind==="location"){
 x=byId(D("locations"),id);if(!x)return;h='<div class="eyebrow">GEBIET</div><h2>'+E(name(x))+'</h2>'+statGrid([["Zonen",F(x.zoneCount)],["Camps",A(x.camps).length]])+'<h3>Camps</h3>'+A(x.camps).map(c=>'<div class="drop-item"><div><b>'+E(name(c))+'</b><small>Zone '+F(c.zone)+' · Etage '+F(c.floor)+' · Risiko '+label(c.risk)+'</small></div><span>'+E(c.risk||"")+'</span></div>').join("");
 }else if(kind==="sets"){
 h='<div class="eyebrow">RÜSTUNGS-SETS</div><h2>Alle Rüstungssets</h2>'+D("armorSets").map(s=>{const pieces=D("armor").filter(a=>String(O(a.armorSet).id)===String(s.id));return '<div class="rank-box armor-set-gallery"><h3>'+E(name(s))+'</h3>'+(s.imageUrl?'<div class="armor-set-cover">'+art("armor","SET",s.imageUrl)+'</div>':'')+'<div class="armor-piece-gallery">'+pieces.map(p=>'<div class="armor-piece-tile">'+art("armor",label(p.kind).slice(0,2).toUpperCase(),p.imageUrl)+'<b>'+E(label(p.kind))+'</b><small>'+E(name(p))+'</small></div>').join("")+'</div><p>Set-Bonus: '+E(name(s.setBonusSkill))+' · Gruppenbonus: '+E(name(s.groupBonusSkill))+'</p></div>'}).join("");
 }
 $("#detailContent").innerHTML=h;const dlg=$("#detailDialog");if(dlg.showModal)dlg.showModal();else dlg.setAttribute("open","");
}
function partLabel(p){const key=p.kind||p.name||p.part;const found=D("partNames").find(x=>x.part===key);return found&&O(found.names)[S.lang]||label(key)}
function rewardPartName(monster,c){const p=A(monster.parts).find(x=>String(x.id)===String(c.part)||String(x.part)===String(c.part)||String(x.kind)===String(c.part));return p?partLabel(p):c.part;}
function sharpness(s){const keys=["red","orange","yellow","green","blue","white","purple"],total=keys.reduce((n,k)=>n+(N(s[k])||0),0)||1;return '<div class="sharpness-bar">'+keys.map(k=>'<span class="sharp-'+k+'" style="width:'+((N(s[k])||0)/total*100)+'%"></span>').join("")+'</div><small class="muted">'+keys.map(k=>label(k)+": "+F(s[k])).join(" · ")+'</small>'}
function rawExtras(x,skip){const rest=Object.fromEntries(Object.entries(x).filter(([k,v])=>!skip.includes(k)&&v!=null&&v!==""&&!(Array.isArray(v)&&!v.length)));return Object.keys(rest).length?'<details class="raw-details"><summary>Weitere Spieldaten anzeigen</summary><pre>'+E(JSON.stringify(rest,null,2))+'</pre></details>':""}
function route(r){S.route=r;S.filter="";S.search="";$("#globalSearch").value="";render()}
function loadSaved(){try{S.saved=JSON.parse(localStorage.getItem("whh-builds")||"[]")}catch(_){S.saved=[]}}
function sharedBuild(){const p=new URLSearchParams(location.search).get("build");if(p)try{S.build=JSON.parse(decodeURIComponent(p))}catch(_){}}
function bind(){
 $("#mainNav").addEventListener("click",e=>{const b=e.target.closest("[data-route]");if(b)route(b.dataset.route)});
 document.addEventListener("click",e=>{
  const g=e.target.closest("[data-go]");if(g){route(g.dataset.go);return}
  const mark=e.target.closest("[data-progress-mark]");if(mark){e.preventDefault();changeProgress(mark.dataset.progressMark,mark.dataset.progressId);return}
  const tab=e.target.closest("[data-progress-tab]");if(tab){S.progressTab=tab.dataset.progressTab;render();return}
  const armorRankPath=e.target.closest("[data-armor-rank-select]");if(armorRankPath){S.progressArmorRank=armorRankPath.dataset.armorRankSelect;render();return}
   const reset=e.target.closest("[data-progress-reset]");if(reset){if(confirm(S.lang==="de"?"Alle lokal gespeicherten Fortschrittsmarkierungen löschen?":"Clear all locally saved progress marks?")){S.progress={weapons:{},armor:{}};try{localStorage.removeItem("whh-progression-v1")}catch(_){}render()}return}
  const typ=e.target.closest("[data-type]");if(typ){S.route="weapons";S.filter=typ.dataset.type;render();return}
  const farm=e.target.closest("[data-farm-material]");if(farm){const id=farm.dataset.farmMaterial;const item=byId(D("items"),id);S.gatherMaterial=item?name(item):farm.dataset.farmName;S.gatherQuery="";S.gatherRegion="all";S.gatherKind="all";const dlg=$("#detailDialog");if(dlg.open)dlg.close();route("gathering");return}
  const clearFarm=e.target.closest("[data-clear-farm]");if(clearFarm){S.gatherMaterial="";render();return}
  const op=e.target.closest("[data-open]");if(op){detail(op.dataset.open,op.dataset.id);return}
  const ld=e.target.closest("[data-load-build]");if(ld){S.build=JSON.parse(JSON.stringify(S.saved[Number(ld.dataset.loadBuild)].build));route("build");return}
  const del=e.target.closest("[data-delete-build]");if(del){S.saved.splice(Number(del.dataset.deleteBuild),1);localStorage.setItem("whh-builds",JSON.stringify(S.saved));render()}
 });
 $("#globalSearch").addEventListener("input",e=>{S.search=e.target.value;render()});
 $("#globalSearch").addEventListener("keydown",e=>{if(e.key==="Escape"){S.search="";e.target.value="";render()}});
 document.addEventListener("keydown",e=>{if(e.key==="/"&&!["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName)){e.preventDefault();$("#globalSearch").focus()}});
 $("#languageToggle").addEventListener("click",async()=>{S.lang=S.lang==="de"?"en":"de";$("#languageToggle").textContent=S.lang.toUpperCase();await load()});
 $("#app").addEventListener("input",e=>{if(e.target.id==="gatherSearch"){S.gatherQuery=e.target.value;const pos=e.target.selectionStart;render();const n=$("#gatherSearch");if(n){n.focus();n.setSelectionRange(pos,pos)}}});
 $("#app").addEventListener("change",e=>{
  const t=e.target;
  if(["weaponType","armorType","monsterKind"].includes(t.id)){S.filter=t.value;render()} if(t.id==="armorRank"){S.armorRank=t.value;render()}
  if(t.id==="progressWeaponType"){S.progressWeaponType=t.value;render()} if(t.id==="progressArmorRank"){S.progressArmorRank=t.value;render()}
  if(t.id==="weaponSort"){const sel=t.value;const list=D("weapons").filter(w=>(!S.filter||w.kind===S.filter)&&(!S.search||JSON.stringify(w).toLowerCase().includes(S.search.toLowerCase())));if(sel==="damage")list.sort((a,b)=>(N(O(b.damage).raw)||0)-(N(O(a.damage).raw)||0));if(sel==="rarity")list.sort((a,b)=>(N(b.rarity)||0)-(N(a.rarity)||0));if(sel==="name")list.sort((a,b)=>name(a).localeCompare(name(b)));const grid=$("#app .card-grid");if(grid)grid.innerHTML=list.map(weaponCard).join("")}
  if(t.id==="gatherRegion"){S.gatherRegion=t.value;render()} if(t.id==="gatherKind"){S.gatherKind=t.value;render()}
  if(t.dataset.build){S.build[t.dataset.build]=t.value;render()}
  if(t.dataset.deco){S.build.decorations[t.dataset.deco]=t.value;render()}
 });
 $("#app").addEventListener("click",e=>{
  if(e.target.id==="saveBuild"){const n=prompt("Name für diesen Build:","Mein Wilds Build");if(n){const w=byId(D("weapons"),S.build.weapon);S.saved.unshift({name:n,summary:name(w),build:JSON.parse(JSON.stringify(S.build))});localStorage.setItem("whh-builds",JSON.stringify(S.saved));render()}}
  if(e.target.id==="copyBuild"){const u=new URL(location.href);u.searchParams.set("build",encodeURIComponent(JSON.stringify(S.build)));if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u.href).then(()=>alert("Build-Link kopiert.")).catch(()=>prompt("Build-Link kopieren:",u.href))}else{prompt("Build-Link kopieren:",u.href)}}
  if(e.target.id==="resetBuild"){S.build={weapon:"",head:"",chest:"",arms:"",waist:"",legs:"",charm:"",decorations:{}};render()}
 });
}
document.addEventListener("DOMContentLoaded",async()=>{loadSaved();loadProgress();sharedBuild();bind();await load()});
})();