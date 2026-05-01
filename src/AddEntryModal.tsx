import React, { useState, useEffect, useRef } from 'react';
import { usePortfolioStore, todayStr } from './store';

interface AddEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AddEntryModal({ isOpen, onClose }: AddEntryModalProps) {
  const { state, store } = usePortfolioStore();
  const [tab, setTab] = useState<'daily' | 'bonus'>('daily');
  
  // ── DAILY FORM STATE ──
  const [date, setDate] = useState(todayStr());
  const [strategy, setStrategy] = useState('');
  const [experts, setExperts] = useState<string[]>([]);
  const [blamedExperts, setBlamedExperts] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [pairCount, setPairCount] = useState<number>(4);
  const [isOtherPair, setIsOtherPair] = useState(false);
  const [otherPairCount, setOtherPairCount] = useState<string>('');
  const [result, setResult] = useState<'Win' | 'Loss'>('Win');
  const [amount, setAmount] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // ── BONUS FORM STATE ──
  const [bParentDate, setBParentDate] = useState(
    new Date(Date.now() - 86400000).toISOString().split('T')[0]
  );
  const [bExperts, setBExperts] = useState<string[]>([]);
  const [bBlamedExperts, setBBlamedExperts] = useState<string[]>([]);
  const [bTagInput, setBTagInput] = useState('');
  const [bPairCount, setBPairCount] = useState<number>(12);
  const [bResult, setBResult] = useState<'Win' | 'Loss'>('Win');
  const [bAmount, setBAmount] = useState<string>('');

  const scrollRef = useRef<HTMLDivElement>(null);

