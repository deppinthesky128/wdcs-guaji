import fs from 'node:fs';
const f = 'src/game/stage_xii_content_06_final_fix.test.ts';
let c = fs.readFileSync(f, 'utf8');
const anchor = '  // Force unlock -> ALL disposal/consumption paths MUST still reject!';
const replacement = `  // Isolate pre-existing D3 fixture items by locking them so negative controls measure ONLY the unlocked memorial token
  for (const it of s.inventory) {
    if (it.itemId !== V12_C06_MEMORIAL_ITEM_ID) it.locked = true;
  }
  // Force unlock -> ALL disposal/consumption paths MUST still reject!`;
if (!c.includes(anchor)) throw new Error('Could not find anchor');
c = c.replace(anchor, replacement);
fs.writeFileSync(f, c);
console.log('Isolated negative control cleanly');
