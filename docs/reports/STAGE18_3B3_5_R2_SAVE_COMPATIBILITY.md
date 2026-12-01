# Stage 18.3-B-3-5-R2｜新旧存档兼容与序列化往返验证报告

- 测试载体：[`stage18_3b3_5_r2_realm_breakthrough.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts)（`B35-R2-03`）

---

## 1. 历史存档数值保留与边界兼容性实测

| 存档样本类别 | 测试输入 (`xianzun / xianwang / quasidi`) | 期望行为 | 实测结果 |
|---|---|---|---|
| **低于 `999` 的旧档** | `10 / 100 / 500` | 原值保留，不重置、不自动补满，`canBreakthrough=false` | **PASS**（`10/100/500` 逐位一致） |
| **临近旧/新门槛 `998`** | `998 / 998 / 998` | 原值保留，`canBreakthrough=false` | **PASS**（`998/998/998`） |
| **恰好新门槛 `999`** | `999 / 999 / 999` | 原值保留，`canBreakthrough=true` | **PASS**（`999/999/999`） |
| **略超新门槛 `1000`** | `1000 / 1000 / 1000` | 保留 `1000`，不得回退或截断至 `999` | **PASS**（`1000/1000/1000`） |
| **原门槛前夕 `99998`** | `99998 / 99998 / 99998` | 原值保留，不得回退至 `999` | **PASS**（`99998/99998/99998`） |
| **原门槛恰好 `99999`** | `99999 / 99999 / 99999` | 原值保留，不得回退至 `999` | **PASS**（`99999/99999/99999`） |
| **超越原门槛 `100000`** | `100000 / 100000 / 100000` | 原值保留，不得回退至 `999` | **PASS**（`100000/100000/100000`） |
| **已突破 R29 旧档** | `realmIndex=29`, `99999` | 保持 `realmIndex=29`，不重触发突破、不发双倍奖励 | **PASS**（`attemptRealmBreakthrough` 返回 `false`） |

---

## 2. 序列化与存储通道往返覆盖

1. **JSON 序列化/反序列化（`serializeGameStateToJson` / `parseSaveJson`）**：全样本三类击杀数与 `realmIndex` 100% 一致。
2. **`WDCS1.` 密文存档导出导入（`exportEncryptedSave` / `importEncryptedSave`）**：全样本与已突破 R29 存档均通过 HMAC/密文校验且计数零失真。
3. **`localStorage` 读写（`saveGameToStorage` / `loadGameFromStorage`）**：读写 `bossCategoryKills` 完全保留（另经 Chrome Headless 浏览器真实 `localStorage` 端到端验证通过）。
4. **原始加解密负载（`encryptSavePayload` / `decryptSavePayload`）**：往返一致。
5. **缺失 `bossCategoryKills` 的极早期历史存档迁移**：自动安全归一化为 `{ xianzun: 0, xianwang: 0, quasidi: 0, xiandi: 0, jidao: 0, beyond_jidao: 0 }`，零崩溃。
