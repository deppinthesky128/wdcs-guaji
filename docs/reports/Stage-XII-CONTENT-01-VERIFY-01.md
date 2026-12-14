# Stage XII-CONTENT-01-VERIFY-01｜远端交付一致性与正常主线路径补充验收

2026-12-14 · `deppinthesky128/wdcs-guaji` · `test/xii-content-01-verify-01`

**工程结论**　VERIFY-A 内容一致，历史不同。VERIFY-B 两项补充测试通过。一个未进入古地府的角色经正式传送到达全部 24 张主线图，领取 25 项主线任务奖励并达成 `shatter_origin`。另一角色用于核验旧档道痕。六项指定检查均通过，提交 GPT 最终验收。

本分支直接父提交为 `31e2f6c08ca08a6e871cb2a5717c8fd3bfbe2433`。仅新增本报告与 [route_verify 测试](../../src/game/stage_xii_content_01_route_verify.test.ts)，测试 Blob 为 `96b320b225af7309fe27ee811368446d002e1956`。未改生产逻辑、历史测试、配置或依赖声明。

## A　交付证据

| 核验对象 | Commit | 根 Tree |
|---|---|---|
| 父基线 `test/xii-batch4-d-e` | `5d0fa7ca2a71edda2b7c89c8357273db51bb2a16` | `5853a34a10cf87c22e25a8c2d4611fc5c645fef5` |
| 设计 R1 | `5087a9dda8bc7b448e7fa15590d295ca7d95283f` | `3c7032424b8ab6562f274cea8c5ace0e98bc4012` |
| 核验前本地 HEAD 及远端实施 HEAD | `31e2f6c08ca08a6e871cb2a5717c8fd3bfbe2433` | `6435062e6491461c8ff53dc23307c85235642cb8` |
| bundle 内原始本地交付 HEAD | `f94b813bd5adfcfe78ed693a4a25b1032ca2bcb6` | `26fb1b272168c6e320b953add507abfe7850b681` |

建分支前执行下列检查。`rev-parse` 与实施分支 `ls-remote` 均返回上表的 `31e2f6c0…`，`main` 返回 `c795116671eca35e4986c8c38813f89dac7d8079`。日志仅有 `31e2f6c Add files via upload`，本地与跟踪分支左右计数 `0 0`。GitHub Compare 同样为领先 1、落后 0、变更 23 个文件。

~~~sh
git rev-parse HEAD
git ls-remote origin refs/heads/test/xii-content-01-impl-01
git ls-remote origin refs/heads/main
git log --oneline 5d0fa7ca..HEAD
git diff --name-status 5d0fa7ca..HEAD
git rev-list --left-right --count HEAD...origin/test/xii-content-01-impl-01
~~~

### A1　原始提交链

`git bundle verify` 通过，bundle 为 29,931 字节，前置提交是 `5d0fa7ca…`。隔离对象库中只读取原始提交及树，未应用 patch。`git fsck --connectivity-only --no-dangling HEAD f94b813` 退出 0。以下均为单父提交。

| 工作包 | 提交 | 直接父提交 |
|---|---|---|
| A | `0b3bcda28b297ed9f492f8419bbd1c8702961ac6` | `5d0fa7ca2a71edda2b7c89c8357273db51bb2a16` |
| B | `218340187e329fd88fd30b181054d1a26a18a771` | `0b3bcda28b297ed9f492f8419bbd1c8702961ac6` |
| C | `bd4b5f3ea347261d3755d9b39aa7ec90b26951b6` | `218340187e329fd88fd30b181054d1a26a18a771` |
| D | `93e34b2d9a54f7d579c28eda9b7aa499db38b8bd` | `bd4b5f3ea347261d3755d9b39aa7ec90b26951b6` |
| 报告 | `f94b813bd5adfcfe78ed693a4a25b1032ca2bcb6` | `93e34b2d9a54f7d579c28eda9b7aa499db38b8bd` |

远端上传提交直接接在父基线上，包含五次修改的最终快照和六个转运附件。bundle 中的历史没有作为远端实施提交的祖先推送，左右计数 `f94b813...31e2f6c` 为 `5 1`。将对象封装在普通文件中不会自动注册为 GitHub 的可查询提交。本次 GitHub 插件按完整 SHA 查询 D 与报告均返回 422（No commit found），与前审 404 的“无法按 SHA 取回”结论一致。选择上传的具体动机无法从 Git 确认。

