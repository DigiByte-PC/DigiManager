import React, { useState, useEffect, useRef } from 'react';
import { 
  Package, 
  ShieldCheck, 
  Monitor, 
  Terminal, 
  Check, 
  ExternalLink, 
  Wrench,
  Loader2, 
  Sparkles, 
  AlertCircle
} from 'lucide-react';
import { useAppContext, generateLaunchOptionCommand } from '../context/AppContext';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { LoadingSpinner } from './LoadingSpinner';

type StepStatus = 'idle' | 'running' | 'success' | 'error';

interface CircularActionIconProps {
  status: StepStatus;
  progressPct?: number;
  colorClass: string;
  icon: React.ReactNode;
}

const CircularActionIcon: React.FC<CircularActionIconProps> = ({
  status,
  progressPct,
  colorClass,
  icon,
}) => {
  if (status === 'success') {
    return (
      <div className="relative w-12 h-12 flex items-center justify-center mb-2">
        <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/25 animate-in zoom-in-75 duration-300">
          <Check className="w-5 h-5 text-zinc-950 stroke-[3]" />
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="relative w-12 h-12 flex items-center justify-center mb-2">
        <div className="w-10 h-10 rounded-full bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shadow-lg shadow-rose-500/20 animate-in zoom-in-75 duration-300">
          <AlertCircle className="w-5 h-5 text-rose-400 stroke-[2.5]" />
        </div>
      </div>
    );
  }

  if (status === 'running') {
    const radius = 20;
    const circumference = 2 * Math.PI * radius; // ~125.66
    const isDeterminate = progressPct !== undefined;
    const clampedPct = Math.min(100, Math.max(0, progressPct ?? 0));
    const hasDeterminatePct = isDeterminate && clampedPct > 0;
    const progressLength = (clampedPct / 100) * circumference;

    return (
      <div className="relative w-12 h-12 flex items-center justify-center mb-2">
        <svg className="w-12 h-12 absolute inset-0 -rotate-90 pointer-events-none" viewBox="0 0 48 48">
          {/* Background Track Circle */}
          <circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className="text-zinc-800"
          />
          {/* Animated Progress Ring with Smooth Rounded Caps at both Ends */}
          {hasDeterminatePct ? (
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeDasharray={`${progressLength} ${circumference}`}
              strokeDashoffset={0}
              strokeLinecap="round"
              style={{
                strokeDasharray: `${progressLength} ${circumference}`,
                strokeDashoffset: 0,
                strokeLinecap: 'round',
              }}
              className={`${colorClass} transition-all duration-300 ease-out`}
            />
          ) : !isDeterminate ? (
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeDasharray="36 90"
              strokeLinecap="round"
              style={{
                strokeDasharray: '36 90',
                strokeLinecap: 'round',
              }}
              className={`${colorClass} animate-spin origin-center`}
            />
          ) : null}
        </svg>

        {/* Center icon */}
        <div className="scale-90 transition-transform duration-200">
          {icon}
        </div>
      </div>
    );
  }

  // Idle state
  return (
    <div className="relative w-12 h-12 flex items-center justify-center mb-2">
      <div className="transition-transform duration-200 group-hover:scale-110">
        {icon}
      </div>
    </div>
  );
};

