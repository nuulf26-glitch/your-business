// Original, deterministic editorial illustrations. No external assets or API calls.
const fs = require('node:fs');
const path = require('node:path');
const out = path.join(__dirname, '../public/images');
const defs = `<defs>
 <linearGradient id="gold" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#71501e"/><stop offset=".22" stop-color="#f7dc94"/><stop offset=".39" stop-color="#a36b24"/><stop offset=".56" stop-color="#fff2bb"/><stop offset=".78" stop-color="#b17a31"/><stop offset="1" stop-color="#69421b"/></linearGradient>
 <linearGradient id="silk" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#382338"/><stop offset=".3" stop-color="#ad7086"/><stop offset=".49" stop-color="#e6afba"/><stop offset=".65" stop-color="#77445d"/><stop offset="1" stop-color="#321e38"/></linearGradient>
 <linearGradient id="cream" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff6e9"/><stop offset=".45" stop-color="#e9c5b6"/><stop offset="1" stop-color="#ae756e"/></linearGradient>
 <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#c0edf2"/><stop offset=".35" stop-color="#477eab"/><stop offset=".65" stop-color="#273b80"/><stop offset="1" stop-color="#a7b3ff"/></linearGradient>
 <radialGradient id="light"><stop stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="13"/></filter>
 </defs>`;
