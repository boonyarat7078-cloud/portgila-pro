import React, { useState, useMemo } from 'react';
import { usePortfolioStore, type DailyBetEntry, type BonusBetEntry } from './store';

export default function History() {
  const { state, store } = usePortfolioStore();
  const [filter, setFilter] = useState<'all' | 'daily' | 'bonus' | 'win' | 'loss'>('all');
  const [search, setSearch] = useState('');

  // รวมและเรียงข้อมูลจากใหม่ไปเก่า
  const allEntries = useMemo(() => {
    const daily = state.daily_bets.map(b => ({ ...b, _type: 'daily', _date: b.date }));
    const bonus = state.bonus_bets.map(b => ({ ...b, _type: 'bonus', _date: b.played_date || b.parent_date }));
    return [...daily, ...bonus].sort((a, b) => b._date.localeCompare(a._date));
  }, [state.daily_bets, state.bonus_bets]);

  // คัดกรองข้อมูล
  const filteredEntries = useMemo(() => {
    return allEntries.filter(b => {
      // Filter by Tab
      if (filter === 'daily' && b._type !== 'daily') return false;
      if (filter === 'bonus' && b._type !== 'bonus') return false;
      if (filter === 'win' && b.result !== 'Win') return false;
      if (filter === 'loss' && b.result !== 'Loss') return false;
      
      // Filter by Search
      if (search) {
        const q = search.toLowerCase();
        const strat = ((b as DailyBetEntry).strategy || 'โบนัส').toLowerCase();
        const experts = (b.experts || []).join(' ').toLowerCase();
        const date = b._date.toLowerCase();
        if (!strat.includes(q) && !experts.includes(q) && !date.includes(q)) return false;
      }
      return true;
    });
  }, [allEntries, filter, search]);

  // สรุปยอด
  const summary = useMemo(() => {
    let profit = 0;
    let loss = 0;
    filteredEntries.forEach(b => {
      if (b.net_profit > 0 && b.result === 'Win') profit += b.net_profit;
      else loss += Math.abs(b.net_profit);
    });
    return { count: filteredEntries.length, profit, loss };
  }, [filteredEntries]);

  // จัดกลุ่มตามวันที่
  const groupedEntries = useMemo(() => {
    const groups: Record<string, typeof filteredEntries> = {};
    filteredEntries.forEach(b => {
      if (!groups[b._date]) groups[b._date] = [];
      groups[b._date].push(b);
    });
    return groups;
  }, [filteredEntries]);

  // ฟังก์ชันลบ
  const handleDelete = (id: string, type: 'daily' | 'bonus') => {
    if (window.confirm('คุณต้องการลบรายการนี้ใช่หรือไม่?\nสถิติทั้งหมดจะถูกคำนวณย้อนกลับอัตโนมัติ')) {
      store.deleteEntry(id, type);
    }
  };

  // ฟังก์ชัน Export CSV
  const handleExportCSV = () => {
    const BOM = '\uFEFF';
    const rows = ['ประเภท,วันที่,กลยุทธ์,เซียน,จำนวนคู่,ผล,กำไร/ขาดทุน(฿)'];
    
    [...allEntries].reverse().forEach(b => { // เก่าไปใหม่
      const type = b._type === 'daily' ? 'รายการหลัก' : 'โบนัส';
      const strat = b._type === 'daily' ? ((b as DailyBetEntry).strategy || '—') : 'โบนัส';
      const exp = (b.experts || []).join('|') || '—';
      const result = b.result === 'Win' ? 'ชนะ' : 'แพ้';
      const profit = b.result === 'Win' ? b.net_profit : -Math.abs(b.net_profit);
      rows.push(`${type},${b._date},"${strat}","${exp}",${b.pair_count || '—'},${result},${profit}`);
    });

    const blob = new Blob([BOM + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portgila_history_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="px-4 pt-4 pb-6 space-y-4 animate-fade-in">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-extrabold">ประวัติ</h2>
        <div className="text-xs font-bold text-gray-500 bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full">ใหม่สุดก่อน</div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-3 text-center shadow-sm">
          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">รายการ</div>
          <div className="text-lg font-black">{summary.count}</div>
        </div>
        <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-3 text-center shadow-sm">
          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">กำไรรวม</div>
          <div className="text-lg font-black text-green-500">฿{summary.profit.toLocaleString()}</div>
        </div>
        <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-3 text-center shadow-sm">
          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">ขาดทุนรวม</div>
          <div className="text-lg font-black text-red-500">฿{summary.loss.toLocaleString()}</div>
        </div>
      </div>

      {/* Search & Export */}
      <div className="flex gap-2">
        <input 
          type="text" 
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="ค้นหากลยุทธ์, เซียน, วันที่..." 
          className="flex-1 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 outline-none focus:border-blue-500 text-sm"
        />
        <button onClick={handleExportCSV} className="bg-blue-50 dark:bg-blue-900/20 text-blue-500 border border-blue-200 dark:border-blue-800 px-4 rounded-xl font-bold text-sm shadow-sm active:scale-95 transition-all">
          ⬇ CSV
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl overflow-x-auto hide-scrollbar">
        {[
          { id: 'all', label: 'ทั้งหมด' },
          { id: 'daily', label: 'รายวัน' },
          { id: 'bonus', label: 'โบนัส' },
          { id: 'win', label: 'ชนะ' },
          { id: 'loss', label: 'แพ้' }
        ].map(t => (
          <button 
            key={t.id} 
            onClick={() => setFilter(t.id as any)}
            className={`flex-1 min-w-[60px] py-2 text-xs font-bold rounded-lg transition-all ${filter === t.id ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl shadow-sm overflow-hidden">
        {Object.keys(groupedEntries).length === 0 ? (
           <div className="text-center py-12 text-gray-400">
             <div className="text-4xl mb-2 opacity-50">📋</div>
             <div className="text-sm font-bold">ไม่พบรายการ</div>
           </div>
        ) : (
          Object.entries(groupedEntries).map(([date, items]) => {
            const dayNet = items.reduce((acc, curr) => acc + (curr.result === 'Win' ? curr.net_profit : -Math.abs(curr.net_profit)), 0);
            return (
              <div key={date}>
                {/* Date Header */}
                <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-900/50 px-4 py-2 border-y border-gray-100 dark:border-gray-700">
                  <span className="text-xs font-bold text-gray-500">{new Date(date).toLocaleDateString('th-TH', { dateStyle: 'medium' })}</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${dayNet > 0 ? 'bg-green-100 text-green-600' : dayNet < 0 ? 'bg-red-100 text-red-600' : 'bg-gray-200 text-gray-600'}`}>
                    {dayNet > 0 ? '+' : ''}฿{Math.abs(dayNet).toLocaleString()}
                  </span>
                </div>
                
                {/* Items */}
                <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
                  {items.map(b => (
                    <div key={b.id} className="flex items-center gap-3 p-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0 ${b._type === 'bonus' ? 'bg-orange-100 dark:bg-orange-900/30' : b.result === 'Win' ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
                        {b._type === 'bonus' ? '⭐' : b.result === 'Win' ? '🏆' : '❌'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-sm truncate flex items-center gap-2">
                          {(b as DailyBetEntry).strategy || 'โบนัส'}
                          {b._type === 'bonus' && <span className="text-[9px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded">โบนัส</span>}
                        </div>
                        <div className="text-xs text-gray-500 truncate mt-0.5">
                          {b.pair_count} คู่ {b.experts?.length > 0 && `· ${b.experts.join(', ')}`}
                        </div>
                      </div>
                      <div className={`text-right font-black text-base ${b.result === 'Win' ? 'text-green-500' : 'text-red-500'}`}>
                        {b.result === 'Win' ? '+' : '-'}฿{Math.abs(b.net_profit).toLocaleString()}
                      </div>
                      <button onClick={() => handleDelete(b.id, b._type as any)} className="w-8 h-8 rounded-full text-red-400 hover:bg-red-50 flex items-center justify-center transition-colors">
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}