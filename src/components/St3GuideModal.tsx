import { useEffect, useState } from 'react';
import { Monitor, ShieldAlert, Smartphone, Tablet, X } from 'lucide-react';
import type { Locale } from '../i18n/translations';

interface St3GuideModalProps {
  open: boolean;
  onClose: () => void;
  locale: Locale;
}

type PlatformTab = 'android-root' | 'emulator' | 'ios' | 'android-nonroot';

interface GuideSection {
  id: PlatformTab;
  label: string;
  badge: string;
  steps: string[];
  note?: string;
}

const GUIDE_CONTENT: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    safetyNotice: string;
    closeBtn: string;
    tabs: GuideSection[];
  }
> = {
  zh: {
    title: '如何获取本地 st3 存档文件？',
    subtitle: 'st3 是 Arcaea 保存在设备本地的 SQLite 成绩数据库（无后缀名）。',
    safetyNotice:
      '安全提示：请始终「复制」而非剪切或修改 st3，不要高频反复云同步。本工具 100% 在浏览器本地只读解析，不上传任何数据。',
    closeBtn: '知道了',
    tabs: [
      {
        id: 'android-root',
        label: 'Android（已 Root）',
        badge: '最直接',
        steps: [
          '打开带 Root 权限的文件管理器（如 MT 管理器、Root Explorer）。',
          '依次进入根目录：/data/data/moe.low.arc/files/',
          '找到无后缀的 st3 文件，复制到 /sdcard/Download/ 后传到电脑或直接在手机浏览器导入。',
        ],
      },
      {
        id: 'emulator',
        label: '电脑模拟器（推荐）',
        badge: '无需手机 Root',
        steps: [
          '在电脑安装安卓模拟器（如雷电、MuMu 等），在模拟器设置中开启 Root 权限并重启。',
          '安装并登录 Arcaea，进入「网络 → 云端同步 → 下载」，同步完成后关闭游戏。',
          '在模拟器内用 MT 管理器将 /data/data/moe.low.arc/files/st3 复制到共享文件夹，或通过 adb pull 导出到电脑。',
        ],
        note: '适合未 Root 安卓或不想折腾 iOS 备份的玩家，同步完记得直接退出游戏即可。',
      },
      {
        id: 'ios',
        label: 'iOS / iPadOS',
        badge: '无需越狱',
        steps: [
          '数据线连接 iPhone / iPad 到电脑，打开 iMazing（或 iTunes 非加密本地备份）。',
          '在应用列表中找到 Arcaea → 备份/浏览应用数据 → 进入 Documents/ 目录。',
          '找到 st3 文件并导出到电脑，拖入本页面即可解析。',
        ],
      },
      {
        id: 'android-nonroot',
        label: 'Android（未 Root）',
        badge: '视品牌而定',
        steps: [
          '小米 / 红米（MIUI / HyperOS）：可在「系统设置 → 备份与恢复」中仅备份 Arcaea 到本地，再解包 .bak 文件提取 files/st3。',
          '其他品牌安卓（华为 / OPPO / vivo / 三星等）：由于系统严格限制 /data/data 访问，普通 ADB 模式下的 Shizuku 也无法读取内置私有目录。',
          '若无法解包系统备份，建议直接使用左侧的「电脑模拟器」方案。',
        ],
      },
    ],
  },
  en: {
    title: 'How to Export Your Local st3 Save File',
    subtitle: 'st3 is Arcaea’s local SQLite score database stored on your device (no file extension).',
    safetyNotice:
      'Safety: Always COPY (never move or modify) st3, and avoid frequent cloud syncs. ArcSF parses st3 read-only in your browser and never uploads your file.',
    closeBtn: 'Got it',
    tabs: [
      {
        id: 'android-root',
        label: 'Android (Rooted)',
        badge: 'Fastest',
        steps: [
          'Open a root-enabled file manager (e.g. MT Manager, Root Explorer).',
          'Navigate to: /data/data/moe.low.arc/files/',
          'Copy the `st3` file to /sdcard/Download/ and load it into ArcSF.',
        ],
      },
      {
        id: 'emulator',
        label: 'PC Emulator',
        badge: 'No Phone Root',
        steps: [
          'Install an Android emulator (e.g. LDPlayer, MuMu) and enable Root in emulator settings, then restart.',
          'Install Arcaea, log in, and go to Network → Cloud Sync → Download. Close the game once synced.',
          'Copy /data/data/moe.low.arc/files/st3 to the shared folder (or pull via `adb`).',
        ],
        note: 'Great fallback for non-rooted Android devices or if you prefer not to extract iOS backups.',
      },
      {
        id: 'ios',
        label: 'iOS / iPadOS',
        badge: 'No Jailbreak',
        steps: [
          'Connect your iPhone / iPad to a computer and open iMazing (or make an unencrypted iTunes backup).',
          'Locate Arcaea in the app list → browse app backup data → open the Documents/ folder.',
          'Export the `st3` file to your computer and drop it into ArcSF.',
        ],
      },
      {
        id: 'android-nonroot',
        label: 'Android (Non-Root)',
        badge: 'Device Dependent',
        steps: [
          'Xiaomi / Redmi (MIUI / HyperOS): Use System Local Backup for Arcaea only, then unpack the .bak archive to extract files/st3.',
          'Other brands: Android restricts /data/data access, and ADB-mode Shizuku cannot read internal private app storage.',
          'If local backup extraction is unavailable on your device, use the PC Emulator method instead.',
        ],
      },
    ],
  },
};