function canvas(bg, body) {
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 650" role="img">${defs}<rect width="600" height="650" fill="${bg}"/><ellipse cx="160" cy="105" rx="410" ry="330" fill="url(#light)"/>${body}</svg>\n`;
}
const shade = (cx,cy,rx,ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#261b26" opacity=".25" filter="url(#shadow)"/>`;
function facets(x,y,s,colors) {
 return `<g transform="translate(${x} ${y}) scale(${s})" stroke="#fff" stroke-opacity=".65" stroke-width="1.4"><path d="M-48 -13 -29 -37 29 -37 48 -13 0 41Z" fill="${colors[0]}"/><path d="M-48 -13 -15 -13 0 41Z" fill="${colors[1]}"/><path d="M-15 -13 15 -13 0 41Z" fill="${colors[2]}"/><path d="M15 -13 48 -13 0 41Z" fill="${colors[1]}"/><path d="M-48 -13 -29 -37 -15 -13Z M-29 -37 0 -37 -15 -13Z M0 -37 29 -37 15 -13Z" fill="${colors[2]}"/><path d="M-15 -13 0 -37 15 -13Z M15 -13 29 -37 48 -13Z" fill="${colors[0]}"/></g>`;
}
const jewelry = (gem) => canvas(gem?'#b6a0bd':'#c8a77b',
 `<path d="M0 490 600 370 600 650 0 650Z" fill="${gem?'#826b91':'#9a7049'}" opacity=".65"/>`+
 shade(305,481,162,38)+
 `<g transform="rotate(${gem?-18:18} 300 350)"><ellipse cx="300" cy="358" rx="130" ry="112" fill="none" stroke="#725020" stroke-width="28"/><ellipse cx="300" cy="353" rx="130" ry="112" fill="none" stroke="url(#gold)" stroke-width="23"/><ellipse cx="300" cy="349" rx="127" ry="109" fill="none" stroke="#fff0bc" stroke-opacity=".55" stroke-width="3"/><path d="M267 254 278 218 322 218 333 254" fill="url(#gold)"/>`+
 facets(300,213,1.1,gem?['#b978d0','#6b428f','#e1b8f4']:['#ded9c3','#8497a6','#f9f3e2'])+
 `<g fill="url(#gold)"><circle cx="269" cy="235" r="5"/><circle cx="331" cy="235" r="5"/></g></g>`);
// A pendant and matching studs give gemstone work a different silhouette from gold commissions.
const gemstone = canvas('#73567c',
 `<path d="M0 450 600 320V650H0Z" fill="#573f65"/><path d="M0 515 600 397V650H0Z" fill="#88668e" opacity=".6"/>`+
 shade(302,492,173,29)+
 `<g fill="none" stroke="url(#gold)" stroke-width="7"><path d="M119 -12 Q158 133 298 242 Q439 134 482 -12"/></g>
 <g fill="none" stroke="#f9df9c" stroke-width="2" stroke-dasharray="3 5"><path d="M119 -12 Q158 133 298 242 Q439 134 482 -12"/></g>
 <ellipse cx="298" cy="249" rx="12" ry="18" fill="none" stroke="url(#gold)" stroke-width="6"/>
 <path d="M248 287 270 265 326 265 350 287 298 369Z" fill="url(#gold)" stroke="#e5b66d" stroke-width="8"/>`+
 facets(298,310,1.02,['#b87bd5','#613d86','#e6bcff'])+
 `<g transform="translate(142 427) rotate(-18)"><circle r="38" fill="url(#gold)"/>`+
 facets(0,1,.65,['#b87bd5','#613d86','#e6bcff'])+`</g>
 <g transform="translate(455 410) rotate(18)"><circle r="38" fill="url(#gold)"/>`+
 facets(0,1,.65,['#b87bd5','#613d86','#e6bcff'])+'</g>');
const wardrobe = canvas('#a68894', shade(320,538,200,35)+
 `<path d="M0 565 600 520V650H0Z" fill="#755465"/><path d="M108 65H493V77H108Z" fill="url(#gold)"/><path d="M119 70V553M484 70V527" stroke="url(#gold)" stroke-width="10"/>
 <g transform="translate(315 75)"><path d="M0 0q-18 8 0 19v13l-58 26h116L0 32" fill="none" stroke="#4a3543" stroke-width="4"/><path d="M-55 53 -100 98 -79 222 -48 218 -44 160 -62 365 Q0 386 62 365 L44 160 48 218 79 222 100 98 55 53 22 48 Q0 78 -22 48Z" fill="url(#silk)" stroke="#5b364f" stroke-width="3"/><path d="M-22 48 0 100 22 48M0 100V360M-46 164 -15 170M46 164 15 170" fill="none" stroke="#f3c4ca" stroke-opacity=".6" stroke-width="3"/><path d="M-62 255 Q0 271 62 255" fill="none" stroke="#4f3549" stroke-width="6"/></g>
 <g transform="translate(182 92) scale(.72)"><path d="M0 0q-15 8 0 19v13l-58 26h116L0 32" fill="none" stroke="#493445" stroke-width="5"/><path d="M-55 53 -92 100 -70 205 -38 200 -44 160 -58 345 Q0 370 58 345 L44 160 38 200 70 205 92 100 55 53 22 48 Q0 78 -22 48Z" fill="url(#cream)"/></g>`);
function plate(x,y,r) {
 return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#e9d5aa" stroke="#9a734a" stroke-width="4"/><circle r="${r*.85}" fill="#faf0d5" stroke="#c1a67b" stroke-width="2"/><circle r="${r*.68}" fill="#ba5730"/>`+
 Array.from({length:28},(_,i)=>{let a=i*2.39996,d=Math.sqrt((i+.5)/28)*r*.59;return `<ellipse cx="${(Math.cos(a)*d).toFixed(1)}" cy="${(Math.sin(a)*d).toFixed(1)}" rx="${r*.15}" ry="${r*.045}" transform="rotate(${i*43})" fill="${['#e6a449','#d8802e','#f1bd64','#a64024'][i%4]}" opacity=".93"/>`;}).join('')+
 Array.from({length:7},(_,i)=>`<ellipse cx="${Math.cos(i*2)*r*.38}" cy="${Math.sin(i*2)*r*.38}" rx="${r*.14}" ry="${r*.055}" transform="rotate(${i*30})" fill="#477442"/>`).join('')+'</g>';
}
const italian = canvas('#a45b40',`<path d="M0 0 600 0 600 160 0 500Z" fill="#c98660" opacity=".6"/><path d="M0 510 600 230V350L0 630Z" fill="#e8c09b" opacity=".45"/>`+shade(315,430,205,50)+plate(295,315,185)+
 `<g transform="translate(520 375) rotate(19)" stroke="url(#gold)" stroke-width="7" fill="none"><path d="M0 0V170M-12 0V36Q0 48 12 36V0M0 0V35"/></g><path d="M25 70 160 45 185 112 50 140Z" fill="#eed9b1" opacity=".85"/>`);
const cafe = canvas('#a88665',shade(305,475,210,35)+
 `<circle cx="218" cy="300" r="145" fill="#e5cfad" stroke="#a98b68" stroke-width="5"/><circle cx="218" cy="300" r="115" fill="#f8e9cc"/><path d="M119 281 Q146 191 227 211 Q307 219 320 291 Q265 248 224 260 Q175 251 119 281Z" fill="url(#gold)" stroke="#ad6a25" stroke-width="4"/><path d="M147 239 162 267M182 220 190 257M217 213 222 259M253 224 249 262M283 243 274 273" stroke="#8f5429" stroke-width="4" opacity=".7"/><circle cx="424" cy="400" r="94" fill="#e8d5b8"/><circle cx="424" cy="400" r="70" fill="#faf0d8"/><path d="M484 380q50 -1 34 38q-10 20 -35 10" fill="none" stroke="#f8e7ce" stroke-width="14"/><circle cx="424" cy="400" r="54" fill="#89502d"/><path d="M396 407q29 -53 58 0q-30 -20 -58 0" fill="#f4dbad"/>`);
const beauty = canvas('#c99c9d',shade(300,510,205,32)+
 `<g transform="rotate(-12 235 330)"><rect x="115" y="145" width="228" height="308" rx="25" fill="url(#gold)"/><rect x="128" y="158" width="202" height="282" rx="19" fill="url(#cream)"/><path d="M148 200 285 164 320 170 154 350Z" fill="#fff" opacity=".23"/></g>
 <g transform="translate(323 330) rotate(17)"><rect width="155" height="161" rx="18" fill="url(#gold)"/><rect x="9" y="9" width="137" height="143" rx="12" fill="#593b4d"/>
 ${Array.from({length:6},(_,i)=>`<circle cx="${35+i%2*78}" cy="${35+Math.floor(i/2)*48}" r="20" fill="${['#dba998','#a76d75','#e0b995','#885061','#b77467','#e8c1aa'][i]}"/>`).join('')}</g>
 <g transform="translate(82 374) rotate(20)"><rect width="24" height="140" rx="8" fill="url(#gold)"/><path d="M0 0Q-23 -51 12 -65Q45 -47 24 0Z" fill="#73536a"/></g>`);
const skin = canvas('#9c9a83',shade(307,500,187,35)+
 `<path d="M0 500 600 420V650H0Z" fill="#77765f"/><g transform="translate(148 215)"><rect width="132" height="261" rx="24" fill="url(#cream)"/><rect x="26" y="-47" width="80" height="61" rx="8" fill="url(#gold)"/><rect x="15" y="84" width="102" height="99" rx="4" fill="#e8d6bd"/><path d="M30 120H100M37 133H95M48 148H84" stroke="#967664" stroke-width="2"/></g>
 <g transform="translate(307 344)"><rect width="142" height="143" rx="27" fill="url(#cream)"/><rect x="-3" y="-16" width="148" height="39" rx="12" fill="url(#gold)"/><path d="M24 65H118M39 77H103" stroke="#a47a68" stroke-width="3"/></g><path d="M65 467q-4 -150 49 -222q15 97 -49 222M72 465q46 -93 79 -117q-5 73 -79 117" fill="#4d624a"/>`);
function tech(flow) {
 if(flow) return canvas('#303b67',
  `<g stroke="#a9dce7" opacity=".15" stroke-width="1">${Array.from({length:18},(_,i)=>`<path d="M0 ${i*38}H600"/>`).join('')}</g>
  <rect x="65" y="113" width="470" height="424" rx="20" fill="#202d51" stroke="#a5bce2" stroke-width="2"/>
  <path d="M65 160H535" stroke="#a5bce2" stroke-width="2"/>
  <g fill="#b6cced"><circle cx="89" cy="137" r="5"/><circle cx="106" cy="137" r="5"/><circle cx="123" cy="137" r="5"/></g>
  <path d="M105 228H495M105 340H495M105 452H495" stroke="#8195be" stroke-dasharray="4 6" opacity=".65"/>
  <g fill="url(#glass)" stroke="#c5e6ff" stroke-width="2">
   <rect x="108" y="192" width="108" height="68" rx="12"/><rect x="250" y="304" width="108" height="68" rx="12"/><rect x="391" y="416" width="98" height="68" rx="12"/>
  </g>
  <g fill="none" stroke="#bcecf3" stroke-width="4" stroke-linecap="round"><path d="M216 226H304V304M358 338H440V416"/><path d="m297 294 7 10 7-10m122 111 7 11 7-11"/></g>
  <g fill="#e1f6ff"><circle cx="161" cy="226" r="10"/><path d="m291 338 13-13 13 13-13 13Z"/><path d="m427 451 9 9 18-20 4 4-22 25-13-14Z"/></g>`);
 const nodes=flow?[[110,325],[292,205],[292,445],[485,325]]:[[120,205],[120,445],[300,325],[480,205],[480,445]];
 return canvas(flow?'#303b67':'#214e60',`<g stroke="#a9dce7" opacity=".17" stroke-width="1">${Array.from({length:19},(_,i)=>`<path d="M${i*35} 0V650"/>`).join('')}${Array.from({length:20},(_,i)=>`<path d="M0 ${i*35}H600"/>`).join('')}</g>`+
 `<g fill="none" stroke="#a1e6ee" stroke-width="3" opacity=".8">${(flow?[[0,1],[0,2],[1,3],[2,3]]:[[0,2],[1,2],[2,3],[2,4]]).map(([a,b])=>`<path d="M${nodes[a].join(' ')} L${nodes[b].join(' ')}"/>`).join('')}</g>`+
 nodes.map(([x,y],i)=>`<g transform="translate(${x} ${y})"><rect x="-49" y="-44" width="98" height="88" rx="${flow?13:24}" fill="url(#glass)" stroke="#b5e5eb" stroke-width="2"/>${i%2?'<path d="M-23 7h46M-23 -5h35M-23 -17h23" stroke="#e2faff" stroke-width="4" stroke-linecap="round"/>':'<path d="m-23 8 23 -25 23 25 -23 15Z" fill="none" stroke="#e2faff" stroke-width="4"/>'}</g>`).join(''));
}
const art={'gold-craft':jewelry(false),'gemstone':gemstone,'wardrobe':wardrobe,'italian-table':italian,'cafe-table':cafe,'bridal-beauty':beauty,'skin-ritual':skin,'cloud-system':tech(false),'workflow-system':tech(true)};
for(const [name,svg] of Object.entries(art)) fs.writeFileSync(path.join(out,'cyb-builder-'+name+'.svg'),svg);