### A2　逐文件核验

`git ls-tree -r -z` 对比路径、模式、类型和对象 ID。bundle 的 528 个文件全部匹配实施树中对应的文件，本地实际测试副本的 528 个原文件逐个按原始字节重算 Git Blob，差异 0。此结果证明现存快照一致，无法倒推原执行者当时未提交的工作区或测试过程。

| 子树或配置 | 两端共同对象 SHA |
|---|---|
| `src` | `40d3a42b4b7b6358f735b33662c5ca4df8ce7ba4` |
| `docs` | `72f00c0e5299dc4ce17bd018ea119b338a2a214e` |
| `package.json` | `86c42d6bdb7e6038c748280e84409b36600b77eb` |
| `tsconfig.json` | `fca23493e5d16909e0185dde78d031c7edc0180f` |
| `vite.config.ts` | `8f86cd019c906ed42545641bd8d1fd7761a76278` |

相对父基线共有 3 个业务文件、12 个测试文件、1 个辅助文件及 1 份实施报告。下列清单列出这 17 个文件的共同 Blob。其余 6 项均为远端新增转运文件，五个 patch 与从原始链按 `git format-patch --signature=2.39.5` 逐文件重新生成的结果逐字节一致。

| 状态 | 相对父基线的文件 | Blob SHA |
|---|---|---|
| A | `docs/reports/Stage-XII-CONTENT-01-IMPL-01.md` | `5a164bc15b91bd5d03492117dddc7375f646d3a6` |
| M | `src/components/Volume12View.tsx` | `c41337c77970bd8e8ff8a2270baacc558367cfaf` |
| M | `src/game/data/volume12WorldData.ts` | `ec028a7c413b5d94706ad0e3e1c125d1ab87dbae` |
| M | `src/game/stage_xii_batch3_3a1.test.ts` | `f4d845b6f9556e65013a45443645f82d584df47e` |
| M | `src/game/stage_xii_batch3_3a2.test.ts` | `d09bbf2b3cf117a0291b5761e43d367dcdb7b2f2` |
| M | `src/game/stage_xii_batch3_3a2_r1.test.ts` | `90b4a12bc70f8d5e77095fae25a84f9fe8bb62cd` |
| M | `src/game/stage_xii_batch3_3a2_r2.test.ts` | `adfcd9262664700748edb0a9b5845c6e0fc153fc` |
| M | `src/game/stage_xii_batch3_3a3_2.test.ts` | `e71a37ac0b1f7bf826cc8c8d79b8b4a60d539789` |
| M | `src/game/stage_xii_batch3_3a3_2_r1.test.ts` | `873f380afccb906289aaa145f1bac39e1129edf3` |
| M | `src/game/stage_xii_batch4_a.test.ts` | `37910c00abdf8e5159b4ea4275c26dd96f36e558` |
| M | `src/game/stage_xii_batch4_c.test.ts` | `a182deb356e7ed812f13f699f3388061dc71a7b1` |
| M | `src/game/stage_xii_batch4_c_fix01.test.ts` | `359953fbf28318d62d943aca04c3647ac5dda0d9` |
| M | `src/game/stage_xii_batch4_d_c.test.ts` | `4c36df6b62c7e03c6ca312c6fbabc1b314da785c` |
| A | `src/game/stage_xii_content_01_impl.test.ts` | `0132ac7da660bd3a0bb5d3e89ac1c47f6974d543` |
| M | `src/game/stage_xii_map_01.test.ts` | `993c56eb0a308f1bfbf7c8e9a4eb2ee59c921fdf` |
| M | `src/game/systems/volume12System.ts` | `2efae54b3a36dd9d400b4bac1153ac29cd1e9918` |
| M | `src/game/testHelpers/v12TestHelpers.ts` | `08600d48d86e868ec624d6bc9b86c2a28a060bdd` |
| A 转运 | `0001-feat-v12-IMPL-A-decouple-P7-core-L2-L3-M21-nodes-ch6.patch` | `7dff7942f872b338b91aa1f21c352239e9dc2a4d` |
| A 转运 | `0002-feat-v12-IMPL-B-add-mainline-revival-research-altern.patch` | `46bd73376a95604db428675cbc6d480b7ddc4c68` |
| A 转运 | `0003-feat-v12-IMPL-C-redistribute-10-dao-trace-points-wit.patch` | `a520c7b63c2dfdaf1b4be600bc5d8af5ed7c4012` |
| A 转运 | `0004-feat-xii-content-01-IMPL-D-UI-copy-sync-test-alignme.patch` | `5a98589845a5603ea6f977f18b3ad9ea3c76f919` |
| A 转运 | `0005-docs-xii-content-01-add-Stage-XII-CONTENT-01-IMPL-01.patch` | `6f178a7f3d3978d77a130f0a20396cb683c51eb7` |
| A 转运 | `test-xii-content-01-impl-01.bundle` | `5ca910b26e855894504bdb707f4e0ce94d81b9d5` |