export const PatchSetupModal: React.FC = () => {
  const { 
    patchSetupGame, 
    patchSetupInstalled,
    closePatchSetupModal,
    showToast,
    showLaunchOptionGuidance
  } = useAppContext();

  // Step progress states
  const [patchStatus, setPatchStatus] = useState<StepStatus>('idle');
  const [patchPct, setPatchPct] = useState<number>(0);
  const [patchLabel, setPatchLabel] = useState<string>('');

  const [error54Status, setError54Status] = useState<StepStatus>('idle');
  const [error54Label, setError54Label] = useState<string>('');

  const [shortcutStatus, setShortcutStatus] = useState<StepStatus>('idle');
  const [shortcutLabel, setShortcutLabel] = useState<string>('');
  
  const [isInstalled, setIsInstalled] = useState<boolean | null>(patchSetupInstalled);
  const [isSettingUpAll, setIsSettingUpAll] = useState(false);
  const [isBannerLoading, setIsBannerLoading] = useState(true);

  // Cancellation double-confirmation state
  const [confirmCancel, setConfirmCancel] = useState(false);
  const cancelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isAnyRunning = patchStatus === 'running' || error54Status === 'running' || shortcutStatus === 'running' || isSettingUpAll;

  // Auto-reset confirmation if operation finishes
  useEffect(() => {
    if (!isAnyRunning) {
      setConfirmCancel(false);
      if (cancelTimerRef.current) {
        clearTimeout(cancelTimerRef.current);
        cancelTimerRef.current = null;
      }
    }
  }, [isAnyRunning]);

  // Clean up cancel timer on unmount
  useEffect(() => {
    return () => {
      if (cancelTimerRef.current) {
        clearTimeout(cancelTimerRef.current);
      }
    };
  }, []);

  const handleRequestClose = () => {
    if (!isAnyRunning) {
      closePatchSetupModal();
      return;
    }

    // Second click: Confirm cancel and abort/close
    if (confirmCancel) {
      if (cancelTimerRef.current) {
        clearTimeout(cancelTimerRef.current);
        cancelTimerRef.current = null;
      }
      setConfirmCancel(false);
      invoke('cancel_patch').catch(() => {});
      showToast('ยกเลิกแล้ว', 'ยกเลิกกระบวนการและปิดหน้าต่างเรียบร้อยแล้ว', 'info');
      closePatchSetupModal();
      return;
    }

    // First click: Enter confirm mode for 3 seconds
    setConfirmCancel(true);
    if (cancelTimerRef.current) clearTimeout(cancelTimerRef.current);
    cancelTimerRef.current = setTimeout(() => {
      setConfirmCancel(false);
      cancelTimerRef.current = null;
    }, 3000);
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (isAnyRunning) {
      // Locked while running to prevent accidental dismissal
      return;
    }
    closePatchSetupModal();
  };


  useEffect(() => {
    if (patchSetupGame) {
      setPatchStatus('idle');
      setPatchPct(0);
      setPatchLabel('');

      setError54Status('idle');
      setError54Label('');

      setShortcutStatus('idle');
      setShortcutLabel('');

      setIsSettingUpAll(false);

      if (patchSetupInstalled !== null && patchSetupInstalled !== undefined) {
        setIsInstalled(patchSetupInstalled);
      }
    } else {
      setIsInstalled(null);
    }
  }, [patchSetupGame?.game_id, patchSetupInstalled]);

  useEffect(() => {
    setIsBannerLoading(true);
  }, [patchSetupGame?.game_id]);

  if (!patchSetupGame) return null;

  const game = patchSetupGame;

  // Features available for this game
  const hasPatch = !!game.patch_enabled;
  const hasError54 = !!game.error54_fix_enabled;
  const hasShortcut = !!game.patch_exe_only;
  const hasLaunchOptions = !!(game.patch_launch_options_enabled && game.patch_launch_options_template && game.patch_launch_options_template.trim());
  const availableActionCount = (hasPatch ? 1 : 0) + (hasError54 ? 1 : 0) + (hasShortcut ? 1 : 0) + (hasLaunchOptions ? 1 : 0);
  const showSetupAll = availableActionCount > 1;

  const effectiveTitle = (game.patch_shortcut_name && game.patch_shortcut_name.trim())
    ? game.patch_shortcut_name.trim()
    : game.title;
  const cleanTitle = effectiveTitle.replace(/[\\/:*?"<>|®™©•]/g, '').replace(/\s+/g, ' ').trim() || game.game_id;
  const exeFilename = game.patch_exe_filename || `${game.game_id}.exe`;

  const primaryHeroUrl = game.hero_image || (game.game_id ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${game.game_id}/library_hero.jpg` : null);
  const fallbackHeaderUrl = game.header_image || (game.game_id ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${game.game_id}/header.jpg` : null);

  const warnIfNotInstalled = () => {
    if (isInstalled === false) {
      showToast('ยังไม่ได้ติดตั้งเกม', 'กรุณาดาวน์โหลดและติดตั้งเกมผ่าน Steam ให้เสร็จก่อนดำเนินการ', 'warning');
      return true;
    }
    return false;
  };

  // 1. Run Single Action: Install Patch
  const runInstallPatch = async () => {
    if (warnIfNotInstalled()) return;
    if (patchStatus === 'running' || isSettingUpAll) return;
    setPatchStatus('running');
    setPatchPct(10);
    setPatchLabel('กำลังเตรียมการ...');

    let unlisten: (() => void) | null = null;
    try {
      unlisten = await listen<{ status: string; progress: number; message: string }>('patch-progress', (event) => {
        const payload = event.payload;
        if (payload.status === 'downloading') {
          const pct = Math.min(85, Math.max(10, Math.round(payload.progress)));
          setPatchPct(pct);
          setPatchLabel(`กำลังโหลด ${pct}%`);
        } else if (payload.status === 'extracting') {
          setPatchPct(90);
          setPatchLabel('กำลังแตกไฟล์...');
        } else if (payload.status === 'copying') {
          setPatchPct(95);
          setPatchLabel('กำลังติดตั้ง...');
        } else if (payload.message) {
          setPatchLabel(payload.message);
        }
      });

      const effectiveGameId = game.steam_parent_id || game.game_id;
      const installedPath = await invoke<string>('install_patch', {
        gameId: effectiveGameId,
        downloadUrl: game.patch_download_url || '',
        gameFolder: game.patch_game_folder || '',
        exeFilename: exeFilename,
        title: effectiveTitle,
        createShortcut: false,
        extraFiles: game.patch_extra_files || [],
        profileSyncEnabled: game.profile_sync_enabled ?? false,
        profileSyncFile: game.profile_sync_file ?? '',
        profileSyncKey: game.profile_sync_key ?? '',
        isolateFolder: game.patch_isolate_folder ?? false,
        isolatedFolderName: game.patch_isolated_folder_name || null,
        useUrlShortcut: game.patch_use_url_shortcut ?? false
      });

      setPatchStatus('success');
      setPatchPct(100);
      setPatchLabel('ติดตั้งแล้ว');
      showToast('ติดตั้ง Patch สำเร็จ', `ติดตั้ง Patch สำหรับ ${game.title} สำเร็จแล้ว`, 'success');
      return installedPath;
    } catch (err: any) {
      console.error('Patch error:', err);
      setPatchStatus('error');
      setPatchLabel('เกิดข้อผิดพลาด');
      showToast('ติดตั้ง Patch ไม่สำเร็จ', String(err), 'error');
      throw err;
    } finally {
      if (unlisten) unlisten();
    }
  };

  // 2. Run Single Action: Fix Error 54
  const runFixError54 = async () => {
    if (warnIfNotInstalled()) return;
    if (error54Status === 'running' || isSettingUpAll) return;
    setError54Status('running');
    setError54Label('กำลังปลดล็อก...');

    let unlisten: (() => void) | null = null;
    try {
      unlisten = await listen<{ status: string; progress: number; message: string }>('error54-progress', (event) => {
        const payload = event.payload;
        if (payload.message) {
          setError54Label(payload.message);
        }
      });

      const isIsolated = !!game.patch_isolate_folder;
      const isolatedFolder = game.patch_isolated_folder_name?.trim() || `${game.title} (Isolated)`;
      const targetFolder = isIsolated ? isolatedFolder : (game.patch_game_folder || '');

      const result = await invoke<string>('fix_game_error54', {
        gameId: game.steam_parent_id || game.game_id,
        gameFolder: targetFolder,
        exePath: game.error54_exe_path || null,
        exePaths: game.error54_exe_paths && game.error54_exe_paths.length > 0 ? game.error54_exe_paths : null,
        toolUrl: null,
      });

      setError54Status('success');
      setError54Label('แก้ไขแล้ว');
      showToast('แก้ไข Error 54 สำเร็จ', `แก้ไข Error 54 สำหรับ ${game.title} เรียบร้อยแล้ว`, 'success');
      return result;
    } catch (err: any) {
      console.error('Error 54 fix error:', err);
      setError54Status('error');
      setError54Label('เกิดข้อผิดพลาด');
      showToast('แก้ไข Error 54 ไม่สำเร็จ', String(err), 'error');
      throw err;
    } finally {
      if (unlisten) unlisten();
    }
  };

  // 3. Run Single Action: Create Desktop Shortcut
  const runCreateShortcut = async () => {
    if (warnIfNotInstalled()) return;
    if (shortcutStatus === 'running' || isSettingUpAll) return;
    setShortcutStatus('running');
    setShortcutLabel('กำลังสร้าง...');

    try {
      const isIsolated = !!game.patch_isolate_folder;
      const isolatedFolder = game.patch_isolated_folder_name?.trim() || `${cleanTitle} (Isolated)`;
      const targetFolder = isIsolated ? isolatedFolder : (game.patch_game_folder || null);

      const success = await invoke<boolean>('create_desktop_shortcut', {
        gameId: game.steam_parent_id || game.game_id,
        exeFilename: exeFilename,
        title: cleanTitle,
        gameFolder: targetFolder,
        iconFilename: game.patch_icon_filename || null,
        useUrlShortcut: game.patch_use_url_shortcut ?? false,
      });

      if (success) {
        setShortcutStatus('success');
        setShortcutLabel('สร้างแล้ว');
        showToast('สร้าง Shortcut สำเร็จ', `สร้าง Shortcut บน Desktop เรียบร้อยแล้ว`, 'success');
      } else {
        setShortcutStatus('error');
        setShortcutLabel('เกิดข้อผิดพลาด');
        showToast('สร้าง Shortcut ไม่สำเร็จ', 'ไม่สามารถสร้าง Shortcut ได้ กรุณาตรวจสอบว่าได้ติดตั้งเกมแล้วหรือไม่', 'error');
      }
      return success;
    } catch (err: any) {
      console.error('Shortcut error:', err);
      setShortcutStatus('error');
      setShortcutLabel('เกิดข้อผิดพลาด');
      const errMsg = typeof err === 'string' ? err : (err?.message || String(err) || 'ไม่สามารถสร้าง Shortcut ได้');
      showToast('สร้าง Shortcut ไม่สำเร็จ', errMsg, 'error');
      return false;
    }
  };

  // 4. Run All Steps Sequentially in One Click
  const handleSetupAll = async () => {
    if (warnIfNotInstalled()) return;
    if (isSettingUpAll) return;
    setIsSettingUpAll(true);

    let hasError = false;

    try {
      // Step 1: Patch
      if (hasPatch) {
        try {
          await runInstallPatch();
        } catch (err: any) {
          hasError = true;
        }
      }

      // Step 2: Error 54
      if (hasError54 && !hasError) {
        try {
          await runFixError54();
        } catch (err: any) {
          hasError = true;
        }
      }

      // Step 3: Shortcut
      if (hasShortcut && !hasError) {
        try {
          const ok = await runCreateShortcut();
          if (!ok) {
            hasError = true;
          }
        } catch (err: any) {
          hasError = true;
        }
      }

      if (!hasError) {
        showToast('ตั้งค่าเกมเสร็จสมบูรณ์', `ดำเนินการครบทุกขั้นตอนสำหรับ ${game.title} เรียบร้อยแล้ว`, 'success');
        if (hasLaunchOptions) {
          let installPath = '';
          try {
            const resolved = await invoke<string | null>('get_game_install_dir', {
              gameId: game.steam_parent_id || game.game_id,
              gameFolder: game.patch_game_folder || null,
              exeFilename: exeFilename
            });
            if (resolved) installPath = resolved;
          } catch {}
          if (!installPath) {
            try {
              const steamPath = await invoke<string>('get_steam_path');
              if (steamPath && steamPath !== 'Not Found') {
                const folder = game.patch_game_folder || cleanTitle;
                installPath = `${steamPath}\\steamapps\\common\\${folder}`;
              }
            } catch {}
          }
          const fullCmd = generateLaunchOptionCommand(
            installPath || game.patch_game_folder || cleanTitle,
            game.patch_launch_options_template || ''
          );
          closePatchSetupModal();
          showLaunchOptionGuidance(
            game.game_id,
            game.title,
            fullCmd,
            game.hero_image || game.header_image
          );
        }
      }
    } catch (err) {
      console.error('Setup all failed:', err);
    } finally {
      setIsSettingUpAll(false);
    }
  };



  // Guard: If installation status is still resolving (null), do not render View B prematurely to eliminate any visual flicker
  if (isInstalled === null) {
    return null;
  }

  // DEDICATED VIEW A: UNINSTALLED / WARNING MODAL (Shadcn Minimal Alert Dialog with Cover Banner)
  if (isInstalled === false) {
    return (
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in font-sans"
        onClick={(e) => {
          if (e.target === e.currentTarget) closePatchSetupModal();
        }}
      >
        <div className="bg-zinc-950 border border-zinc-800/90 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-modal-in flex flex-col">
          
          {/* Cover Banner */}
          <div className="relative w-full aspect-[1920/620] bg-zinc-900 overflow-hidden shrink-0 border-b border-zinc-800/80">
            {isBannerLoading && (primaryHeroUrl || fallbackHeaderUrl) && (
              <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 z-10">
                <LoadingSpinner className="w-8 h-8 text-zinc-500" />
              </div>
            )}
            {primaryHeroUrl ? (
              <img 
                src={primaryHeroUrl} 
                alt={game.title} 
                className={`w-full h-full object-cover select-none filter brightness-95 transition-opacity duration-300 ${isBannerLoading ? 'opacity-0' : 'opacity-100'}`}
                onLoad={() => setIsBannerLoading(false)}
                onError={(e) => {
                  const img = e.target as HTMLImageElement;
                  if (fallbackHeaderUrl && img.src !== fallbackHeaderUrl) {
                    img.src = fallbackHeaderUrl;
                  } else {
                    setIsBannerLoading(false);
                  }
                }}
              />
            ) : fallbackHeaderUrl ? (
              <img 
                src={fallbackHeaderUrl} 
                alt={game.title} 
                className={`w-full h-full object-cover select-none filter brightness-95 transition-opacity duration-300 ${isBannerLoading ? 'opacity-0' : 'opacity-100'}`}
                onLoad={() => setIsBannerLoading(false)}
                onError={() => setIsBannerLoading(false)}
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/25 to-transparent pointer-events-none" />
          </div>

          {/* Minimal Body */}
          <div className="p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-zinc-100 tracking-tight">
                ยังไม่พบการติดตั้งเกม
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                กรุณากดปุ่มด้านล่างเพื่อเริ่มติดตั้งบน Steam ทันที
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={closePatchSetupModal}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-xl text-xs font-medium transition-colors border border-zinc-800 cursor-pointer"
              >
                ปิด
              </button>

              <button
                onClick={() => invoke('open_steam_uri', { uri: `steam://install/${game.steam_parent_id || game.game_id}` })}
                className="px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950 shadow-md shadow-amber-950/30 active:scale-98 transition-all cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>ติดตั้งบน Steam</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    );
  }

  // STANDARD VIEW B: PATCH SETUP HUB MODAL
  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in font-sans"
      onClick={handleBackdropClick}
    >
      <div className="bg-zinc-950 border border-zinc-800/90 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-modal-in flex flex-col max-h-[85vh]">
        
        {/* Banner Section with Hero Artwork, Dim Overlay & Wrench Icon */}
        <div className="relative w-full aspect-[1920/620] bg-zinc-900 overflow-hidden shrink-0 border-b border-zinc-800/80">
          {isBannerLoading && (primaryHeroUrl || fallbackHeaderUrl) && (
            <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 z-10">
              <LoadingSpinner className="w-8 h-8 text-zinc-500" />
            </div>
          )}
          {primaryHeroUrl ? (
            <img 
              src={primaryHeroUrl} 
              alt={game.title} 
              className={`w-full h-full object-cover select-none transition-opacity duration-300 ${isBannerLoading ? 'opacity-0' : 'opacity-100'}`}
              onLoad={() => setIsBannerLoading(false)}
              onError={(e) => {
                const img = e.target as HTMLImageElement;
                if (fallbackHeaderUrl && img.src !== fallbackHeaderUrl) {
                  img.src = fallbackHeaderUrl;
                } else {
                  setIsBannerLoading(false);
                }
              }}
            />
          ) : fallbackHeaderUrl ? (
            <img 
              src={fallbackHeaderUrl} 
              alt={game.title} 
              className={`w-full h-full object-cover select-none transition-opacity duration-300 ${isBannerLoading ? 'opacity-0' : 'opacity-100'}`}
              onLoad={() => setIsBannerLoading(false)}
              onError={() => setIsBannerLoading(false)}
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-br from-black/85 via-black/20 to-transparent pointer-events-none" />
          <div className="absolute top-4 left-4 flex items-center justify-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] z-20">
            <Wrench className="w-5 h-5 text-white" />
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar flex-1">
          
          {/* Header & Description */}
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-white tracking-tight leading-snug">
              จัดการแพทซ์เกม
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {showSetupAll
                ? 'เกมบางเกมมีการลงแพทซ์และจัดการต่างกัน กรุณาเลือกหัวข้อที่คุณต้องการดำเนินการก่อนเข้าเกม หรือกด Patch ทั้งหมดตั้งแต่เริ่มต้นเพื่อดำเนินการทีเดียว'
                : 'เกมบางเกมมีการลงแพทซ์และจัดการต่างกัน กรุณาเลือกหัวข้อที่คุณต้องการดำเนินการก่อนเข้าเกม'}
            </p>
          </div>

          <div className="space-y-4">

            {/* Vertical Icon Items with Straight Line Dividers & Circular Progress */}
            {(() => {
              const availableActions: React.ReactNode[] = [];

              if (hasPatch) {
                availableActions.push(
                  <div 
                    key="patch"
                    onClick={runInstallPatch}
                    className="flex-1 flex flex-col items-center justify-center text-center p-3 rounded-xl hover:bg-zinc-900/60 active:scale-[0.98] transition-all cursor-pointer group"
                  >
                    <CircularActionIcon 
                      status={patchStatus}
                      progressPct={patchPct}
                      colorClass="text-emerald-400"
                      icon={<Package className="w-6 h-6 text-emerald-400" />}
                    />

                    <div className="flex flex-col items-center gap-1">
                      <h4 className={`text-xs font-semibold transition-colors ${
                        patchStatus === 'success'
                          ? 'text-zinc-100 group-hover:text-emerald-300'
                          : patchStatus === 'error'
                          ? 'text-zinc-100 group-hover:text-rose-300'
                          : 'text-zinc-100 group-hover:text-emerald-300'
                      }`}>
                        ติดตั้ง Patch เกม
                      </h4>
                      {patchStatus !== 'idle' && (
                        <span className={`text-[10px] font-medium transition-colors ${
                          patchStatus === 'success' 
                            ? 'text-emerald-400' 
                            : patchStatus === 'error' 
                            ? 'text-rose-400' 
                            : 'text-emerald-400/90'
                        }`}>
                          {patchLabel}
                        </span>
                      )}
                    </div>
                  </div>
                );
              }

              if (hasError54) {
                availableActions.push(
                  <div 
                    key="error54"
                    onClick={runFixError54}
                    className="flex-1 flex flex-col items-center justify-center text-center p-3 rounded-xl hover:bg-zinc-900/60 active:scale-[0.98] transition-all cursor-pointer group"
                  >
                    <CircularActionIcon 
                      status={error54Status}
                      colorClass="text-amber-400"
                      icon={<ShieldCheck className="w-6 h-6 text-amber-400" />}
                    />

                    <div className="flex flex-col items-center gap-1">
                      <h4 className={`text-xs font-semibold transition-colors ${
                        error54Status === 'success'
                          ? 'text-zinc-100 group-hover:text-emerald-300'
                          : error54Status === 'error'
                          ? 'text-zinc-100 group-hover:text-rose-300'
                          : 'text-zinc-100 group-hover:text-amber-300'
                      }`}>
                        แก้ไข Error 54
                      </h4>
                      {error54Status !== 'idle' ? (
                        <span className={`text-[10px] font-medium transition-colors ${
                          error54Status === 'success' 
                            ? 'text-emerald-400' 
                            : error54Status === 'error' 
                            ? 'text-rose-400' 
                            : 'text-amber-400/90'
                        }`}>
                          {error54Label}
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/25 mt-0.5">
                          Beta
                        </span>
                      )}
                    </div>
                  </div>
                );
              }

              if (hasShortcut) {
                availableActions.push(
                  <div 
                    key="shortcut"
                    onClick={runCreateShortcut}
                    className="flex-1 flex flex-col items-center justify-center text-center p-3 rounded-xl hover:bg-zinc-900/60 active:scale-[0.98] transition-all cursor-pointer group"
                  >
                    <CircularActionIcon 
                      status={shortcutStatus}
                      colorClass="text-blue-400"
                      icon={<Monitor className="w-6 h-6 text-blue-400" />}
                    />

                    <div className="flex flex-col items-center gap-1">
                      <h4 className={`text-xs font-semibold transition-colors ${
                        shortcutStatus === 'success'
                          ? 'text-zinc-100 group-hover:text-emerald-300'
                          : shortcutStatus === 'error'
                          ? 'text-zinc-100 group-hover:text-rose-300'
                          : 'text-zinc-100 group-hover:text-blue-300'
                      }`}>
                        สร้าง Shortcut
                      </h4>
                      {shortcutStatus !== 'idle' && (
                        <span className={`text-[10px] font-medium transition-colors ${
                          shortcutStatus === 'success' 
                            ? 'text-emerald-400' 
                            : shortcutStatus === 'error' 
                            ? 'text-rose-400' 
                            : 'text-blue-400/90'
                        }`}>
                          {shortcutLabel}
                        </span>
                      )}
                    </div>
                  </div>
                );
              }

              if (hasLaunchOptions) {
                availableActions.push(
                  <div 
                    key="launchOptions"
                    onClick={async () => {
                      let installPath = '';
                      try {
                        const resolved = await invoke<string | null>('get_game_install_dir', {
                          gameId: game.steam_parent_id || game.game_id,
                          gameFolder: game.patch_game_folder || null,
                          exeFilename: exeFilename
                        });
                        if (resolved) {
                          installPath = resolved;
                        }
                      } catch (err) {
                        console.error('Failed to resolve game install path:', err);
                      }

                      if (!installPath) {
                        try {
                          const steamPath = await invoke<string>('get_steam_path');
                          if (steamPath && steamPath !== 'Not Found') {
                            const folder = game.patch_game_folder || cleanTitle;
                            installPath = `${steamPath}\\steamapps\\common\\${folder}`;
                          }
                        } catch {}
                      }

                      const fullCmd = generateLaunchOptionCommand(
                        installPath || game.patch_game_folder || cleanTitle,
                        game.patch_launch_options_template || ''
                      );

                      closePatchSetupModal();
                      showLaunchOptionGuidance(
                        game.game_id,
                        game.title,
                        fullCmd,
                        game.hero_image || game.header_image
                      );
                    }}
                    className="flex-1 flex flex-col items-center justify-center text-center p-3 rounded-xl hover:bg-zinc-900/60 active:scale-[0.98] transition-all cursor-pointer group"
                  >
                    <CircularActionIcon 
                      status="idle"
                      colorClass="text-indigo-400"
                      icon={<Terminal className="w-6 h-6 text-indigo-400" />}
                    />

                    <div className="flex flex-col items-center gap-1">
                      <h4 className="text-xs font-semibold text-zinc-100 group-hover:text-indigo-300 transition-colors">
                        Launch Option
                      </h4>
                      <span className="text-[10px] font-medium text-indigo-400/90 group-hover:text-indigo-300 transition-colors">
                        ดูขั้นตอน
                      </span>
                    </div>
                  </div>
                );
              }

              return (
                <div className="flex items-center justify-center py-2 px-1">
                  {availableActions.map((action, idx) => (
                    <React.Fragment key={idx}>
                      {idx > 0 && (
                        <div className="w-[1px] h-12 bg-zinc-800/80 shrink-0 self-center mx-2" />
                      )}
                      {action}
                    </React.Fragment>
                  ))}
                </div>
              );
            })()}
          </div>

        </div>

        {/* Modal Footer / Primary Action */}
        <div className="p-4 bg-zinc-950/90 border-t border-zinc-800/80 flex items-center justify-between gap-3 shrink-0">
          <button
            onClick={handleRequestClose}
            className={`px-4 py-2 rounded-xl text-xs font-medium transition-all border cursor-pointer ${
              confirmCancel
                ? 'bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white border-rose-500/50 shadow-sm animate-pulse'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border-zinc-800'
            }`}
          >
            {confirmCancel ? 'กดยืนยันเพื่อยกเลิก' : 'ปิด'}
          </button>

          {/* Quick Setup All Button (Shown only when there are multiple actions) */}
          {showSetupAll && (
            <button
              onClick={handleSetupAll}
              disabled={isSettingUpAll || patchStatus === 'running' || error54Status === 'running' || shortcutStatus === 'running'}
              className={`px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-lg transition-all cursor-pointer ${
                isSettingUpAll
                  ? 'bg-emerald-600/60 text-white/80 cursor-wait'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-950/40 hover:shadow-emerald-900/50 active:scale-98'
              }`}
            >
              {isSettingUpAll ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>กำลังดำเนินการทั้งหมด...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-emerald-200" />
                  <span>Patch ทั้งหมดตั้งแต่เริ่ม</span>
                </>
              )}
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
