# D199-A 分层账本与长期证据保存契约

1. 近期全量明细窗口（economicPaymentLedger）：保留最近 1500 条已提交正式支付流水；失败或重复交易绝不写入。
2. 永久成长证明索引（economicPaymentProofIndex）：按 <productionConfigId>:<fromLevel>-><targetLevel> 永久记录首次提交证据，压缩后永不丢失。
3. 历史压缩汇总（economicArchivedLedgerSummary）：移出窗口流水归并至 9 资源累计归档汇总。
4. 持久幂等去重集（economicCommittedTxIds）：超过 1500 笔压缩后最早交易仍严格幂等防重。
5. 可信退款回执（economicTrustedRefundReceipts）：压缩前后均可审计且不重复退款。
6. 损坏账本 Fail-Closed：validateV13PaymentLedgerIntegrity 检测到负值/非整数/NaN 时拒绝并回滚。
