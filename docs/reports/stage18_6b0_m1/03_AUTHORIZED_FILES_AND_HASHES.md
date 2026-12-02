# Stage 18.6-B0-M1｜授权文件清单、路径核对与 SHA-256 校验

## 1. 路径结构说明

M1 任务书第四节示例路径将测试文件写作 `src/game/systems/stage18_6b0_save_safety.test.ts`，同时明确规定：
> “以上路径必须以当前仓库实际文件结构为准。如果路径与历史报告不同，先停止并报告，不得擅自替换为其他文件。”

经核查：
- 仓库中不存在 `src/game/systems/*.test.ts`（所有 Stage 测试均位于 `src/game/*.test.ts`）。
- **全部历史报告**（`stage18_6b0`、`stage18_6b0_r1`、`stage18_6b0_r2`、`stage18_6b0_r3`）与当前仓库实际结构完全一致，均使用 **`src/game/stage18_6b0_save_safety.test.ts`**。
- 该文件当前 SHA-256 为 `90440ba7e07b6764592ec73928553b7b684fbc6d5bc7fadf921c85ccef265eed`，与任务书第四节基准表逐字节一致。

因此未替换为其他文件，严格按仓库实际结构及历史报告一致路径 `src/game/stage18_6b0_save_safety.test.ts` 纳入提交。

---

## 2. 六个授权文件逐字节 SHA-256 与 Git Blob 对照

| # | 文件路径 | 字节数 | R2/R3 基准 SHA-256 | 合入后 `HEAD` 实测 SHA-256 | Git Blob SHA-1 | 状态 |
|---|---|---:|---|---|---|---|
| 1 | `src/game/systems/saveSystem.ts` | `55989` | `25cc1907910af7ad0afdf6bfa6d9143269da92a783cc65ab4ada6c36b9613ee5` | `25cc1907910af7ad0afdf6bfa6d9143269da92a783cc65ab4ada6c36b9613ee5` | `b47da619598727c9fae5906fab912f49d8bca048` | 一致 |
| 2 | `src/game/systems/cdkAndDiagnosticsSystem.ts` | `14651` | `9e4528e73efb6df601929aceed596d59cb52b93c6da08a21158bf5a1fdd5a960` | `9e4528e73efb6df601929aceed596d59cb52b93c6da08a21158bf5a1fdd5a960` | `5a401fc1f92acdd8c1fea467d7477e9db2e264c4` | 一致 |
| 3 | `src/App.tsx` | `152601` | `9d80f4c348fd033203bf83745692d65c24b2973904730df5952fbc443b3068b4` | `9d80f4c348fd033203bf83745692d65c24b2973904730df5952fbc443b3068b4` | `313f23f8caa9a5a8fd89802a565f62ea255029c9` | 一致 |
| 4 | `src/components/TitleScreen.tsx` | `22559` | `02f494ad2a834dc2516ac16745642725d44269ceb39c8213f0a3b1a65b5db7dd` | `02f494ad2a834dc2516ac16745642725d44269ceb39c8213f0a3b1a65b5db7dd` | `0c9eec4d7fe95c49d28f0a3fc736e54a1e455fdc` | 一致 |
| 5 | `src/components/ProgressionViews.tsx` | `41878` | `b90fc44d50a7a758829c11bcafeb24a3e0523ebc3096270f80c79337c55f5699` | `b90fc44d50a7a758829c11bcafeb24a3e0523ebc3096270f80c79337c55f5699` | `54e18ec1ea17102b4962338669cec785000a03b3` | 一致 |
| 6 | `src/game/stage18_6b0_save_safety.test.ts` | `38960` | `90440ba7e07b6764592ec73928553b7b684fbc6d5bc7fadf921c85ccef265eed` | `90440ba7e07b6764592ec73928553b7b684fbc6d5bc7fadf921c85ccef265eed` | `eeb1f75ce87a5a7c7d81960ee4981a4ddf67c9d5` | 一致 |
