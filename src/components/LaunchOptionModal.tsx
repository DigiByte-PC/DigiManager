import React, { useState, useEffect } from 'react';
import { Copy, Check, ExternalLink } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { invoke } from '@tauri-apps/api/core';
import { LoadingSpinner } from './LoadingSpinner';

export const LaunchOptionModal: React.FC = () => {
  const { launchOptionModal, closeLaunchOptionModal } = useAppContext();
  const [copied, setCopied] = useState(false);
  const [openingSteam, setOpeningSteam] = useState(false);
  const [step, setStep] = useState(1);
  const [isHeroLoading, setIsHeroLoading] = useState(true);

  useEffect(() => {
    if (launchOptionModal?.isOpen) {
      setStep(1);
      setCopied(false);
      setOpeningSteam(false);
      setIsHeroLoading(true);
    }
  }, [launchOptionModal?.isOpen, launchOptionModal?.gameId]);

  if (!launchOptionModal || !launchOptionModal.isOpen) return null;

  const { gameId, gameTitle, command, heroImage } = launchOptionModal;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      if (step < 2) setStep(2);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleOpenSteamProperties = async () => {
    if (!gameId) return;
    try {
      setOpeningSteam(true);
      await invoke('open_steam_uri', { uri: `steam://gameproperties/${gameId}` });
      if (step < 3) setStep(3);
      setTimeout(() => setOpeningSteam(false), 1500);
    } catch (err) {
      console.error('Failed to open steam properties:', err);
      setOpeningSteam(false);
    }
  };

  const primaryHeroUrl = heroImage || (gameId ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${gameId}/library_hero.jpg` : null);
  const fallbackHeaderUrl = gameId ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${gameId}/header.jpg` : null;

  const heroUrl = primaryHeroUrl
    ? (primaryHeroUrl.startsWith('http') && !primaryHeroUrl.includes('localhost') && !primaryHeroUrl.includes('127.0.0.1')
        ? `https://wsrv.nl/?url=${encodeURIComponent(primaryHeroUrl)}&output=webp&q=75&w=800`
        : primaryHeroUrl)
    : null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in font-sans">
      <div className="bg-zinc-950 border border-zinc-800/90 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-modal-in flex flex-col max-h-[90vh]">
        
        {/* Banner Section - Pure Artwork */}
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
                } else if (fallbackHeaderUrl && img.src !== fallbackHeaderUrl) {
                  img.src = fallbackHeaderUrl;
                } else {
                  setIsHeroLoading(false);
                }
              }}
            />
          </div>
        )}

        {/* Content Section */}
        <div className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
          
          {/* Header Title */}
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              เหลืออีกนิดเดียว
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              เกมนี้จำเป็นต้องใช้คำสั่งรันเพิ่มเติมเพื่อเข้าเล่นผ่าน Steam ได้ กรุณาทำตามขั้นตอนเพิ่มเติมเพื่อให้สามารถเข้าเล่นเกมได้ตามปกติ
            </p>
          </div>

          {/* Stepper Timeline with Interactive Progress Line */}
          <div className="space-y-0 pt-1">
            
            {/* Step 1 */}
            <div className="relative flex gap-3 pb-3.5">
              {/* Vertical line connecting Step 1 to Step 2 */}
              <div className="absolute left-[13px] top-6 bottom-0 w-[2px] bg-zinc-800 -translate-x-1/2 overflow-hidden">
                <div 
                  className="w-full bg-emerald-500 transition-all duration-500 ease-out"
                  style={{ height: step >= 2 ? '100%' : '0%' }}
                />
              </div>
              
              {/* Step Circle */}
              <div className={`relative z-10 w-[26px] h-[26px] rounded-full text-xs font-bold flex items-center justify-center shrink-0 shadow-sm transition-all duration-300 ${
                step >= 2
                  ? 'bg-emerald-500 text-zinc-950 border border-emerald-500'
                  : 'bg-zinc-900 border border-emerald-500 text-emerald-400'
              }`}>
                {step >= 2 ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : '1'}
              </div>

              {/* Step Content */}
              <div className="flex-1 space-y-1.5 pt-0.5">
                <span className={`text-xs font-semibold block transition-colors ${
                  step >= 1 ? 'text-zinc-200' : 'text-zinc-500'
                }`}>
                  คัดลอกคำสั่ง Launch Option:
                </span>

                {/* Visual Command Preview */}
                <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl px-3 py-2 font-mono text-[11px] text-zinc-300 break-all select-all leading-relaxed shadow-inner">
                  {command}
                </div>
                <button
                  onClick={handleCopy}
                  className={`w-full py-2 px-4 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] border ${
                    copied
                      ? 'bg-zinc-800 border-zinc-700 text-white'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-zinc-300" />
                      <span>คัดลอกคำสั่งเรียบร้อยแล้ว</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-zinc-400" />
                      <span>คัดลอกคำสั่ง Launch Option</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Step 2 */}
            <div className="relative flex gap-3 pb-3.5">
              {/* Vertical line connecting Step 2 to Step 3 */}
              <div className="absolute left-[13px] top-6 bottom-0 w-[2px] bg-zinc-800 -translate-x-1/2 overflow-hidden">
                <div 
                  className="w-full bg-emerald-500 transition-all duration-500 ease-out"
                  style={{ height: step >= 3 ? '100%' : '0%' }}
                />
              </div>
              
              {/* Step Circle */}
              <div className={`relative z-10 w-[26px] h-[26px] rounded-full text-xs font-bold flex items-center justify-center shrink-0 shadow-sm transition-all duration-300 ${
                step >= 3
                  ? 'bg-emerald-500 text-zinc-950 border border-emerald-500'
                  : step === 2
                    ? 'bg-zinc-900 border border-emerald-500 text-emerald-400'
                    : 'bg-zinc-900/60 border border-zinc-800 text-zinc-500'
              }`}>
                {step >= 3 ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : '2'}
              </div>

              {/* Step Content */}
              <div className="flex-1 space-y-1.5 pt-0.5">
                <span className={`text-xs font-semibold block transition-colors ${
                  step >= 2 ? 'text-zinc-200' : 'text-zinc-400'
                }`}>
                  เปิดหน้าต่าง Properties ใน Steam:
                </span>
                <button
                  onClick={handleOpenSteamProperties}
                  disabled={openingSteam}
                  className={`w-full py-2 px-4 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] border ${
                    step >= 2
                      ? 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white border-zinc-800 hover:border-zinc-700'
                      : 'bg-zinc-900/60 text-zinc-400 border-zinc-800/80 hover:bg-zinc-900'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{openingSteam ? 'กำลังเปิด Steam...' : 'เปิดหน้า Properties ใน Steam ทันที'}</span>
                </button>
              </div>
            </div>

            {/* Step 3 */}
            <div className="relative flex gap-3">
              {/* Step Circle */}
              <div className={`relative z-10 w-[26px] h-[26px] rounded-full text-xs font-bold flex items-center justify-center shrink-0 shadow-sm transition-all duration-300 ${
                step >= 3
                  ? 'bg-emerald-500 text-zinc-950 border border-emerald-500'
                  : 'bg-zinc-900/60 border border-zinc-800 text-zinc-500'
              }`}>
                {step >= 3 ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : '3'}
              </div>

              {/* Step Content */}
              <div className="flex-1 space-y-1 pt-0.5">
                <span className={`text-xs font-semibold block transition-colors ${
                  step >= 3 ? 'text-zinc-200' : 'text-zinc-400'
                }`}>
                  วางคำสั่งและเริ่มเกม:
                </span>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  นำคำสั่งที่คัดลอกไปวางในช่อง <strong className="text-zinc-200 font-semibold">"ตัวเลือกการเริ่ม" (Launch Options)</strong> จากนั้นปิดหน้าต่างและกด <strong className="text-zinc-200 font-semibold">เริ่มเกม (Play)</strong> ใน Steam ได้ทันที
                </p>
              </div>
            </div>

          </div>

          {/* Single Full-Width Close Footer */}
          <div className="pt-2">
            <button
              onClick={closeLaunchOptionModal}
              className="w-full py-2 bg-zinc-950 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800/60 rounded-xl text-xs font-medium transition-colors active:scale-[0.98]"
            >
              เข้าใจแล้ว / ปิด
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
