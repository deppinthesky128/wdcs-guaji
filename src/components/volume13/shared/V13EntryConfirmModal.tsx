import React, { useState } from 'react';

interface Props {
  readonly v12Completed: boolean;
  readonly onConfirmEntry: () => void;
}

export const V13EntryConfirmModal: React.FC<Props> = ({ v12Completed, onConfirmEntry }) => {
  const [checkedBackup, setCheckedBackup] = useState(false);

  return (
    <div className="v13-card" data-testid="v13-entry-confirm-panel">
      <h3>踏入第十三卷 · 【超脱诸世】手动确认</h3>
      <p style={{ fontSize: '0.88rem', lineHeight: 1.6 }}>
        系统严格禁止自动进入第十三卷。开启后将创建独立 <code>volume13</code> 命名空间，
        保留原有 24 小时常规离线上限，并激活独立的 72 小时重构世界离线轨与永久防重领账本。
      </p>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '10px 0', fontSize: '0.86rem' }}>
        <input
          type="checkbox"
          checked={checkedBackup}
          onChange={(e) => setCheckedBackup(e.target.checked)}
        />
        我已了解入卷规则，并同意在入卷前自动验证并保留第十二卷存档备份
      </label>
      <button
        type="button"
        className="v13-btn"
        disabled={!v12Completed || !checkedBackup}
        onClick={onConfirmEntry}
      >
        {v12Completed ? '确认踏入【超脱诸世】' : '需先完成第十二卷终章'}
      </button>
    </div>
  );
};
