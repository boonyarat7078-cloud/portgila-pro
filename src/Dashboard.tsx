import React from 'react';
import { usePortfolioStore, calculateHealthScore, PORTFOLIO_CONFIG } from './store';

export default function Dashboard() {
  const { state } = usePortfolioStore();
  const stats = state.lifetime_stats;
  const netProfit = stats.total_profit - stats.total_loss;
  const winRate = stats.total_games > 0 ? (stats.win_count / stats.total_games) * 100 : 0;
  const health = calculateHealthScore(stats);
  const baseQ = PORTFOLIO_CONFIG[state.settings.current_portfolio].base_quota;

  return (
    <div className="px-4 pt-4 pb-6 space-y-4 animate-fade-in">
      
      {/* ── HERO BANNER ── */}
      <div className={`rounded-2xl p-5 text-white shadow-lg relative overflow-hidden ${netProfit >= 0 ? 'bg-gradient-to-br from-blue-500 to-green-500' : 'bg-gradient-to-br from-red-500 to-orange-500'}`}>
        <div className="flex justify-between items-start mb-1 relative z-10">
          <span className="text-[11px] font-bold opacity-80 uppercase tracking-wider">กำไรสุทธิสะสม</span>
          <div className="bg-white/20 rounded-full px-2.5 py-0.5 text-[11px] font-bold">
            {winRate.toFixed(1)}% ชนะ
          </div>
        </div>
        <div className="relative z-10 mb-1">
          <span className="text-[40px] font-black leading-none tracking-tighter">
            {netProfit >= 0 ? '+' : '-'}฿{Math.abs(netProfit).toLocaleString()}
          </span>
        </div>
        <div className="text-[12px] opacity-80 relative z-10 mb-4">
          {stats.total_games > 0 ? `พอร์ต ฿${state.settings.current_portfolio} · ขาดทุนรวม ฿${stats.total_loss.toLocaleString()}` : 'ยังไม่มีรายการ — เพิ่มรายการแรกด้วยปุ่ม +'}
        </div>
        <div className="border-t border-white/20 relative z-10 mb-3"></div>
        <div className="flex justify-between relative z-10">
          <div>
            <div className="text-[10px] font-bold opacity-70 uppercase">เกมทั้งหมด</div>
            <div className="text-[20px] font-black">{stats.total_games}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold opacity-70 uppercase">ชนะ</div>
            <div className="text-[20px] font-black">{stats.win_count}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-bold opacity-70 uppercase">โควต้าเหลือ</div>
            <div className="text-[20px] font-black">{state.settings.monthly_quota}</div>
          </div>
        </div>
      </div>

      {/* ── HEALTH SCORE ── */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-5 flex items-center gap-5">
        <div className="w-20 h-20 rounded-full flex flex-col items-center justify-center flex-shrink-0" style={{ border: `6px solid ${health.color}` }}>
          <span className="text-2xl font-black" style={{ color: health.color }}>{health.score}</span>
          <span className="text-[9px] font-bold uppercase text-gray-500">คะแนน</span>
        </div>
        <div className="flex-1">
           <div className="text-[16px] font-extrabold mb-1" style={{ color: health.color }}>
             {health.status === 'Green' ? '🟢 ' : health.status === 'Yellow' ? '🟡 ' : '🔴 '}
             {health.message}
           </div>
           <div className="text-[12px] text-gray-500 dark:text-gray-400">
             อัปเดตจากผลลัพธ์ {stats.total_games} รายการล่าสุด
           </div>
        </div>
      </div>

      {/* ── QUOTA TRACKER ── */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-4">
        <div className="flex justify-between items-center mb-3">
          <div>
            <div className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">โควต้ารายเดือน</div>
            <div className="text-[13px] font-bold">รอบที่สามารถเล่นได้เดือนนี้</div>
          </div>
          <div className="text-right">
            <div className="text-[26px] font-black leading-none text-blue-500">{state.settings.monthly_quota}</div>
          </div>
        </div>
        
        {/* Dots */}
        <div className="flex flex-wrap gap-2 mb-3">
           {Array.from({ length: Math.max(state.settings.monthly_quota, baseQ, 1) }).map((_, i) => (
             <div key={i} className={`w-3 h-3 rounded-full ${i < state.settings.monthly_quota ? 'bg-blue-500 scale-110' : 'bg-gray-200 dark:bg-gray-700'}`}></div>
           ))}
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-[12px] text-gray-500">พื้นฐาน {baseQ} รอบ/เดือน</span>
          {state.settings.bonus_rights > 0 && (
             <div className="bg-orange-100 dark:bg-orange-900/30 text-orange-500 rounded-full px-2.5 py-1 text-[11px] font-bold border border-orange-200 dark:border-orange-800 flex items-center gap-1">
               ⭐ {state.settings.bonus_rights} สิทธิ์โบนัส
             </div>
          )}
        </div>
        
        {state.settings.monthly_quota <= 0 && (
           <div className="mt-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 text-[12px] font-bold text-red-500 flex items-center gap-2">
             ⚠️ โควต้าหมดแล้ว ไม่สามารถเพิ่มรายการหลักได้
           </div>
        )}
      </div>

      {/* ── METRICS GRID ── */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800/50 rounded-2xl p-4">
          <div className="text-[10px] font-bold text-green-600 uppercase tracking-widest mb-1">กำไรรวม</div>
          <div className="text-[20px] font-black text-green-600">฿{stats.total_profit.toLocaleString()}</div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/50 rounded-2xl p-4">
          <div className="text-[10px] font-bold text-red-600 uppercase tracking-widest mb-1">ขาดทุนรวม</div>
          <div className="text-[20px] font-black text-red-600">฿{stats.total_loss.toLocaleString()}</div>
        </div>
      </div>

    </div>
  );
}