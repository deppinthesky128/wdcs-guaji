import React from 'react';
import { V13UserFeedback } from '../../../game/volume13';

interface Props {
  readonly feedback: V13UserFeedback | null;
  readonly hasPendingCommitUnknown?: boolean;
  readonly onResolveCommitUnknown?: (res: 'CONFIRMED_ON_STORAGE' | 'CONFIRMED_ROLLED_BACK') => void;
}

export const V13FeedbackBanner: React.FC<Props> = ({
  feedback,
  hasPendingCommitUnknown,
  onResolveCommitUnknown,
}) => {
  if (!feedback && !hasPendingCommitUnknown) return null;
  const sev = hasPendingCommitUnknown ? 'critical' : feedback?.severity ?? 'info';

  return (
    <div className={`v13-banner v13-banner-${sev}`} role="status" data-testid="v13-feedback-banner">
      <strong>{hasPendingCommitUnknown ? '事务持久化待确认（COMMIT_UNKNOWN）' : feedback?.title}</strong>
      <div style={{ marginTop: 4 }}>{feedback?.message}</div>
      {feedback?.recoveryHint && (
        <div style={{ marginTop: 4, opacity: 0.85 }}>建议：{feedback.recoveryHint}</div>
      )}
      {hasPendingCommitUnknown && onResolveCommitUnknown && (
        <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="v13-btn"
            onClick={() => onResolveCommitUnknown('CONFIRMED_ON_STORAGE')}
          >
            确认存档已落盘并解除守卫
          </button>
          <button
            type="button"
            className="v13-btn"
            onClick={() => onResolveCommitUnknown('CONFIRMED_ROLLED_BACK')}
          >
            确认未落盘并安全回退
          </button>
        </div>
      )}
    </div>
  );
};
