import React, { useState, useEffect } from 'react';
import { RotateCcw, CheckCircle2, X } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { invoke } from '@tauri-apps/api/core';
import { LoadingSpinner } from './LoadingSpinner';

export const UninstallPatchGuidanceModal: React.FC = () => {
  const { uninstallGuidanceModal, closeUninstallGuidanceModal, showToast } = useAppContext();
  const [openingSteam, setOpeningSteam] = useState(false);
  const [isHeroLoading, setIsHeroLoading] = useState(true);

  useEffect(() => {
    if (uninstallGuidanceModal?.isOpen) {
      setOpeningSteam(false);
      setIsHeroLoading(true);
    }
  }, [uninstallGuidanceModal?.isOpen, uninstallGuidanceModal?.gameId]);

  if (!uninstallGuidanceModal || !uninstallGuidanceModal.isOpen) return null;

  const { gameId, gameTitle, heroImage } = uninstallGuidanceModal;

  const handleValidateOnSteam = async () => {
    if (!gameId) return;
    try {
      setOpeningSteam(true);
      await invoke('open_steam_uri', { uri: `steam://validate/${gameId}` });
      showToast('เริ่มตรวจสอบไฟล์แล้ว', 'Steam กำลังเริ่มตรวจสอบความสมบูรณ์ของไฟล์เกม...', 'info');
      setTimeout(() => {
        setOpeningSteam(false);
        closeUninstallGuidanceModal();
      }, 900);
    } catch (err) {
      console.error('Failed to validate on Steam:', err);
      setOpeningSteam(false);
      showToast('ไม่สามารถเปิด Steam ได้', String(err), 'error');
    }
  };

  const primaryHeroUrl = heroImage || (gameId ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${gameId}/library_hero.jpg` : null);
  const heroUrl = primaryHeroUrl
    ? (primaryHeroUrl.startsWith('http') && !primaryHeroUrl.includes('localhost') && !primaryHeroUrl.includes('127.0.0.1')
        ? `https://wsrv.nl/?url=${encodeURIComponent(primaryHeroUrl)}&output=webp&q=75&w=800`
        : primaryHeroUrl)
    : null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in font-sans">
      <div className="bg-zinc-950 border border-zinc-800/90 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-modal-in flex flex-col max-h-[90vh]">
        
        {/* Banner Section */}
        {primaryHeroUrl && (
          <div className="relative w-full aspect-[1920/520] overflow-hidden bg-zinc-900 border-b border-zinc-800/60 shrink-0">
            {isHeroLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 z-10">
                <LoadingSpinner className="w-8 h-8 text-zinc-500" />
              </div>
            )}
            <img 
              src={heroUrl || primaryHeroUrl} 
              alt={gameTitle} 
              className={`w-full h-full object-cover select-none transition-opacity duration-300 ${isHeroLoading ? 'opacity-0' : 'opacity-100'}`}
              onLoad={() => setIsHeroLoading(false)}
              onError={(e) => {
                const img = e.target as HTMLImageElement;
                if (primaryHeroUrl && img.src !== primaryHeroUrl) {
                  img.src = primaryHeroUrl;
                }
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent pointer-events-none" />
            <button
              onClick={closeUninstallGuidanceModal}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-black/50 hover:bg-black/80 text-zinc-400 hover:text-white transition-colors z-20 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                ถอนการติดตั้ง Patch สำเร็จแล้ว
              </h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                ระบบได้ล้างไฟล์ Patch และ Shortcut หน้าจอของเกม <span className="text-zinc-200 font-medium">"{gameTitle}"</span> เรียบร้อยแล้ว
              </p>
            </div>
          </div>

          <div className="p-3.5 bg-zinc-900/70 border border-zinc-800/80 rounded-xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
              <span>คำแนะนำก่อนเข้าเล่น Multiplayer หรือกู้คืนไฟล์แท้</span>
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              เพื่อให้ระบบของ Steam คืนสภาพไฟล์เกมแท้ที่สมบูรณ์ 100% ป้องกันปัญหาตัวเกมไม่สมบูรณ์หรือถูก Anti-Cheat ตรวจจับ กรุณากดปุ่ม <strong className="text-zinc-200 font-semibold">ตรวจสอบไฟล์บน Steam</strong> ด้านล่างนี้
            </p>
          </div>
        </div>

        {/* Actions Footer */}
        <div className="p-4 bg-zinc-900/40 border-t border-zinc-800/70 flex flex-col gap-2 shrink-0">
          <button
            onClick={handleValidateOnSteam}
            disabled={openingSteam}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-zinc-950 shadow-lg shadow-emerald-950/40 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            {openingSteam ? (
              <>
                <LoadingSpinner className="w-4 h-4 text-zinc-950" />
                <span>กำลังเปิดคำสั่งตรวจสอบบน Steam...</span>
              </>
            ) : (
              <>
                <RotateCcw className="w-4 h-4" />
                <span>เริ่มตรวจสอบไฟล์บน Steam ทันที</span>
              </>
            )}
          </button>

          <button
            onClick={closeUninstallGuidanceModal}
            className="w-full py-2 px-4 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-zinc-800/80 transition-colors cursor-pointer text-center"
          >
            เข้าใจแล้ว / ปิดหน้าต่าง
          </button>
        </div>

      </div>
    </div>
  );
};
