// Run from repo root: node --import tsx tools/audit-xii-channels.mjs [--write]
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import * as v from '../src/game/data/volume12WorldData.ts'

const prefix = 'docs/reports/Stage-XII-CONTENT-02-'
const read = path => readFileSync(path,'utf8').replaceAll('\r','')
const design = read(prefix+'DESIGN-02.md')
const frozen = read(prefix+'FROZEN-CONFIG-R1.md')
const section = (s,a,b) => s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length)).trim()
const rows = (s,re) => s.replaceAll('\x60','').split('\n').filter(l=>re.test(l))
  .map(l=>l.split('|').slice(1,-1).map(x=>x.trim()))
const maps = Object.values(v.VOLUME12_MAPS).slice(0,9)
// Preserve the original/added split in FINAL. The full runtime objectives are checked below.
const productionMain = v.VOLUME12_QUESTS.slice(0,9)
const main = productionMain.map((q,i)=>[1,2,4,5,7,8].includes(i)?{...q,objectives:q.objectives.slice(0,2)}:q)
const old = Object.values(v.VOLUME12_NODES).slice(0,9)
const puzzles = Object.values(v.VOLUME12_PUZZLES).slice(0,2)
const monsters = Object.values(v.VOLUME12_MONSTERS).filter(m=>maps.some(x=>x.id===m.mapId))
const side = rows(design,/^\| q_v12_side_m/)
const repeats = rows(frozen,/^\| node_v12_m/)
const stages = rows(design,/^\| stg_/)
const defs = [...frozen.replaceAll('\x60','').matchAll(/^  - ((?:q_v12_side|ach_v12)_\w+).*?[：:]\s*([\d.]+)M (.*)$/gm)]
const items = ['沉魂砂','葬土玄铁','沉星地脉金','L1','清源稳神丹','净世莲心露']
const ids = ['mat_v12_soul_sand','mat_v12_burial_iron','mat_v12_star_vein_gold','mat_v12_primordial_l1_fragment','pill_v12_clear_origin_elixir','pill_v12_pure_lotus_dew']
const flags = s=>s.match(/flag_v12_\w+/g)??[]
function reward(s){
  const result = {copper:Number(s.match(/(\d+)万/)[1])*10000}
  for(const [,name,n] of s.replace('L1碎片','L1').matchAll(/([一-龥A-Z0-9]+)×(\d+)/g)){
    const key=ids[items.indexOf(name)]
    assert(key && v.VOLUME12_ITEMS[key],name)
    result[key]=Number(n)
  }
  if(flags(s).length) result.flags=flags(s)
  if(s.includes('relic_xii')) result.relic=s.match(/relic_xii_\w+/)[0]
  if(s.includes('称号')) result.title='三道溯源者'
  return result
}
const nodes = rows(design,/^\| \d+ \| node_v12_m/).map(([num,id,name,code,type,status,unlock,action,condition,first,story,links],index)=>{
  const i=Math.floor(index/6), map=maps[i], q=main[i], reuse=status.includes('复用')
  assert.equal(code,map.v12MapCode)
  assert(id.startsWith('node_v12_m'+code.slice(-2)+'_') && unlock.startsWith(code))
  const group=reuse?'old':type==='主线(机)'?'A':type==='主线'?'B':type.startsWith('支线')?'C':type==='隐藏'?'D':'E'
  const quest=links.match(/q_v12_\w+/)?.[0]
  const resolve=x=>[q.id,side[i][0]].find(y=>y.startsWith(x))
  const pre=unlock.match(/q_v12_\w+/)?.[0]
  if(pre) assert(resolve(pre))
  if(quest) assert(resolve(quest))
  const r=reward(first.split('/')[0])
  const node={id,map:map.id,name,type,group,pre:pre&&resolve(pre),requires:flags(unlock),action,condition,
    first:reuse?old[i].rewards:r,story,quest:quest&&resolve(quest),puzzle:links.match(/puz_v12_\w+/)?.[0],
    links:quest?links.replace(quest,resolve(quest)):links,
    dao:v.VOLUME12_DAO_TRACE_REWARD_SOURCES.filter(x=>x.triggerTargetId===id).map(x=>x.id),
    research:v.VOLUME12_RESEARCH_NATURAL_SOURCES.filter(x=>x.triggerTargetId===id).map(x=>x.id)}
  if(reuse){
    assert.equal(old[i].id,id)
    assert.equal(old[i].mapId,map.id)
    assert.equal(old[i].puzzleId,node.puzzle)
    assert.equal(node.dao.length,1)
    assert.equal(node.first.copper,r.copper)
    assert(r.flags.every(f=>node.first.plotFlags.includes(f)))
  }
  if(group==='E'){
    const [rid,m,d,cd,a,b]=repeats[i]
    assert.equal(rid,id)
    assert.equal(m,code)
    assert(action.endsWith(d+'s (CD '+cd+'s)'))
    const material=b.match(/mat_v12_\w+/)[0]
    assert.equal(r[material],3)
    assert.equal(r.copper,Number(a.match(/\d+/)[0])*10000)
    node.repeat={durationSec:+d,cooldownSec:+cd,copper:Number(b.match(/\d+/)[0])*10000,
      material,qty:JSON.parse(b.split('×')[1].split(' ')[0]),L1Chance:Number(b.match(/(\d+)%/)?.[1]??0)/100}
  }
  return node
})
const extra=defs.map(([,id,m,s],i)=>{
  const first=reward(Number(m)*100+'万+'+s)
  if(i<9){
    const [qid,title,trigger,objective,base,code]=side[i]
    assert.equal(id,qid)
    assert.deepEqual(first,{...reward(base),relic:first.relic})
    assert(design.includes(first.relic+'\x60（\x60'+code.split(' ')[0]))
    return {id,group:'F',map:maps[i].id,title,trigger,objective,code,first}
  }
  return {id,group:'G',requires:defs.slice(0,9).filter((_,j)=>i===12||Math.floor(j/3)===i-9)
    .map(x=>x[3].match(/relic_xii_\w+/)[0]),first}
})
const ledger=[...nodes,...extra].filter(x=>x.group!=='old')
const expected=[
 [3,6700000,3,3,3,0,0,0],[3,6000000,3,3,3,0,0,0],[21,25200000,8,8,8,6,0,0],
 [9,15600000,6,6,6,0,3,0],[9,9000000,9,9,9,0,0,0],[9,36000000,8,8,8,3,3,0],[4,67000000,10,10,10,10,6,2],
 [58,165500000,47,47,47,19,12,2]]
