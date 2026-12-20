// Original CYB decorative artwork. No external assets or licenses required.
const fs = require('node:fs');
const path = require('node:path');
const drawings = {
  fashion: '<path d="M232 222l-71 55-42 144 58 18 32-83-8 219h200l-8-219 32 83 58-18-42-144-71-55-34 42h-71z"/><path d="M232 222l68 95 69-95M300 317v258M212 480h59m59 0h59"/>',
  jewelry: '<path d="M194 422a106 106 0 1 0 212 0 106 106 0 1 0-212 0M210 422a90 90 0 1 0 180 0 90 90 0 1 0-180 0"/><path d="M249 304l24-39h55l24 39-51 48zM249 304h103m-79-39 28 87 27-87"/>',
  beauty: '<path d="M204 340h115v222H204zM219 308h84v32h-84zM220 308v-28h80v28M342 387h64v175h-64zM351 359h46v28h-46zM220 411h83v80h-83z"/>',
  restaurant: '<circle cx="300" cy="405" r="145"/><circle cx="300" cy="405" r="118"/><path d="M127 260v104q0 22 18 26v163m-30-293v87m24-87v87M474 260q-36 38-33 124h26v169M242 430q45-61 114-49m-92 64q43-35 81-34"/>',
  fitness: '<path d="M151 367l-20 15 80 107 20-15zM369 259l-20 15 80 107 20-15zM211 353l-28 20 109 145 27-20zM329 265l-27 20 108 145 28-20zM263 402l104-78"/>',
  realestate: '<path d="M130 364l169-124 171 124M160 349v211h282V349M212 560V401h69v159m47-163h69v77h-69zM108 560h384"/>',
  education: '<path d="M132 304q87-40 168 15 81-55 168-15v205q-87-40-168 15-81-55-168-15zM300 319v205m-145-174q65-25 121 8m-121 28q65-25 121 8m49-36q56-33 121-8m-121 44q56-33 121-8"/>',
  technology: '<rect x="145" y="273" width="310" height="220" rx="12"/><path d="M118 511h364l-23 25H141zM190 443l52-61 50 30 70-88 48 34"/>',
  retail: '<path d="M161 340h278l-18 225H179zM228 340v-38a72 72 0 0 1 144 0v38M210 407h180m-180 28h180"/>',
  travel: '<path d="M115 500l115-174 78 114 62-92 115 152zM175 409l55-83 49 72m63-8 28-42 47 62"/><circle cx="394" cy="265" r="39"/>',
  creative: '<path d="M157 280h283v257H157zM176 299h245v219H176zM201 479l64-94 62 66 41-48 42 76z"/><circle cx="353" cy="351" r="24"/>',
  wellness: '<path d="M300 530q-112-72-132-175 105 13 132 139 27-126 132-139-20 103-132 175zM300 494q-75-123 0-224 75 101 0 224zM167 527q132 52 266 0"/>',
  home: '<path d="M155 422h290v35H155zM180 457v101m239-101v101M261 420q-25-38-14-85h106q11 47-14 85zM300 334v-79m0 50q-52-8-66-44 49 1 66 44m0-22q47-19 57-58-49 9-57 58"/>',
  other: '<circle cx="247" cy="359" r="85"/><path d="M272 492l82-147 83 147zM133 526h334"/>'
};
const colors = {fashion:['#f2e3e8','#703d58'],jewelry:['#f4ebd9','#86602c'],beauty:['#f6e5e9','#85485d'],restaurant:['#f3e4cd','#984a2b'],fitness:['#e1eeeb','#24565a'],realestate:['#e3edf0','#31566c'],education:['#e8eafa','#3b4f85'],technology:['#e1f0f4','#28556c'],retail:['#f0e6d5','#735334'],travel:['#e2eee5','#39675a'],creative:['#ece5f6','#574080'],wellness:['#e5eedf','#426347'],home:['#eee5d7','#65513c'],other:['#eee9df','#605449']};
for (const [industry, drawing] of Object.entries(drawings)) {
  const [background, ink] = colors[industry];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 740" role="img" aria-label="${industry} line illustration"><rect width="600" height="740" fill="${background}"/><g fill="none" stroke="${ink}"><path d="M32 32h536v676H32z" opacity=".35"/><circle cx="300" cy="389" r="198" opacity=".17"/><circle cx="300" cy="389" r="210" opacity=".12"/><g stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${drawing}</g><path d="M260 635h80" opacity=".6"/></g></svg>`;
  fs.writeFileSync(path.join(__dirname, '../public/images/cyb-builder-' + industry + '-line.svg'), svg);
}
