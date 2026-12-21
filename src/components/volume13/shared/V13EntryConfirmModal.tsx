import React, { useState } from 'react';
import type { V13EntryEligibilityReport } from '../../../game/volume13';

interface Props {
  readonly entryEligible: boolean;
  readonly eligibilityReport?: V13EntryEligibilityReport | null;
  readonly onConfirmEntry: () => void;
}

export const V13EntryConfirmModal: React.FC<Props> = ({
  entryEligible,
  eligibilityReport,
  onConfirmEntry,
}) => {
  const [checkedBackup, setCheckedBackup] = useState(false);

  return (
    <div className="v13-card" data-testid="v13-entry-confirm-panel">
      <h3>踏入第十三卷 · 【超脱诸世】手动确认</h3>
      <p style={{ fontSize: '0.88rem', lineHeight: 1.6 }}>
        系统严格禁止自动进入第十三卷。确认后将由宿主正式入卷事务独立校验第十二卷权威通关条件，
        自动生成并验证 WDCS1 入卷前完整存档备份，仅在事务与持久化成功后以 <code>T00 / Q0</code> 正式入卷。
      </p>
      {eligibilityReport && !eligibilityReport.eligible && (
        <div
          data-testid="v13-entry-missing-requirements"
          style={{
            fontSize: '0.82rem',
            lineHeight: 1.55,
            padding: '8px 10px',
            borderRadius: 8,
            background: 'rgba(180, 60, 60, 0.16)',
            border: '1px solid rgba(220, 100, 100, 0.35)',
            margin: '8px 0',
          }}
        >
          <strong>尚未满足正式入卷条件：</strong>
          <ul style={{ margin: '4px 0 0 18px', padding: 0 }}>
            {eligibilityReport.missingRequirements.map((req) => (
              <li key={req}>{req}</li>
            ))}
          </ul>
        </div>
      )}
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '10px 0', fontSize: '0.86rem' }}>
        <input
          type="checkbox"
          data-testid="v13-entry-backup-checkbox"
          checked={checkedBackup}
          onChange={(e) => setCheckedBackup(e.target.checked)}
        />
        我已了解入卷规则，并同意由宿主自动生成并验证第十二卷 WDCS1 存档备份
      </label>
      <button
        type="button"
        className="v13-btn"
        data-testid="v13-entry-confirm-btn"
        disabled={!entryEligible || !checkedBackup}
        onClick={onConfirmEntry}
      >
        {entryEligible ? '确认踏入【超脱诸世】（T00 / Q0）' : '需先满足第十二卷全部正式通关条件'}
      </button>
    </div>
  );
};
