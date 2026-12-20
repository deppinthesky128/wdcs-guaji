import fs from 'node:fs';
const f = 'src/game/stage_xii_closure_precheck.test.ts';
let c = fs.readFileSync(f, 'utf8');
c = c.replace(
  "  CURRENT_MOD_SCHEMA_VERSION,\n",
  ""
);
c = c.replace(
  "} from './systems/saveSystem';",
  "} from './systems/saveSystem';\nimport { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';"
);
const oldSsr = /const html = renderToStaticMarkup\([\s\S]*?\n  \);/;
const newSsr = `const html = renderToStaticMarkup(
    React.createElement(Volume12C06StoryPanel, {
      state: s,
      isTerminalReadOnly: false,
      initialSubTab: 'terminalGear',
    }),
  );`;
c = c.replace(oldSsr, newSsr);
c = c.replace("  const noop = () => undefined;\n", "");
fs.writeFileSync(f, c);
console.log('Updated stage_xii_closure_precheck.test.ts');
