import React from 'react';
import { usePortfolioStore, PORTFOLIO_CONFIG, type PortfolioType } from './store';

export default function Settings() {
  const { state, store } = usePortfolioStore();
  const totalEntries = state.daily_bets.length + state.bonus_bets.length;

  const handleSetPortfolio = (port: PortfolioType) => {
    if (window.confirm(`คุณต้องการเปลี่ยนพอร์ตเป็น ฿${port} ใช่หรือไม่?\nโควต้าของคุณจะถูกรีเซ็ตเป็น ${PORTFOLIO_CONFIG[port].base_quota} รอบ`)) {
      store.setPortfolio(port);
      alert('เปลี่ยนพอร์ตสำเร็จ!');
    }
  };

  const handleMonthlyReset = () => {
    const extra = Math.max(0, state.settings.monthly_quota - PORTFOLIO_CONFIG[state.settings.current_portfolio].base_quota);
    const msg = extra > 0 
      ? `โควต้าส่วนเกิน ${extra} รอบ จะถูกแปลงเป็นกำไรสะสม\nและโควต้าจะถูกรีเซ็ตเป็นค่าเริ่มต้น`
      : `โควต้าจะถูกรีเซ็ตเป็นค่าเริ่มต้น`;
      
    if (window.confirm(`ยืนยันการรีเซ็ตรายเดือน?\n\n${msg}`)) {
      store.monthlyReset();
      alert('รีเซ็ตโควต้ารายเดือนเรียบร้อยแล้ว');
    }
  };

  const handleClearAll = () => {
    if (window.confirm('⚠️ คำเตือน: ข้อมูลและสถิติทั้งหมดจะถูกลบถาวร!\n\nคุณแน่ใจหรือไม่ว่าต้องการล้างข้อมูลทั้งหมด?')) {
      if (window.confirm('ยืนยันอีกครั้ง! คุณต้องการลบข้อมูลทั้งหมดจริงๆ ใช่ไหม?')) {
        store.clearAll();
        alert('ข้อมูลทั้งหมดถูกล้างเรียบร้อยแล้ว');
      }
    }
  };

  return (
    <div className="px-4 pt-4 pb-6 space-y-6 animate-fade-in">
      <h2 className="text-xl font-extrabold mb-4">ตั้งค่า</h2>

      {/* Portfolio Selection */}
      <div className="space-y-2">
        <div className="text-[12px] font-bold text-gray-400 uppercase tracking-widest px-1">พอร์ตลงทุน</div>
        <div className="flex gap-3">
          {(Object.keys(PORTFOLIO_CONFIG) as unknown as PortfolioType[]).map(p => {
            const isActive = state.settings.current_portfolio === Number(p);
            return (
              <button
                key={p}
                onClick={() => handleSetPortfolio(Number(p) as PortfolioType)}
                className={`flex-1 py-4 rounded-2xl text-sm font-bold border-2 transition-all active:scale-95 ${
                  isActive 
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600' 
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-500'
                }`}
              >
                ฿{p} พอร์ต<br/>
                <span className="text-[11px] opacity-70 font-semibold">{PORTFOLIO_CONFIG[Number(p) as PortfolioType].base_quota} รอบ/เดือน</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Monthly Reset */}
      <div className="space-y-2">
        <div className="text-[12px] font-bold text-gray-400 uppercase tracking-widest px-1">การดำเนินการรายเดือน</div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
          <div className="px-4 py-4">
            <div className="text-[15px] font-bold mb-1">รีเซ็ตรายเดือน</div>
            <div className="text-[13px] text-gray-500 dark:text-gray-400 leading-relaxed">
              คืนโควต้าเป็นค่าพื้นฐาน โดยไม่ล้างสถิติตลอดกาล โควต้าส่วนเกินจะถูกแปลงเป็นกำไร (1 รอบ = กำไร 1 หน่วย)
            </div>
          </div>
          <div className="px-4 pb-4">
            <button 
              onClick={handleMonthlyReset}
              className="w-full py-3.5 rounded-xl font-bold bg-blue-500 text-white shadow-lg shadow-blue-500/30 active:scale-95 transition-all"
            >
              🔄 รีเซ็ตโควต้ารายเดือน
            </button>
          </div>
        </div>
      </div>

      {/* Data Management */}
      <div className="space-y-2">
        <div className="text-[12px] font-bold text-gray-400 uppercase tracking-widest px-1">จัดการข้อมูล</div>
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden divide-y divide-gray-100 dark:divide-gray-700">
          <div className="flex items-center justify-between px-4 py-4">
            <div className="text-[15px] font-semibold">รายการทั้งหมดที่มี</div>
            <div className="text-[14px] font-bold text-gray-500">{totalEntries} รายการ</div>
          </div>
        </div>
        <button 
          onClick={handleClearAll}
          className="w-full mt-3 py-4 rounded-2xl font-bold bg-red-50 dark:bg-red-900/20 text-red-500 border border-red-200 dark:border-red-800/50 active:scale-95 transition-all"
        >
          ⚠️ ล้างข้อมูลทั้งหมด (Hard Reset)
        </button>
      </div>

      <div className="text-center text-xs text-gray-400 font-medium pt-4">
        พอร์ตกีฬา Pro · สร้างด้วย 💙 · v2.0
      </div>
    </div>
  );
}