  // 🌟 ฟังก์ชันแปลงวันที่ ISO เป็นภาษาไทย
  const formatDateThai = (dateString: string) => {
    if (!dateString) return 'เลือกวันที่';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString('th-TH', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setDate(todayStr());
      setStrategy('');
      setExperts([]);
      setBlamedExperts([]);
      setTagInput('');
      setPairCount(4);
      setIsOtherPair(false);
      setOtherPairCount('');
      setResult('Win');
      setAmount('');
      setErrorMsg(null);
      
      setBParentDate(new Date(Date.now() - 86400000).toISOString().split('T')[0]);
      setBExperts([]);
      setBBlamedExperts([]);
      setBTagInput('');
      setBPairCount(12);
      setBResult('Win');
      setBAmount('');
      setTab('daily');
      
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
    } else {
      document.body.style.overflow = '';
    }
  }, [isOpen]);

  const handleAddExpert = (val: string, isBonus = false) => {
    const clean = val.trim();
    if (!clean) return;
    if (isBonus) {
      if (!bExperts.includes(clean)) setBExperts([...bExperts, clean]);
      setBTagInput('');
    } else {
      if (!experts.includes(clean)) setExperts([...experts, clean]);
      setTagInput('');
    }
  };

  const handleRemoveExpert = (idx: number, isBonus = false) => {
    if (isBonus) {
      const expToRemove = bExperts[idx];
      setBExperts(bExperts.filter((_, i) => i !== idx));
      setBBlamedExperts(bBlamedExperts.filter(e => e !== expToRemove));
    } else {
      const expToRemove = experts[idx];
      setExperts(experts.filter((_, i) => i !== idx));
      setBlamedExperts(blamedExperts.filter(e => e !== expToRemove));
    }
  };

  const onTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, isBonus = false) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddExpert(isBonus ? bTagInput : tagInput, isBonus);
    } else if (e.key === 'Backspace' && !(isBonus ? bTagInput : tagInput)) {
      if (isBonus && bExperts.length > 0) {
        handleRemoveExpert(bExperts.length - 1, true);
      } else if (!isBonus && experts.length > 0) {
        handleRemoveExpert(experts.length - 1, false);
      }
    }
  };

  const toggleBlamedExpert = (exp: string, isBonus = false) => {
    if (isBonus) {
      if (bBlamedExperts.includes(exp)) setBBlamedExperts(bBlamedExperts.filter(e => e !== exp));
      else setBBlamedExperts([...bBlamedExperts, exp]);
    } else {
      if (blamedExperts.includes(exp)) setBlamedExperts(blamedExperts.filter(e => e !== exp));
      else setBlamedExperts([...blamedExperts, exp]);
    }
  };

  const onSubmitDaily = () => {
    setErrorMsg(null);
    if (!date) return setErrorMsg('กรุณาเลือกวันที่');
    if (!strategy.trim()) return setErrorMsg('กรุณาระบุกลยุทธ์');
    
    let finalPairs = pairCount;
    if (isOtherPair) {
      finalPairs = parseInt(otherPairCount);
      if (isNaN(finalPairs) || finalPairs <= 0) return setErrorMsg('กรุณาระบุจำนวนคู่บอล');
    }
    
    const profit = parseFloat(amount);
    if (isNaN(profit) || profit <= 0) return setErrorMsg('กรุณาระบุจำนวนเงินที่มากกว่า 0');

    const finalExperts = [...experts];
    if (tagInput.trim() && !finalExperts.includes(tagInput.trim())) {
        finalExperts.push(tagInput.trim());
    }

    const res = store.addDailyBet({
      date,
      strategy: strategy.trim(),
      experts: finalExperts,
      blamed_experts: result === 'Loss' ? blamedExperts : [],
      pair_count: finalPairs,
      result,
      net_profit: profit
    });

    if (!res.ok) {
      setErrorMsg(res.error === 'QUOTA_EXHAUSTED' ? 'โควต้าหมดแล้ว' : res.error === 'DUPLICATE_DATE' ? 'มีรายการวันนี้แล้ว' : 'เกิดข้อผิดพลาด');
      return;
    }

    onClose();
  };

  const onSubmitBonus = () => {
    setErrorMsg(null);
    if (!bParentDate) return setErrorMsg('กรุณาเลือกวันที่ชนะอ้างอิง');
    const profit = parseFloat(bAmount);
    if (isNaN(profit) || profit <= 0) return setErrorMsg('กรุณาระบุจำนวนเงินที่มากกว่า 0');

    const finalExperts = [...bExperts];
    if (bTagInput.trim() && !finalExperts.includes(bTagInput.trim())) {
        finalExperts.push(bTagInput.trim());
    }

    const res = store.addBonusBet({
      parent_date: bParentDate,
      experts: finalExperts,
      blamed_experts: bResult === 'Loss' ? bBlamedExperts : [],
      pair_count: bPairCount,
      result: bResult,
      net_profit: profit
    });

    if (!res.ok) {
      setErrorMsg(res.error === 'NO_BONUS_RIGHT' ? 'ไม่มีสิทธิ์โบนัส' : res.error === 'PARENT_LOST' ? 'รอบอ้างอิงเป็นผลแพ้' : 'เกิดข้อผิดพลาด');
      return;
    }
    onClose();
  };

  if (!isOpen) return null;

  const currentQuota = state.settings.monthly_quota;
  const isDailyReady = date && strategy && (isOtherPair ? otherPairCount : true) && amount;
  const isBonusReady = bParentDate && bAmount;

  return (
    <>
      <div className="fixed inset-0 z-[300] bg-black/50 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      <div 
        className="fixed bottom-0 left-0 right-0 z-[301] bg-white dark:bg-[#1C1C1E] rounded-t-3xl shadow-2xl flex flex-col max-h-[90vh] transition-transform"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex justify-center pt-3 pb-2 flex-shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-gray-300 dark:bg-gray-600"></div>
        </div>

        <div className="flex items-center justify-between px-5 pb-3 flex-shrink-0">
          <div>
            <h3 className="text-xl font-extrabold text-gray-900 dark:text-white">บันทึกข้อมูล</h3>
            <div className="mt-1">
               {tab === 'daily' ? (
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${currentQuota > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {currentQuota > 0 ? `🎟️ โควต้าเหลือ ${currentQuota} รอบ` : '🔒 โควต้าหมด'}
                  </span>
               ) : (
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${state.settings.bonus_rights > 0 ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'}`}>
                    {state.settings.bonus_rights > 0 ? `⭐ มีสิทธิ์โบนัส ${state.settings.bonus_rights} ครั้ง` : '🔒 ไม่มีสิทธิ์โบนัส'}
                  </span>
               )}
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 flex items-center justify-center font-bold">✕</button>
        </div>

        <div className="mx-5 mb-2 flex-shrink-0">
          <div className="bg-gray-100 dark:bg-gray-800 p-1 rounded-xl flex">
            <button 
              onClick={() => setTab('daily')} 
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${tab === 'daily' ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500'}`}
            >
              📅 รายการหลัก
            </button>
            <button 
              onClick={() => setTab('bonus')} 
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${tab === 'bonus' ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500'}`}
            >
              ⭐ โบนัส
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="overflow-y-auto px-5 pb-6 space-y-5 flex-1">
          {errorMsg && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-2">
              ⚠️ {errorMsg}
            </div>
          )}

          {tab === 'daily' ? (
            <div className="space-y-5 animate-fade-in">
              {/* 🌟 วันที่รูปแบบใหม่ */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">📅 วันที่</label>
                <div className="relative">
                  {/* กล่องนี้สำหรับกด เพื่อเรียกปฏิทินของมือถือ (โปร่งใส) */}
                  <input 
                    type="date" 
                    value={date} 
                    onChange={e => setDate(e.target.value)} 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                  />
                  {/* กล่องที่มองเห็นได้ จะแสดงภาษาไทยสวยๆ */}
                  <div className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-gray-900 dark:text-white flex items-center justify-between">
                    <span className="font-bold text-blue-600 dark:text-blue-400">{formatDateThai(date)}</span>
                    <span className="text-gray-400">▼</span>
                  </div>
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">🎯 กลยุทธ์</label>
                <input type="text" value={strategy} onChange={e => setStrategy(e.target.value)} placeholder="เช่น Asian HDP, 1X2" className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-gray-900 dark:text-white outline-none focus:border-blue-500" />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">👤 เซียน / ทิปสเตอร์ (กด Enter เพื่อเพิ่ม)</label>
                <div className="min-h-[50px] bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-2 flex flex-wrap gap-2 items-center focus-within:border-blue-500">
                  {experts.map((exp, i) => (
                    <span key={i} className="bg-blue-500 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1">
                      {exp} <button onClick={() => handleRemoveExpert(i)} className="opacity-70 hover:opacity-100">✕</button>
                    </span>
                  ))}
                  <input type="text" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={(e) => onTagKeyDown(e, false)} placeholder={experts.length === 0 ? "พิมพ์ชื่อเซียน" : ""} className="flex-1 min-w-[80px] bg-transparent outline-none text-sm dark:text-white" />
                </div>
              </div>

              <div>
                 <label className="block text-xs font-bold text-gray-500 uppercase mb-2">⚽ จำนวนคู่บอล</label>
                 <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl gap-1">
                   <button onClick={() => { setIsOtherPair(false); setPairCount(4); }} className={`flex-1 py-2 rounded-lg font-bold text-sm ${!isOtherPair && pairCount === 4 ? 'bg-white dark:bg-gray-700 shadow-sm text-blue-500' : 'text-gray-500'}`}>4 คู่</button>
                   <button onClick={() => { setIsOtherPair(false); setPairCount(5); }} className={`flex-1 py-2 rounded-lg font-bold text-sm ${!isOtherPair && pairCount === 5 ? 'bg-white dark:bg-gray-700 shadow-sm text-blue-500' : 'text-gray-500'}`}>5 คู่</button>
                   <button onClick={() => setIsOtherPair(true)} className={`flex-1 py-2 rounded-lg font-bold text-sm ${isOtherPair ? 'bg-white dark:bg-gray-700 shadow-sm text-blue-500' : 'text-gray-500'}`}>อื่นๆ</button>
                 </div>
                 {isOtherPair && (
                   <div className="mt-3">
                     <input type="number" value={otherPairCount} onChange={e => setOtherPairCount(e.target.value)} placeholder="ระบุจำนวนคู่" className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 outline-none focus:border-orange-500 dark:text-white" />
                     <p className="text-orange-500 text-xs mt-2 font-bold">⚠️ แนะนำ 4 หรือ 5 คู่เท่านั้น</p>
                   </div>
                 )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">🏆 ผลการแข่งขัน</label>
                <div className="flex gap-2">
                  <button onClick={() => setResult('Win')} className={`flex-1 py-3 rounded-xl font-bold border-2 flex items-center justify-center gap-2 transition-colors ${result === 'Win' ? 'bg-green-100 dark:bg-green-900/30 border-green-500 text-green-600 dark:text-green-400' : 'border-gray-200 dark:border-gray-700 text-gray-500 bg-gray-50 dark:bg-gray-800'}`}>🏆 ชนะ</button>
                  <button onClick={() => setResult('Loss')} className={`flex-1 py-3 rounded-xl font-bold border-2 flex items-center justify-center gap-2 transition-colors ${result === 'Loss' ? 'bg-red-100 dark:bg-red-900/30 border-red-500 text-red-600 dark:text-red-400' : 'border-gray-200 dark:border-gray-700 text-gray-500 bg-gray-50 dark:bg-gray-800'}`}>❌ แพ้</button>
                </div>
              </div>

              {result === 'Loss' && experts.length > 0 && (
                 <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 p-4 rounded-xl mt-3 animate-fade-in">
                   <label className="block text-xs font-bold text-red-600 dark:text-red-400 uppercase mb-2">
                     💀 ระบุเซียนที่พาตาย (แพะรับบาป)
                   </label>
                   <div className="flex flex-wrap gap-2">
                     {experts.map(exp => {
                       const isBlamed = blamedExperts.includes(exp);
                       return (
                         <button
                           key={exp}
                           onClick={() => toggleBlamedExpert(exp, false)}
                           className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${isBlamed ? 'bg-red-500 text-white shadow-md shadow-red-500/30' : 'bg-white dark:bg-gray-800 text-gray-500 border border-gray-200 dark:border-gray-700'}`}
                         >
                           {isBlamed ? '❌ ' : ''}{exp}
                         </button>
                       )
                     })}
                   </div>
                   <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-2">
                     *คนที่<span className="text-green-500 font-bold">ไม่ได้ถูกติ๊ก</span> จะได้สถิติ "ชนะ" ในประวัติส่วนตัว เพื่อความยุติธรรม!<br/>
                     (ถ้าไม่ติ๊กใครเลย จะถือว่าพาตายทุกคน)
                   </p>
                 </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2 flex justify-between">
                  <span>💰 จำนวนเงิน (฿)</span>
                  {amount && <span className={result === 'Win' ? 'text-green-500' : 'text-red-500'}>{result === 'Win' ? '+' : '-'}฿{amount}</span>}
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-lg">฿</span>
                  <input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl pl-10 pr-4 py-3 text-2xl font-black text-gray-900 dark:text-white outline-none focus:border-blue-500" />
                </div>
                <p className="text-xs text-gray-500 mt-2">ป้อนค่าเป็นบวกเสมอ ระบบจะหักลบตามผลแพ้ชนะ</p>
              </div>

              <button 
                onClick={onSubmitDaily}
                disabled={!isDailyReady}
                className={`w-full py-4 rounded-xl font-extrabold text-white text-lg transition-all ${!isDailyReady ? 'bg-gray-300 dark:bg-gray-700 cursor-not-allowed' : result === 'Win' ? 'bg-green-500 active:scale-95 shadow-lg shadow-green-500/30' : 'bg-red-500 active:scale-95 shadow-lg shadow-red-500/30'}`}
              >
                บันทึกรายการ
              </button>
            </div>
          ) : (
            <div className="space-y-5 animate-fade-in">
               <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 text-orange-600 dark:text-orange-400 p-3 rounded-xl text-sm flex gap-2">
                 <span>⭐</span> โบนัสเล่นได้เมื่อมีสิทธิ์จากการชนะรอบหลัก
               </div>

               {/* 🌟 วันที่รูปแบบใหม่ (โบนัส) */}
               <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">📅 วันที่ชนะอ้างอิง</label>
                <div className="relative">
                  <input 
                    type="date" 
                    value={bParentDate} 
                    onChange={e => setBParentDate(e.target.value)} 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                  />
                  <div className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-gray-900 dark:text-white flex items-center justify-between">
                    <span className="font-bold text-blue-600 dark:text-blue-400">{formatDateThai(bParentDate)}</span>
                    <span className="text-gray-400">▼</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">👤 เซียน / ทิปสเตอร์</label>
                <div className="min-h-[50px] bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-2 flex flex-wrap gap-2 items-center focus-within:border-blue-500">
                  {bExperts.map((exp, i) => (
                    <span key={i} className="bg-blue-500 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1">
                      {exp} <button onClick={() => handleRemoveExpert(i, true)} className="opacity-70 hover:opacity-100">✕</button>
                    </span>
                  ))}
                  <input type="text" value={bTagInput} onChange={e => setBTagInput(e.target.value)} onKeyDown={(e) => onTagKeyDown(e, true)} placeholder={bExperts.length === 0 ? "พิมพ์ชื่อเซียน" : ""} className="flex-1 min-w-[80px] bg-transparent outline-none text-sm dark:text-white" />
                </div>
              </div>

              <div>
                 <label className="block text-xs font-bold text-gray-500 uppercase mb-2">⚽ จำนวนคู่บอล (สูงสุด 12)</label>
                 <div className="flex items-center gap-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-3 rounded-xl">
                   <button onClick={() => setBPairCount(Math.max(1, bPairCount - 1))} className="w-10 h-10 rounded-full bg-white dark:bg-gray-700 shadow flex items-center justify-center font-bold text-xl active:scale-95 text-blue-500">-</button>
                   <div className="flex-1 text-center text-3xl font-black">{bPairCount}</div>
                   <button onClick={() => setBPairCount(Math.min(12, bPairCount + 1))} className="w-10 h-10 rounded-full bg-white dark:bg-gray-700 shadow flex items-center justify-center font-bold text-xl active:scale-95 text-blue-500">+</button>
                 </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">🏆 ผลการแข่งขัน</label>
                <div className="flex gap-2">
                  <button onClick={() => setBResult('Win')} className={`flex-1 py-3 rounded-xl font-bold border-2 flex items-center justify-center gap-2 transition-colors ${bResult === 'Win' ? 'bg-green-100 dark:bg-green-900/30 border-green-500 text-green-600 dark:text-green-400' : 'border-gray-200 dark:border-gray-700 text-gray-500 bg-gray-50 dark:bg-gray-800'}`}>🏆 ชนะ</button>
                  <button onClick={() => setBResult('Loss')} className={`flex-1 py-3 rounded-xl font-bold border-2 flex items-center justify-center gap-2 transition-colors ${bResult === 'Loss' ? 'bg-red-100 dark:bg-red-900/30 border-red-500 text-red-600 dark:text-red-400' : 'border-gray-200 dark:border-gray-700 text-gray-500 bg-gray-50 dark:bg-gray-800'}`}>❌ แพ้</button>
                </div>
              </div>

              {bResult === 'Loss' && bExperts.length > 0 && (
                 <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 p-4 rounded-xl mt-3 animate-fade-in">
                   <label className="block text-xs font-bold text-red-600 dark:text-red-400 uppercase mb-2">
                     💀 ระบุเซียนที่พาตาย (แพะรับบาป)
                   </label>
                   <div className="flex flex-wrap gap-2">
                     {bExperts.map(exp => {
                       const isBlamed = bBlamedExperts.includes(exp);
                       return (
                         <button
                           key={exp}
                           onClick={() => toggleBlamedExpert(exp, true)}
                           className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${isBlamed ? 'bg-red-500 text-white shadow-md shadow-red-500/30' : 'bg-white dark:bg-gray-800 text-gray-500 border border-gray-200 dark:border-gray-700'}`}
                         >
                           {isBlamed ? '❌ ' : ''}{exp}
                         </button>
                       )
                     })}
                   </div>
                 </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-2 flex justify-between">
                  <span>💰 จำนวนเงิน (฿)</span>
                  {bAmount && <span className={bResult === 'Win' ? 'text-green-500' : 'text-red-500'}>{bResult === 'Win' ? '+' : '-'}฿{bAmount}</span>}
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-lg">฿</span>
                  <input type="number" step="0.01" value={bAmount} onChange={e => setBAmount(e.target.value)} placeholder="0.00" className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl pl-10 pr-4 py-3 text-2xl font-black text-gray-900 dark:text-white outline-none focus:border-blue-500" />
                </div>
              </div>

              <button 
                onClick={onSubmitBonus}
                disabled={!isBonusReady}
                className={`w-full py-4 rounded-xl font-extrabold text-white text-lg transition-all ${!isBonusReady ? 'bg-gray-300 dark:bg-gray-700 cursor-not-allowed' : 'bg-orange-500 active:scale-95 shadow-lg shadow-orange-500/30'}`}
              >
                บันทึกโบนัส
              </button>
            </div>
          )}

        </div>
      </div>
    </>
  );
}