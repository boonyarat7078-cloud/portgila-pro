import React, { useMemo } from 'react';
import { usePortfolioStore } from './store';

export default function Statistics() {
  const { state } = usePortfolioStore();

  const { stats, tipsterStats, strategyStats, daily, bonus, allEntries } = useMemo(() => {
    const daily = state.daily_bets;
    const bonus = state.bonus_bets;
    const all = [...daily, ...bonus];
    
    // 💀 Tipster Stats (Fair Play Logic)
    const tMap: Record<string, any> = {};
    all.forEach(b => {
      (b.experts || []).forEach(ex => {
        if (!tMap[ex]) tMap[ex] = { name: ex, wins: 0, losses: 0, net: 0, games: 0 };
        
        let expertWin = false;
        
        if (b.result === 'Win') {
            expertWin = true; // บิลชนะ ทุกคนได้หน้า
        } else {
            // บิลแพ้ -> เช็คว่าเขาอยู่ในลิสต์คนพาตายหรือเปล่า?
            const blamedList = b.blamed_experts || [];
            if (blamedList.length > 0) {
               // ถ้ามีการระบุคนพาตาย -> คนที่ "ไม่ได้ถูกติ๊ก" จะได้สถิติชนะ!
               expertWin = !blamedList.includes(ex);
            } else {
               // ถ้าไม่ได้ติ๊กใครเลยตอนแพ้ -> ถือว่ากอดคอกันตายทุกคน
               expertWin = false;
            }
        }

        if (expertWin) {
            tMap[ex].wins++;
            tMap[ex].net += Math.abs(b.net_profit); // คนทายถูก ได้กำไรทิพย์ไปโชว์ในสถิติ
        } else {
            tMap[ex].losses++;
            tMap[ex].net -= Math.abs(b.net_profit); // คนพาตาย โดนหักสถิติ
        }
        tMap[ex].games++;
      });
    });
    const tipsterStats = Object.values(tMap)
      .map(t => ({ ...t, wr: t.games > 0 ? (t.wins / t.games) * 100 : 0 }))
      .sort((a, b) => b.wr - a.wr || b.games - a.games);

    // Strategy Stats
    const sMap: Record<string, any> = {};
    daily.forEach(b => {
      const k = b.strategy || 'ไม่ระบุ';
      if (!sMap[k]) sMap[k] = { name: k, wins: 0, losses: 0, net: 0 };
      b.result === 'Win' ? sMap[k].wins++ : sMap[k].losses++;
      sMap[k].net += (b.result === 'Win' ? b.net_profit : -Math.abs(b.net_profit));
    });
    const strategyStats = Object.values(sMap).sort((a, b) => b.net - a.net);

    // Timeline Data
    const timeline = [...daily.map(b => ({ date: b.date, net: b.result === 'Win' ? b.net_profit : -b.net_profit })), 
                      ...bonus.map(b => ({ date: b.played_date || b.parent_date, net: b.result === 'Win' ? b.net_profit : -b.net_profit }))]
                      .sort((a, b) => a.date.localeCompare(b.date));
    
    let cum = 0;
    const cumData = timeline.map(t => {
      cum += t.net;
      return cum;
    });

    return { stats: state.lifetime_stats, tipsterStats, strategyStats, daily, bonus, allEntries: cumData };
  }, [state]);

  const netProfit = stats.total_profit - stats.total_loss;
  const winRate = stats.total_games > 0 ? (stats.win_count / stats.total_games) * 100 : 0;
  
  const dWins = daily.filter(b => b.result === 'Win').length;
  const dLoss = daily.filter(b => b.result === 'Loss').length;
  const bWins = bonus.filter(b => b.result === 'Win').length;
  const totalRounds = dWins + dLoss + bWins;

  const linePoints = useMemo(() => {
    if (allEntries.length === 0) return '';
    if (allEntries.length === 1) return `0,100 400,100`;
    const max = Math.max(...allEntries, 0);
    const min = Math.min(...allEntries, 0);
    const range = max - min || 1;
    return allEntries.map((val, i) => {
      const x = (i / (allEntries.length - 1)) * 400;
      const y = 200 - ((val - min) / range) * 200;
      return `${x},${y}`;
    }).join(' ');
  }, [allEntries]);

  const getStrokeDash = (value: number, total: number) => {
    if (total === 0) return '0 251.2';
    return `${(value / total) * 251.2} 251.2`;
  };

  let donutOffset = 0;
  const winOffset = 0;
  donutOffset += (dWins / totalRounds) * 251.2;
  const lossOffset = -donutOffset;
  donutOffset += (dLoss / totalRounds) * 251.2;
  const bonusOffset = -donutOffset;

  return (
    <div className="px-4 pt-4 pb-6 space-y-4 animate-fade-in">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-extrabold">สถิติ</h2>
        <div className="text-xs font-bold text-gray-500 bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full">{daily.length + bonus.length} รายการ</div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-4 shadow-sm text-center">
          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">กำไรสุทธิ</div>
          <div className={`text-2xl font-black ${netProfit >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {netProfit >= 0 ? '+' : '-'}฿{Math.abs(netProfit).toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-4 shadow-sm text-center">
          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">อัตราชนะพอร์ตรวม</div>
          <div className="text-2xl font-black text-blue-500">{winRate.toFixed(1)}%</div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 shadow-sm">
        <div className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-4">📈 แนวโน้มกำไรสะสม</div>
        <div className="relative w-full h-[150px] bg-gray-50 dark:bg-gray-900/50 rounded-xl overflow-hidden">
          {allEntries.length > 0 ? (
            <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="w-full h-full">
              <polyline points={linePoints} fill="none" stroke={netProfit >= 0 ? "#34C759" : "#FF3B30"} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-gray-400">ยังไม่มีข้อมูล</div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 shadow-sm">
        <div className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-4">🥧 สัดส่วนพอร์ตรวม</div>
        <div className="flex items-center gap-6">
          <div className="w-[120px] h-[120px] relative flex-shrink-0">
            {totalRounds > 0 ? (
              <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#F2F2F7" strokeWidth="16" className="dark:stroke-gray-700" />
                <circle cx="50" cy="50" r="40" fill="none" stroke="#34C759" strokeWidth="16" strokeDasharray={getStrokeDash(dWins, totalRounds)} strokeDashoffset={winOffset} className="transition-all duration-1000" />
                <circle cx="50" cy="50" r="40" fill="none" stroke="#FF3B30" strokeWidth="16" strokeDasharray={getStrokeDash(dLoss, totalRounds)} strokeDashoffset={lossOffset} className="transition-all duration-1000" />
                <circle cx="50" cy="50" r="40" fill="none" stroke="#FF9500" strokeWidth="16" strokeDasharray={getStrokeDash(bWins, totalRounds)} strokeDashoffset={bonusOffset} className="transition-all duration-1000" />
              </svg>
            ) : (
              <div className="w-full h-full rounded-full border-[16px] border-gray-100 dark:border-gray-700 flex items-center justify-center">
                <span className="text-[10px] font-bold text-gray-400">ไม่มีข้อมูล</span>
              </div>
            )}
          </div>
          <div className="flex-1 space-y-3">
            <div><div className="text-[10px] font-bold text-gray-500">ชนะ (รายวัน)</div><div className="text-lg font-black text-green-500">{totalRounds > 0 ? Math.round((dWins/totalRounds)*100) : 0}%</div></div>
            <div><div className="text-[10px] font-bold text-gray-500">แพ้ (รายวัน)</div><div className="text-lg font-black text-red-500">{totalRounds > 0 ? Math.round((dLoss/totalRounds)*100) : 0}%</div></div>
            <div><div className="text-[10px] font-bold text-gray-500">โบนัสชนะ</div><div className="text-lg font-black text-orange-500">{bWins} รายการ</div></div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 shadow-sm overflow-hidden">
        <div className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-4 flex justify-between">
           <span>👤 ความแม่นยำเซียน</span>
           <span className="text-green-500 font-medium normal-case">*(กรองคนพาตายแล้ว)</span>
        </div>
        {tipsterStats.length === 0 ? (
          <div className="text-center py-4 text-xs font-bold text-gray-400">ยังไม่มีข้อมูลเซียน</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] text-gray-500 uppercase">
                  <th className="pb-3">เซียน</th>
                  <th className="pb-3 text-center">เข้า</th>
                  <th className="pb-3 text-center">แม่นยำ%</th>
                  <th className="pb-3 text-right">กำไรทิพย์</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {tipsterStats.map((t, i) => (
                  <tr key={i}>
                    <td className="py-2.5 font-bold flex items-center gap-2">
                      <span className="text-gray-400 text-xs">{i+1}.</span> {t.name}
                    </td>
                    <td className="py-2.5 text-center font-black">{t.wins}/{t.games}</td>
                    <td className="py-2.5 text-center">
                      <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${t.wr > 60 ? 'bg-green-100 text-green-600' : t.wr >= 50 ? 'bg-yellow-100 text-yellow-600' : 'bg-red-100 text-red-600'}`}>
                        {t.wr.toFixed(0)}%
                      </span>
                    </td>
                    <td className={`py-2.5 text-right font-black ${t.net >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {t.net >= 0 ? '+' : ''}฿{Math.abs(t.net).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}