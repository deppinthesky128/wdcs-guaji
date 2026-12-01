# Stage 18.3-B-3-5｜存档兼容与系统隔离审计报告（Save Compatibility & Isolation）

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 审计基线：`224c9d955b0da32b113a831cb04a385bf473fba8`
- 测试用例：`B35-PHASE7`（[stage18_3b3_5_final_acceptance.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_final_acceptance.test.ts)）

---

## 1. 十二项存档兼容与系统隔离实测清单

| 编号 | 检验场景 | 实测验证结果 | 状态 |
|---:|---|---|---|
| 1 | 原版旧存档（Mod OFF、无 `petXpFormatVersion`、`xp = 12345`） | `isModEnabled = false`、`Lv.40`、`xp = 12345n`，零 Mod 污染 | PASS |
| 2 | B-3-1 `Number → BigInt`（`xp = 9,007,199,254,740,991` at `Lv.40` / `playerCap = 60`） | 迁移并追赶至 `Lv.60`，总累计精确等于 `cum(40) + 9007199254740991n`（`rem = 9007199253940015n`） | PASS |
| 3 | B-3-2 动态等级上限与溢出追赶档（`Lv.99` 存 `cum(500)` 载入 `playerLv = 5,000`） | 自动追赶至 `99 < petLevel <= 5000`，经验无丢失 | PASS |
| 4 | B-3-3 Model B 多阶存档（`pet_flame_qilin Lv.2.5M T3`） | 序列化再读取后 `computePetBonuses` 与原始值 100% 相等 | PASS |
| 5 | B-3-4 R29 特殊宠物经验战后存档（击杀铜棺之主后保存再读） | 读档总累计严格保持 `125000000000000000000n` | PASS |
| 6 | `WDCS1.` 加密存档往返 | `encryptSavePayload` → `importEncryptedSave` 精确还原等级与 `BigInt` 经验 | PASS |
| 7 | JSON 明文导出/导入 | `serializeGameStateToJson` → `parseSaveJson` 十进制串完整保留 | PASS |
| 8 | 连续 3 次重复读取/归一化幂等性 | 3 轮序列化+解析后 `level` 与 `BigInt` 剩余经验完全不变、属性不重复叠加 | PASS |
| 9 | 异常不存在宠物 ID（`pet_fake_dragon`） | 归一化自动清除非法项，其余合法宠物经验完好保留 | PASS |
| 10 | 异常 `activePetId` | 自动重置为 `null`，避免运行时引用异常 | PASS |
| 11 | 宠物经验超 `MAX_PET_XP_BIGINT` 持久化 | `trySaveGameToStorage` 返回 `{ ok: false }`，且原 `localStorage` 中有效 `WDCS1.` 密文未遭覆写或损坏 | PASS |
| 12 | `perfect_zhetian` Mod 开关切换与冻结隔离 | Mod 关闭后 `isModEnabled = false` 干净回落原版，不泄漏 Mod 宠物或特殊经验 | PASS |

---

## 2. 结论

**12 / 12** 兼容、幂等、加密与边界隔离验证全部通过，旧档不丢经验、异常不损原档、原版与 V11 原著隔离完好。