排除上述六个文件后，**差异清单为空**。已核对未过滤差异的每个路径，仅有上述六项。复核命令退出 0。

~~~sh
git diff --exit-code f94b813 31e2f6c -- . ':(exclude)000*.patch' ':(exclude)test-xii-content-01-impl-01.bundle'
~~~

## B　正常玩家路径

### B-01 至 B-03　连续单档

从已开启 Mod、仙帝境且完成第十一卷的角色进入第十二卷。只预置前卷条件、测试装备、基础资源和充足研究材料，使用可控时钟与固定 RNG。初次精简装备在高阳战超时，换用原 TC-05 的高属性装备及词缀后通过。未调整任何怪物参数，不评价战力平衡或 L2 获取效率。

- 地图通过 `enterVolume12` 和 `syncUnlockedMaps` 解锁。正式传送是 `src/App.tsx` 的局部 `handleTravelMap` 回调。测试从源码提取并执行回调，绑定真实 `MAPS`、`canTravelVolume12Map` 和 `stopActivityIfLeavingCombatMap`。仅替代同步草稿、提示和声音宿主，不启动浏览器。若无法提取回调则失败。每次核对传送前权限及传送后位置，无直接写入地图字段。
- 任务使用 `autoOfferMainQuests` 或 `canAcceptQuest` + `acceptQuest`，检查前驱已领奖、旗标满足和活动状态。M06 段德交互走 `interactNpcForExploration`，解谜提交正式答案，计时探索与战斗均走 `advanceGame`。`syncQuestProgress` 后要求完成，再通过 `claimQuestReward` 领奖。未设置前置旁路。
- 进入时仅 M01/M04/M07 开放。三道未合流时不可前往 M10。M01、M04 自然产生古地府线索，发现入口不等于参与支线。主线角色从未传送至 H 图，未接取 H 任务、完成 H 节点、解谜或击败镇魂帝，未注入归流旗标。M21 深层互证前验证 M22、战斗槽、断脉任务均受限。M23 任务领奖前同样不能前往 M24。

| 正常路径实测检查点 | 权限 | 道痕 | 意识 / 原初 / 复活（百分比） |
|---|---|---:|---|
| 魂河 M01–03 | P1 | 7 | 0 / 0 / 0 |
| 天帝葬坑 M04–06 | P1 | 13 | 段德对话完成 |
| 四极浮土 M07–09，三道合流 | P2 | 20 | 0 / 5 / 5 |
| 外围 M10–13 | P3 | 43 | 25 / 5 / 15 |
| 缓冲 M14–16，六凶及仙帝安澜 | P4 | 65 | 25 / 15 / 15 |
| M16–17，十凶及祭道安澜 | P5 | 85 | 25 / 20 / 15 |
| M18–19，核心 L1 | P6 | 97 | 55 / 20 / 20 |
| M20 的 `ch6_03` 领取奖励 | P6 | 104 | 随后完成十棺剖解 |
| M21 的 `ch6_04` 领奖并完成 L2 互证 | P7 | 114 | 85 / 20 / 65 |
| `q_v12_ch6_05_severed_vein_survey` 领奖 | P7 | 116 | M22 与 `slot_combat` 均可用 |
| M22 第七篇首任务领奖 | P8 | 130 | 85 / 20 / 65 |
| M23 高阳首胜、源灰解码及原初研究 | P9 | 136 | 85 / 90 / 95 |
| 十祖压制，`ch7_02` 领奖 | P9 | 148 | 正式传送至 M24 |
| M24 战前探察及最后三项研究 | P10 | 150 | 100 / 100 / 100 |
| 祭道深耕、手动触发、破四节点、击败高原意识 | P10 | 150 | `ch7_03` 领奖并达成 `shatter_origin` |