const totals=[...'ABCDEFG','总计'].map((g,i)=>{
  const list=ledger.filter(x=>i===7||x.group===g)
  const actual=[list.length,...['copper',...ids].map(k=>list.reduce((sum,x)=>sum+(x.first[k]??0),0))]
  console.log(g,actual.join(' '))
  if(String(actual)!==String(expected[i])) console.error(list.map(x=>[x.id,x.first]),'delta',actual.map((n,j)=>n-expected[i][j]))
  assert.deepEqual(actual,expected[i])
  return [g,...actual]
})
assert.equal(ledger.filter(x=>x.first.title).length,1)
const prep=ledger.flatMap(x=>x.first.flags??[]).filter(f=>f.includes('_prep_'))
assert.equal(new Set(prep).size,3)
assert.equal(nodes.length,54)
assert.equal(stages.length+puzzles.flatMap(x=>x.stages).length,12)
assert.equal(monsters.length,9)
assert.equal(v.VOLUME12_DAO_TRACE_REWARD_SOURCES.length,72)
assert.equal(v.VOLUME12_DAO_TRACE_REWARD_SOURCES.reduce((s,x)=>s+x.amount,0),150)
for(const x of ledger){
  assert(!v.VOLUME12_DAO_TRACE_REWARD_SOURCES.concat(v.VOLUME12_RESEARCH_NATURAL_SOURCES).some(y=>y.triggerTargetId===x.id))
  assert(Object.keys(x.first).every(k=>['copper','relic','flags','title',...ids].includes(k)))
}