export function St3GuideModal({ open, onClose, locale }: St3GuideModalProps) {
  const [activeTab, setActiveTab] = useState<PlatformTab>('android-root');
  const content = GUIDE_CONTENT[locale];
  const current = content.tabs.find((t) => t.id === activeTab) ?? content.tabs[0];

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function renderIcon(id: PlatformTab) {
    switch (id) {
      case 'android-root':
      case 'android-nonroot':
        return <Smartphone className="h-3.5 w-3.5" />;
      case 'ios':
        return <Tablet className="h-3.5 w-3.5" />;
      case 'emulator':
        return <Monitor className="h-3.5 w-3.5" />;
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
      style={{ background: 'var(--backdrop-overlay)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="st3-guide-title"
    >
      <div
        className="glass-modal w-full max-w-2xl overflow-hidden rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-start justify-between gap-4 px-6 py-4"
          style={{ borderBottom: '1px solid var(--divider)' }}
        >
          <div>
            <h2
              id="st3-guide-title"
              className="text-base font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {content.title}
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              {content.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pill-btn rounded-full p-1.5"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-6 py-4">
          {/* Safety notice */}
          <div
            className="flex items-start gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs"
            style={{
              background: 'var(--ok-bg)',
              border: '1px solid var(--ok-border)',
              color: 'var(--ok-text)',
            }}
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{content.safetyNotice}</span>
          </div>

          {/* Platform tabs */}
          <div className="flex flex-wrap gap-1.5">
            {content.tabs.map((tab) => {
              const active = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                    active ? 'pill-btn-active' : 'pill-btn'
                  }`}
                >
                  {renderIcon(tab.id)}
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Steps */}
          <div
            className="rounded-2xl p-4"
            style={{
              background: 'var(--surface-input)',
              border: '1px solid var(--border)',
            }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {current.label}
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                style={{
                  background: 'var(--cerulean-soft)',
                  border: '1px solid var(--cerulean-border)',
                  color: 'var(--cerulean)',
                }}
              >
                {current.badge}
              </span>
            </div>
            <ol className="space-y-2.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {current.steps.map((step, i) => (
                <li key={i} className="flex gap-2.5">
                  <span
                    className="font-geosans mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{
                      background: 'var(--sakura-soft)',
                      color: 'var(--sakura)',
                    }}
                  >
                    {i + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
            {current.note && (
              <p
                className="mt-3 pt-2.5 text-xs"
                style={{
                  borderTop: '1px solid var(--divider)',
                  color: 'var(--text-muted)',
                }}
              >
                {current.note}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          className="flex justify-end px-6 py-3"
          style={{ borderTop: '1px solid var(--divider)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="pill-btn-primary rounded-full px-5 py-1.5 text-xs font-semibold"
          >
            {content.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
