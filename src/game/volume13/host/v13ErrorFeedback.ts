/**
 * Stage XIII-IMPL-5 (WP-20): Unified Operation Error Feedback & Recovery Hints
 * Maps every V13 kernel error code into user-facing Chinese banners/dialogs with zero silent failures.
 */

export type V13FeedbackSeverity = 'info' | 'warning' | 'error' | 'critical';

export interface V13UserFeedback {
  readonly code: string;
  readonly severity: V13FeedbackSeverity;
  readonly title: string;
  readonly message: string;
  readonly recoveryHint: string;
  readonly blockingModal: boolean;
}

interface V13FeedbackTemplate {
  readonly severity: V13FeedbackSeverity;
  readonly title: string;
  readonly message: string;
  readonly recoveryHint: string;
  readonly blockingModal?: boolean;
}

const FEEDBACK_CATALOG: Readonly<Record<string, V13FeedbackTemplate>> = Object.freeze({
  OK: {
    severity: 'info',
    title: '操作成功',
    message: '第十三卷状态已通过原子事务提交。',
    recoveryHint: '可继续当前探索或构筑操作。',
  },
  ERR_V13_NOT_UNLOCKED: {
    severity: 'warning',
    title: '尚未踏入超脱诸世',
    message: '需先完成第十二卷主线终章，并在【超脱诸世】入口手动确认开启。',
    recoveryHint: '请先确认第十二卷终章进度，再手动点击入卷确认弹窗。',
  },
  ERR_ENTRY_REQUIRES_EXPLICIT_CONFIRMATION: {
    severity: 'warning',
    title: '需手动确认入卷',
    message: '系统禁止自动进入第十三卷，必须由玩家显式确认并完成入卷前备份。',
    recoveryHint: '请阅读入卷提示并点击“确认踏入超脱诸世”。',
    blockingModal: true,
  },
  ERR_PERMISSION_DENIED: {
    severity: 'warning',
    title: '超脱权限不足',
    message: '当前权限阶位尚未解锁该页面或功能。',
    recoveryHint: '请前往【超脱总览】查看下一阶权限与对应证明条件。',
  },
  ERR_CONTENT_PENDING: {
    severity: 'info',
    title: '章节内容待实装（PENDING_CONTENT）',
    message: '该区域/副本归属后续 CONTENT-01～08 阶段，当前仅开放结构占位，不会产出任何奖励。',
    recoveryHint: '当前可体验已开放的系统构筑、真我试炼与独立世界框架。',
  },
  ERR_INSUFFICIENT_CURRENCY: {
    severity: 'warning',
    title: '超脱资源不足',
    message: '执行此操作所需的大道本源或其他第十三卷资源不足。',
    recoveryHint: '可通过已开放探索、日常结算或重构世界产出获取对应资源。',
  },
  ERR_DUPLICATE_TX_ID: {
    severity: 'info',
    title: '重复事务已拦截',
    message: '该笔操作已提交或正在防重放保护中，不会重复扣费或重复发奖。',
    recoveryHint: '请刷新当前面板状态后继续。',
  },
  ERR_CLOCK_ROLLBACK_DETECTED: {
    severity: 'error',
    title: '检测到系统时钟回拨',
    message: '当前时间早于上次结算时间，为防刷离线收益本次结算已安全中止（0 产出）。',
    recoveryHint: '请校准设备系统时间后重新触发结算。',
  },
  ERR_COMMIT_UNKNOWN: {
    severity: 'critical',
    title: '事务持久化状态未知（COMMIT_UNKNOWN）',
    message: '写入存储层时发生中断，系统已挂起防重提交守卫，禁止盲目重试以免重复发奖。',
    recoveryHint: '请先执行存档状态核对或恢复入卷前备份，再继续操作。',
    blockingModal: true,
  },
  ERR_FB01_PERSISTENCE_COMMIT_UNKNOWN: {
    severity: 'critical',
    title: '终极证道持久化待确认',
    message: '三世铜棺之主首通结算落盘状态未知，已锁定防重守卫。',
    recoveryHint: '请核对当前存档是否已包含 Q12 与 D14 凭证后再处理。',
    blockingModal: true,
  },
  ERR_FB01_FIXTURE_OR_OFFLINE_BLOCKED: {
    severity: 'error',
    title: '离线或模拟战斗禁止结算首通',
    message: '三世铜棺之主（FB01）首通与 Q12 权限仅允许在线真实战斗结算。',
    recoveryHint: '请在在线状态下完整挑战 FB01 五阶段。',
  },
  ERR_FB01_PHASE5_MECHANISM_UNMET: {
    severity: 'warning',
    title: '第五阶段机制未满足',
    message: 'FB01 第五阶段必须完成破招与能量兜底机制后方可证道。',
    recoveryHint: '请调整权能释放策略或手动应对第五阶段机制。',
  },
  ERR_ENDING_REQUIRES_CONFIRMATION: {
    severity: 'warning',
    title: '结局必须由玩家手动抉择',
    message: '系统严禁自动选择或自动切换结局，请亲自确认你的最终抉择。',
    recoveryHint: '请在【诸世中枢】打开结局确认弹窗并手动确认。',
    blockingModal: true,
  },
  ERR_AUTO_FORBIDDEN_ACTION: {
    severity: 'warning',
    title: '自动化权限已拦截高危操作',
    message: '自动托管严禁执行自动入卷、自动突破、自动选结局或自动消耗不可逆证明。',
    recoveryHint: '请由玩家手动进入对应界面确认执行。',
  },
  ERR_SAVE_BUDGET_CEILING_EXCEEDED: {
    severity: 'error',
    title: '第十三卷存档体积超限',
    message: '序列化后的第十三卷存档超过了 256KB 硬上限，写入已中止以防损坏宿主存档。',
    recoveryHint: '请执行安全日志压缩（永不删除永久领取记录）后重试。',
    blockingModal: true,
  },
  ERR_QUARANTINE_READ_ONLY: {
    severity: 'critical',
    title: '第十三卷存档已进入安全隔离模式',
    message: '检测到关键字段损坏或篡改，为保护原有数据已切换为只读隔离态。',
    recoveryHint: '请从入卷前备份或合法 WDCS1 备份导入恢复。',
    blockingModal: true,
  },
  ERR_V13_DIRECT_ENTRY_MUTATION_FORBIDDEN: {
    severity: 'critical',
    title: '禁止绕过正式入卷事务',
    message: '宿主桥接层严禁直接修改 unlocked 或 authorityTier，必须经由正式入卷领域服务与可信 GameState 核验。',
    recoveryHint: '请通过【超脱诸世】正式入卷确认流程完成入卷前备份与原子提交。',
    blockingModal: true,
  },
  ERR_V13_ENTRY_PREREQS_NOT_MET: {
    severity: 'warning',
    title: '第十二卷入卷条件尚未满足',
    message: '需满足祭道稳固、P10、重创本源真结局、十大始祖永灭、祭坛本源破坏及三世铜棺之主挑战前置。',
    recoveryHint: '请先在第十二卷完成全部入卷前置条件（暂封黑暗结局不可入卷）。',
  },
  ERR_V13_PRE_ENTRY_BACKUP_FAILED: {
    severity: 'error',
    title: '入卷前存档备份校验失败',
    message: '真实 WDCS1 入卷前备份未通过写入或回读校验，为保护原有存档已中止入卷。',
    recoveryHint: '请检查浏览器存储空间或导出手动备份后重试。',
    blockingModal: true,
  },
  ERR_V13_ENTRY_TX_FAILED: {
    severity: 'error',
    title: '正式入卷原子事务未提交',
    message: '入卷事务校验或落盘失败，当前存档保持原状，未产生部分入卷状态。',
    recoveryHint: '请核对存储状态后重试正式入卷。',
    blockingModal: true,
  },
  ERR_V13_ALREADY_ENTERED: {
    severity: 'info',
    title: '已正式踏入第十三卷',
    message: '当前存档已拥有正式入卷凭证，重复入卷已安全拦截。',
    recoveryHint: '请直接前往【超脱总览】或【诸世图鉴】继续探索。',
  },
  ERR_FORBIDDEN_MAP_ID: {
    severity: 'error',
    title: '非法地图编号已拦截',
    message: 'XIII-33～XIII-40 已被 D27 契约明确废止，第十三卷仅含 32 张正式地图与 8 张独立隐藏地图。',
    recoveryHint: '请选择正式地图（XIII-01～XIII-32）或独立隐藏地图（XIII-H01～XIII-H08）。',
  },
  ERR_V13_STALE_REVISION: {
    severity: 'warning',
    title: '检测到陈旧修订版本',
    message: '当前内存状态修订号落后于持久化存档，为防覆盖已拒绝本次写入。',
    recoveryHint: '请刷新页面重新加载最新存档后再执行操作。',
    blockingModal: true,
  },
});

export function buildV13UserFeedback(code: string, detail?: string): V13UserFeedback {
  const tpl = FEEDBACK_CATALOG[code];
  if (tpl) {
    return {
      code,
      severity: tpl.severity,
      title: tpl.title,
      message: detail ? `${tpl.message}（详情：${detail}）` : tpl.message,
      recoveryHint: tpl.recoveryHint,
      blockingModal: Boolean(tpl.blockingModal),
    };
  }
  return {
    code: code || 'ERR_V13_UNKNOWN',
    severity: 'error',
    title: '第十三卷操作未完成',
    message: detail || `操作被规则校验拦截（错误码：${code || 'UNKNOWN'}）。`,
    recoveryHint: '当前存档未受破坏，请检查前置条件或资源后重试。',
    blockingModal: false,
  };
}

export function getV13ErrorFeedbackCatalogKeys(): readonly string[] {
  return Object.keys(FEEDBACK_CATALOG);
}