// Distinguish acceptance from claim. Clues are references, never hard prerequisites.
const graph=new Map(), optional=new Set()
function add(id,deps=[],opt=false){
  assert(id && !graph.has(id),id)
  graph.set(id,deps.filter(Boolean))
  if(opt) optional.add(id)
}
add('flag_v12_entered_plateau_routes')
for(const m of maps){
  const u=m.unlockCondition
  assert.deepEqual(u,m.regionOrder===1 || ['XII-01','XII-04','XII-07'].includes(m.v12MapCode)
    ? {minRealmIndex:29,requireImmortal:true,requiredPlotFlags:['flag_v12_entered_plateau_routes']}
    : {minRealmIndex:29,requireImmortal:true,completeQuestId:main[maps.indexOf(m)-1].id})
  add(m.id,[u.completeQuestId,...u.requiredPlotFlags??[]])
}
for(const m of monsters) add(m.id,[m.mapId])
const additions=q=>nodes.filter(n=>n.quest===q.id && ['A','B'].includes(n.group))
for(const q of main){
  assert(Object.values(v.VOLUME12_NPCS).some(x=>x.id===q.giverNpcId))
  add('accept:'+q.id,[q.requiredMapId,q.prereqQuestId])
  for(const {targetId} of q.objectives) assert.equal([...old,...nodes,...monsters].find(x=>x.id===targetId)?.mapId,q.requiredMapId)
  add(q.id,['accept:'+q.id,...q.objectives.map(o=>o.targetId),...additions(q).map(n=>n.id)])
}
for(const x of extra){
  if(x.group==='G'){ add(x.id,x.requires,true);continue }
  const linked=nodes.filter(n=>n.quest===x.id)
  assert(linked.every(n=>n.map===x.map && n.group==='C'))
  assert.equal(x.trigger.match(/node_v12_\w+/)[0],linked[0].id)
  add('accept:'+x.id,[x.map,linked[0].id,...flags(x.trigger)],true)
  add(x.id,['accept:'+x.id,...linked.map(n=>n.id)],true)
  add(x.first.relic,[x.id],true)
  for(const f of x.first.flags??[]) add(f,[x.id],true)
}
for(const n of nodes){
  const deps=[n.map,n.pre&&'accept:'+n.pre,...n.requires]
  if(n.puzzle){
    const orig=puzzles.find(p=>p.id===n.puzzle)
    if(orig) assert.equal(orig.mapId,n.map)
    else {
      const seq=stages.filter(s=>s[6].includes(n.id.slice(9,12)))
      assert.equal(seq.length,n.map.includes('m08')?4:3)
      for(const [id,,clue,,,,flag] of seq){
        for(const ref of clue.match(/node_v12_\w+/g)??[]) assert(nodes.some(x=>x.id===ref))
        add(id,[...deps])
        add(flag,[id])
        deps.push(flag)
      }
    }
    add(n.puzzle,[...deps])
    deps.push(n.puzzle)
  }
  add(n.id,deps,['C','D','E'].includes(n.group))
  for(const f of n.first.flags??n.first.plotFlags??[]) if(f!=='flag_v12_netherworld_clue_found') add(f,[n.id])
}
for(const [boss,flag] of rows(frozen,/^\| v12_boss_/)){
  assert(graph.has(boss)&&graph.has(flag))
}
for(const includeOptional of [true,false]){
  const reached=new Set()
  for(let size=-1;size!==reached.size;){
    size=reached.size
    for(const [id,deps] of graph) if((includeOptional||!optional.has(id)) && deps.every(d=>reached.has(d))) reached.add(id)
  }
  for(const x of includeOptional?[...graph.keys()]:main.map(q=>q.id)) assert(reached.has(x),'unreachable '+x)
}
const md=(headers,list)=>[headers,headers.map(()=> '---'),...list].map(row=>'| '+row.map(x=>x||'无').join(' | ')+' |').join('\n')
const json=x=>'\x60'+JSON.stringify(x)+'\x60'
const doc=[
  '# Stage XII-CONTENT-02-FROZEN-CONFIG-FINAL｜三条主通道正式实施规格',
  '正式源码 d75c18c37bfea6ca071676e7a2ace07f96566efb，设计截止 af43cbd2c30169155594cd7d5ab2b245e09adb1c。以下参数固定，历史允许范围仅作溯源。IMPL-0 仅实现公共能力。正式注册分三篇进行。',
  section(frozen,'## 1.','## 2.'),
  '## 地图与通关条件',
  '共同要求 perfect_zhetian、仙人、R29。三入口同步，三道全部完成后方可进入 XII-10。各图环境系数 1。主线保留原 ID、目标、奖励及已领奖状态。首图仅深化引导。其余六图增加指定探索目标。接取与领奖分开，既有探索可追认，已领奖旧档可回补新节点。支线线索仅提示解法，不作硬锁。',
  md(['地图','ID','前置','侵蚀/min','采集'],maps.map(m=>[m.name,m.id,m.unlockCondition.completeQuestId??m.unlockCondition.requiredPlotFlags.join(),m.v12CorruptionRatePerMin,m.gatheringIds?.join()])),
  md(['主线','NPC','前置任务','原目标','追加目标','原奖励'],main.map(q=>[q.id+' '+q.title,q.giverNpcId,q.prereqQuestId,q.objectives.map(o=>o.type+' '+o.targetId+' ×'+o.required).join('、'),additions(q).map(n=>n.id).join(),json(q.rewards)])),
  '## 探索登记表（9 复用，45 新增）',
  '地图必须已开放且身处当地。每个节点均以 completedNodes 中的自身 ID 记录首次完成。flags 或 plotFlags 列出额外旗标。除 E 类外均无冷却及重复奖励。非定时交互无读条；谜题与对话在线主动完成。定时探索仅单次收尾。旧节点保留原有随机加成及可选古地府线索。每条既有节点道痕 1 点，研究栏空即无研究。机关奖励与同名新节点共用一次结算。XII-01 三选一共享完成记录与奖励。',
  md(['资源简称',...items],[['物品 ID',...ids]]),
  ...maps.map(m=>'### '+m.name+' · '+m.id+'\n\n'+md(['节点','类型','前置任务和旗标','操作及耗时','判定','首次奖励及完成旗标','重复及冷却（秒）','任务 / 机关 / Boss','道痕 / 研究','剧情'],nodes.filter(n=>n.map===m.id).map(n=>[n.id+' '+n.name,n.group+' '+n.type,[n.pre,...n.requires].filter(Boolean).join(),n.action,n.condition,json(n.first),n.repeat&&json(n.repeat),n.links,(n.dao.join()||'无')+' / '+(n.research.join()||'无'),n.story]))),
  '## 九项独立支线、遗物与成就',
  '支线触发节点可先探后接，已满足目标按节点记录追认。支线 claimed 后不重发。每件遗物由对应支线唯一发放，仅记 xiiRelics（itemId、code、channel、acquiredAt、sourceId）。成就按权威收藏集合同步，奖励与 xiiCollectionAchievements 的 unlockedAt、rewarded 同步提交。称号三道溯源者严格零属性、零乘区。',
  md(['任务','名称与地图','触发','目标','遗物','奖励'],extra.slice(0,9).map(x=>[x.id,x.title,x.trigger,x.objective,x.code,json(x.first)])),
  section(design,'| 成就 ID','## 10.').replace('候选，',''),
  '## 保留单阶机关和独立原奖励',
  ...puzzles.map(p=>p.title+' · '+v.VOLUME12_DAO_TRACE_REWARD_SOURCES.find(x=>x.triggerTargetId===p.id).id+'\n\n'+json(p)),
  section(design,'### 6.1','## 7.'),
  '## 守关实体与击杀奖励',
  ...monsters.filter(m=>m.tier==='boss').map(m=>{
    const {phases,v12MechanismTag,...original}=m
    return json(original)
  }),
  section(frozen,'## 3.','## 6.').replaceAll('候选','').replaceAll('推荐冻结值','冻结值'),
  '## 新增一次性奖励（A 机关、B 枢纽、C 支线探索、D 隐藏、E 重复首领、F 支线任务、G 成就）',
  md(['组','条目','铜',...items],totals.map(row=>row.map(String))),
  '额外合计为 9 件遗物、3 个准备旗标、1 个荣誉称号。新增永久属性、道痕与研究均为零。',
  section(design,'## 11.','## 12.'),
  section(design,'## 14.','## 15.')
].join('\n\n').replaceAll('重复首领','重复节点首次').replace(/[ \t]+$/gm,'')+'\n'
for(const [file,s] of [[prefix+'FROZEN-CONFIG-FINAL.md',doc],['tools/xii-channels.json',JSON.stringify({nodes,extra,stages,dependencies:Object.fromEntries(graph)},null,2)+'\n']]){
  if(process.argv.includes('--write')) writeFileSync(file,s)
  else assert(read(file)===s,'configuration drift: '+file)
}
console.log('IMPL-0A PASS',graph.size,'reachable, including 9 hidden events. Main routes independent of optional content.')