P8 实际连续执行 `act_res_rev_ancestor_ash_decode` 三次，复活研究 80 → 95，库存减少 12 万帝黑金与 15 L1 碎片。道痕来源去重后 72 条。沿用 TC-05 终战接口并断言 C01–C11 就绪。全程总计 24 张主线地图、25 项主线任务，未出现主线阻断。

### B-04　旧档归一化与重复结算

第二名角色独立走至 P6，随后正式完成 H01–H04、谜题、镇魂帝及归流任务。新档的道痕保持 97，七个历史来源均被 `recordV12DaoTraceSource` 拒绝。该角色不做新增 M20 剖解，走到十祖压制完毕、`ch7_02` 尚未领奖，实际道痕 142。

用该角色的序列化数据构造历史道痕账本，仅将六项已领主线来源（7 点）替换为七项旧 H 来源（10 点），起值 145。H 证据全部由正式流程产生。该样本是旧道痕布局的测试夹具，未使用外部真实玩家存档。

| 核验 | 实测 |
|---|---|
| 第一次 `parseSaveJson` + `syncVolume12Progress` | 7 条历史来源全部保留，补录 7 点，145 + 7 = 152，封顶 150 |
| 溢出 | 仅 `dao_quest_ch6_05` 一条，2 点，`settledVia=online`，余痕精魄 3 → 5 |
| 第二、三次归一化和同步 | 来源集合、总点数、完整账本及余痕库存与第一次一致 |
| 再次保存、读取、保存 | 两份序列化账本深度相等，时间戳与来源均未变化 |
| 重试历史记录、节点、谜题与两项 H04 领奖 | 未新增道痕、余痕、铜币、破妄印、净世莲心露或复活研究进度 |

## C　执行环境与结果

Windows x64，Git 2.51.1.windows.1，Node 24.24.0，npm 11.6.2，TypeScript 7.0.2，tsx 4.23.16，Vite 8.4.2。仓库无依赖锁。npm 默认解析遇到 Vite 与 esbuild 的 peer 冲突，早期安装还出现原生程序写入 EPERM，首次 lint 因缺少 tsc.exe 无法启动。早期调试用过 esbuild-wasm，最终六项全部以原生工具重跑。

在隔离目录使用相同的 `package.json` 和 pnpm 11.25.0 执行 `pnpm install --ignore-scripts --config.node-linker=hoisted`（独立 store），将完整依赖目录用于验收副本。最终项目 esbuild 0.25.12、tsx 内部 esbuild 0.28.2。未提交 lock、依赖、构建产物或辅助加载器。

| 执行命令 | 最终结果 | 退出码 |
|---|---|---:|
| `npm run lint` | TypeScript 无错误 | 0 |
| `npm run build` | 1802 模块，2.05 秒 | 0 |
| `node --import tsx --test src/game/stage_xii_content_01_route_verify.test.ts` | 2/2 | 0 |
| `node --import tsx --test src/game/stage_xii_content_01_impl.test.ts` | 9/9 | 0 |
| `node --import tsx --test --test-concurrency=3 "src/game/stage_xii_*.test.ts"` | 334/334，40 suites | 0 |
| `npm run test:save-safety` | 17/17，2 suites | 0 |

全部测试运行均为零失败、零取消、零跳过、零待办。XII 全量包含两个单独列出的专项。Vite 提示 `__dirname` 在未来原生配置加载器中的兼容性和大包体，Node 提示 `stripTypeScriptTypes` 属实验 API。传送测试依赖 App 回调名称与结构。以上不影响本次结果。

仅记录一处与本次可达性相关的旧文案。`src/game/data/volume12WorldData.ts` 的 `node_v12_h04_netherworld_core_conduit` 完成提示仍称归流是解锁 P7 的关键凭证，与零 H 实测不符。未改文案或规则。未发起合并、PR、历史改写、FIX 批次或 CONTENT-02。