/** Compare live registries, including the merged application data, with the approved ledger. */
const { EXPLORATION_NODES, EXPLORATION_NODE_MAP, EXPLORATION_PUZZLES } = await import('../src/game/data/explorationData.ts')
const { QUESTS } = await import('../src/game/data/techniques.ts')
const { MONSTERS } = await import('../src/game/data/maps.ts')
const { channelRelics, channelCollections } = await import('../src/game/systems/volume12System.ts')
const { tombCryptPhases } = await import('../src/game/data/tombCryptData.ts')
const { fourPolesPhases } = await import('../src/game/data/fourPolesData.ts')
const soul = nodes.slice(0,18)
const registered = EXPLORATION_NODES.filter(n=>maps.slice(0,3).some(m=>m.id===n.mapId))
assert.equal(registered.length,18)
assert.equal(soul.filter(n=>n.group!=='old').length,15)
const normalize = r => {
  const items=ids.filter(id=>r[id]).map(itemId=>({itemId,count:r[itemId]}))
  return {copper:r.copper,...(items.length && {items}),...(r.flags && {plotFlags:r.flags})}
}
for(const n of soul){
  const x = EXPLORATION_NODE_MAP[n.id]
  assert.equal(registered.filter(y=>y.id===n.id).length,1)
  assert.equal(v.VOLUME12_NODES.find(y=>y.id===n.id),x)
  assert.equal(x.modId,'perfect_zhetian')
  assert(x.requireOnMap)
  assert.deepEqual([x.mapId,x.title,x.summary,x.narrative,x.requiredFlags??[],x.requiredQuestStarted,x.puzzleId],
    [n.map,n.name,n.condition,n.story,n.requires,n.pre,n.puzzle],n.id)
  assert.equal(x.category,({C:'side',D:'hidden',E:'repeatable'})[n.group]??'main')
  assert.equal(x.actionType??'investigate',n.action.split(/[ （]/)[0])
  assert.equal(x.observationDurationSec,Number(n.action.match(/(\d+)s/)?.[1])||undefined)
  assert.deepEqual(x.rewards,n.group==='old'?n.first:normalize(n.first),n.id)
  assert.equal(Boolean(x.skipV12StatSnapshotBonus),n.group!=='old')
  if(n.group==='D')assert.equal(x.requireMapABComplete,false)
  if(n.repeat){
    const r=n.repeat
    assert(x.repeatable)
    assert.equal(x.cooldownSec,r.cooldownSec)
    const items=[{itemId:r.material,count:r.qty}]
    if(r.L1Chance)items.push({itemId:ids[3],count:1,chance:r.L1Chance})
    assert.deepEqual(x.repeatRewards,{copper:r.copper,items})
  }else assert(!x.repeatable && !x.repeatRewards)
}
assert.deepEqual(Object.keys(EXPLORATION_NODE_MAP[soul[4].id].encounterReplies),['安抚','询问','静观'])
for(const [i,q] of productionMain.entries()){
  assert.equal(QUESTS.find(y=>y.id===q.id),q)
  assert.equal(q.type,'main')
  assert.deepEqual(q.objectives,[...main[i].objectives,...additions(q).map(n=>({
    type:'explore',targetId:n.id,targetName:n.name,required:1}))])
}
for(const [i,x] of extra.slice(0,3).entries()){
  const q = QUESTS.find(q=>q.id===x.id), sources=soul.filter(n=>n.quest===x.id)
  assert.equal(q.type,'side')
  assert.equal(q.title,x.title)
  assert.equal(q.requiredMapId,x.map)
  assert.deepEqual(q.requiredPlotFlags,[...sources[0].requires,...(i?sources[0].first.flags:[])])
  assert.deepEqual(q.objectives,sources.map(n=>({type:'explore',targetId:n.id,targetName:n.name,required:1})))
  assert.deepEqual(q.rewards,normalize(x.first))
  assert.equal(channelRelics.find(r=>r.sourceId===q.id).itemId,x.first.relic)
}
const ach=channelCollections[0]
assert.deepEqual(ach.relics.map(x=>x.itemId),extra.slice(0,3).map(x=>x.first.relic))
assert.equal(ach.id,extra[9].id)
assert.deepEqual({copper:ach.copper,...Object.fromEntries(ach.items)},extra[9].first)
const puzzle=EXPLORATION_PUZZLES[soul[7].puzzle]
assert.equal(EXPLORATION_PUZZLES[soul[12].puzzle].stages.length,1)
assert.equal(puzzle.stages.length,3)
assert.deepEqual(puzzle.rewards,{})
for(const [i,s] of puzzle.stages.entries()){
  const [id,title,,question,answer,feedback,flag]=stages[i]
  assert.deepEqual([s.id,s.title,s.prompt+s.options.map(o=>o.id+'.'+o.label).join(' / '),s.solution,s.wrongFeedback,s.stageFlag],
    [id,title,question,[answer.replaceAll('*','')[0]],feedback,flag])
}
const boss=MONSTERS.v12_boss_soul_river_emperor
assert.equal(boss.v12MechanismTag,'v12_mech_soul_river_convergence')
const window={cycleSec:10,durationSec:5,baseDropRatio:.24,startImmediately:true,label:'魂河侵袭'}
assert.deepEqual(boss.phases,[
  {phaseIndex:1,name:'魂河侵袭',hpThresholdPct:1,atkMult:1,lockHpAtThreshold:true,playerOutputDebuff:window},
  {phaseIndex:2,name:'万魂护体',hpThresholdPct:.6,atkMult:1.1,lockHpAtThreshold:true,shieldHpRatio:.4,
    playerOutputDebuff:{...window,activeWhileShieldOnly:true}},
  {phaseIndex:3,name:'逆流反噬',hpThresholdPct:.25,atkMult:1.22,lockHpAtThreshold:true}
])
// ---------------- IMPL-B: Emperor Tomb (XII-04 ~ XII-06) ----------------
const tomb = nodes.slice(18,36)
const tombRegistered = EXPLORATION_NODES.filter(n=>maps.slice(3,6).some(m=>m.id===n.mapId))
assert.equal(tombRegistered.length,18)
assert.equal(tomb.filter(n=>n.group!=='old').length,15)
for(const n of tomb){
  const x = EXPLORATION_NODE_MAP[n.id]
  assert.equal(tombRegistered.filter(y=>y.id===n.id).length,1)
  assert.equal(v.VOLUME12_NODES.find(y=>y.id===n.id),x)
  assert.equal(x.modId,'perfect_zhetian')
  if(n.group!=='old') assert(x.requireOnMap)
  // Legacy tomb survey nodes are gated by map unlock + quest objective recognition, not a node-level quest gate.
  const expectedPre = n.group==='old' ? undefined : n.pre
  assert.deepEqual([x.mapId,x.title,x.summary,x.narrative,x.requiredFlags??[],x.requiredQuestStarted,x.puzzleId],
    [n.map,n.name,n.condition,n.story,n.requires,expectedPre,n.puzzle],n.id)
  assert.equal(x.category,({C:'side',D:'hidden',E:'repeatable'})[n.group]??'main')
  assert.equal(x.actionType??'investigate',n.action.split(/[ （]/)[0])
  assert.equal(x.observationDurationSec,Number(n.action.match(/(\d+)s/)?.[1])||undefined)
  assert.deepEqual(x.rewards,n.group==='old'?n.first:normalize(n.first),n.id)
  assert.equal(Boolean(x.skipV12StatSnapshotBonus),n.group!=='old')
  if(n.group==='D')assert.equal(x.requireMapABComplete,false)
  if(n.repeat){
    const r=n.repeat
    assert(x.repeatable)
    assert.equal(x.cooldownSec,r.cooldownSec)
    const items=[{itemId:r.material,count:r.qty}]
    if(r.L1Chance)items.push({itemId:ids[3],count:1,chance:r.L1Chance})
    assert.deepEqual(x.repeatRewards,{copper:r.copper,items})
  }else assert(!x.repeatable && !x.repeatRewards)
}
for(const x of extra.slice(3,6)){
  const q = QUESTS.find(q=>q.id===x.id), sources=tomb.filter(n=>n.quest===x.id)
  assert.equal(q.type,'side')
  assert.equal(q.title,x.title)
  assert.equal(q.requiredMapId,x.map)
  assert(Object.values(v.VOLUME12_NPCS).some(y=>y.id===q.giverNpcId))
  assert.deepEqual(q.requiredPlotFlags,[...sources[0].requires,...sources[0].first.flags])
  assert.deepEqual(q.objectives,sources.map(n=>({type:'explore',targetId:n.id,targetName:n.name,required:1})))
  assert.deepEqual(q.rewards,normalize(x.first))
  assert.equal(channelRelics.find(r=>r.sourceId===q.id).itemId,x.first.relic)
}
const tombAch=channelCollections[1]
assert.deepEqual(tombAch.relics.map(x=>x.itemId),extra.slice(3,6).map(x=>x.first.relic))
assert.equal(tombAch.id,extra[10].id)
assert.deepEqual({copper:tombAch.copper,...Object.fromEntries(tombAch.items)},extra[10].first)
const tombPuzzle=EXPLORATION_PUZZLES[tomb[7].puzzle]
assert.equal(tomb[7].puzzle,'puz_v12_m05_three_coffin_seal')
assert.equal(tombPuzzle.stages.length,3)
assert.deepEqual(tombPuzzle.rewards,{})
for(const [i,s] of tombPuzzle.stages.entries()){
  const [id,title,,question,answer,feedback,flag]=stages[3+i]
  assert.deepEqual([s.id,s.title,s.prompt+s.options.map(o=>o.id+'.'+o.label).join(' / '),s.solution,s.wrongFeedback,s.stageFlag],
    [id,title,question,[answer.replaceAll('*','')[0]],feedback,flag])
}
const tombBoss=MONSTERS.v12_boss_tomb_coffin_emperor
assert.equal(tombBoss.v12MechanismTag,'v12_mech_tomb_coffin_revival')
assert.deepEqual(tombBoss.phases,tombCryptPhases)
assert.equal(tombBoss.level,320)
assert.equal(tombBoss.hp,1.3e25)
assert.equal(tombBoss.atk,4.4e23)
assert.equal(tombBoss.def,2.6e23)
// ---------------- IMPL-C: Four Poles (XII-07 ~ XII-09) ----------------
const four = nodes.slice(36,54)
const fourRegistered = EXPLORATION_NODES.filter(n=>maps.slice(6,9).some(m=>m.id===n.mapId))
assert.equal(fourRegistered.length,18)
assert.equal(four.filter(n=>n.group!=='old').length,15)
for(const n of four){
  const x = EXPLORATION_NODE_MAP[n.id]
  assert.equal(fourRegistered.filter(y=>y.id===n.id).length,1)
  assert.equal(v.VOLUME12_NODES.find(y=>y.id===n.id),x)
  assert.equal(x.modId,'perfect_zhetian')
  if(n.group!=='old') assert(x.requireOnMap)
  const expectedPre = n.group==='old' ? undefined : n.pre
  assert.deepEqual([x.mapId,x.title,x.summary,x.narrative,x.requiredFlags??[],x.requiredQuestStarted,x.puzzleId],
    [n.map,n.name,n.condition,n.story,n.requires,expectedPre,n.puzzle],n.id)
  assert.equal(x.category,({C:'side',D:'hidden',E:'repeatable'})[n.group]??'main')
  assert.equal(x.actionType??'investigate',n.action.split(/[ （]/)[0])
  assert.equal(x.observationDurationSec,Number(n.action.match(/(\d+)s/)?.[1])||undefined)
  assert.deepEqual(x.rewards,n.group==='old'?n.first:normalize(n.first),n.id)
  assert.equal(Boolean(x.skipV12StatSnapshotBonus),n.group!=='old')
  if(n.group==='D')assert.equal(x.requireMapABComplete,false)
  if(n.repeat){
    const r=n.repeat
    assert(x.repeatable)
    assert.equal(x.cooldownSec,r.cooldownSec)
    const items=[{itemId:r.material,count:r.qty}]
    if(r.L1Chance)items.push({itemId:ids[3],count:1,chance:r.L1Chance})
    assert.deepEqual(x.repeatRewards,{copper:r.copper,items})
  }else assert(!x.repeatable && !x.repeatRewards)
}
for(const x of extra.slice(6,9)){
  const q = QUESTS.find(q=>q.id===x.id), sources=four.filter(n=>n.quest===x.id)
  assert.equal(q.type,'side')
  assert.equal(q.title,x.title)
  assert.equal(q.requiredMapId,x.map)
  assert(Object.values(v.VOLUME12_NPCS).some(y=>y.id===q.giverNpcId))
  assert.deepEqual(q.requiredPlotFlags,[...sources[0].requires,...sources[0].first.flags])
  assert.deepEqual(q.objectives,sources.map(n=>({type:'explore',targetId:n.id,targetName:n.name,required:1})))
  assert.deepEqual(q.rewards,normalize(x.first))
  assert.equal(channelRelics.find(r=>r.sourceId===q.id).itemId,x.first.relic)
}
const fourAch=channelCollections[2]
assert.deepEqual(fourAch.relics.map(x=>x.itemId),extra.slice(6,9).map(x=>x.first.relic))
assert.equal(fourAch.id,extra[11].id)
assert.deepEqual({copper:fourAch.copper,...Object.fromEntries(fourAch.items)},extra[11].first)
const totalAch=channelCollections[3]
assert.equal(totalAch.id,extra[12].id)
assert.deepEqual(totalAch.relics.map(x=>x.itemId),extra.slice(0,9).map(x=>x.first.relic))
assert.deepEqual({copper:totalAch.copper,...Object.fromEntries(totalAch.items),title:'三道溯源者'},extra[12].first)
const fourPuzzle=EXPLORATION_PUZZLES[four[7].puzzle]
assert.equal(four[7].puzzle,'puz_v12_m08_four_poles_coord_array')
assert.equal(fourPuzzle.stages.length,4)
assert.deepEqual(fourPuzzle.rewards,{})
for(const [i,s] of fourPuzzle.stages.entries()){
  const [id,title,,question,answer,feedback,flag]=stages[6+i]
  assert.deepEqual([s.id,s.title,s.prompt+s.options.map(o=>o.id+'.'+o.label).join(' / '),s.solution,s.wrongFeedback,s.stageFlag],
    [id,title,question,[answer.replaceAll('*','')[0]],feedback,flag])
}
const fourBoss=MONSTERS.v12_boss_four_poles_emperor
assert.equal(fourBoss.v12MechanismTag,'v12_mech_four_poles_suppression')
assert.deepEqual(fourBoss.phases,fourPolesPhases)
assert.deepEqual([fourBoss.level,fourBoss.hp,fourBoss.atk,fourBoss.def,fourBoss.attackSpeed,fourBoss.ignoreDefRate,fourBoss.critDmgReduction],
  [325,2.8e25,7.8e23,4.5e23,1.22,0.54,0.57])
console.log('IMPL-C PASS · 18 four-poles nodes, 3 main + 3 side, 1 array(4 stages), 3 relics, 1 collection; total array reward 0')
console.log('IMPL-B PASS · 18 tomb nodes, 3 main + 3 side, 1 array, 3 relics, 1 collection, 3 phases')
console.log('IMPL-A PASS · 18 nodes, 3 main + 3 side, 2 arrays, 3 relics, 1 collection, 3 phases')
