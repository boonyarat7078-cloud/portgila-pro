import { useState, useEffect } from 'react';

// ── §1. CONSTANTS & CONFIG ───────────────────────────────
export type Theme = 'light' | 'dark';
export type BetResult = 'Win' | 'Loss';
export type PortfolioType = 500 | 1000;

export const PORTFOLIO_CONFIG: Record<PortfolioType, { base_quota: number; label: string }> = {
  500: { base_quota: 4, label: 'พอร์ต 500' },
  1000: { base_quota: 2, label: 'พอร์ต 1000' },
};

export const QUOTA_RULES = {
  WIN_GAIN: 2,
  LOSS_COST: 1,
  BONUS_PAIRS: 12,
};

const STORE_KEY = 'portgila_v2';
export const VALID_PAIRS = [4, 5];

// ── §2. INTERFACES ───────────────────────────────────────
export interface DailyBetEntry {
  id: string;
  date: string;
  strategy?: string;
  experts: string[];
  blamed_experts?: string[]; // เพิ่มฟิลด์: เซียนที่พาตาย
  pair_count: number;
  result: BetResult;
  net_profit: number;
}

export interface BonusBetEntry {
  id: string;
  parent_date: string;
  played_date: string;
  experts: string[];
  blamed_experts?: string[]; // เพิ่มฟิลด์: เซียนที่พาตาย
  pair_count: number;
  result: BetResult;
  net_profit: number;
}

export interface Settings {
  current_portfolio: PortfolioType;
  monthly_quota: number;
  bonus_rights: number;
  current_month: string;
}

export interface LifetimeStats {
  total_profit: number;
  total_loss: number;
  total_games: number;
  win_count: number;
}

export interface MonthlySnapshot {
  month: string;
  ending_quota: number;
  base_quota: number;
  extra_quota: number;
  profit_converted: number;
  manual_reset?: boolean;
}

export interface AppState {
  theme: Theme;
  settings: Settings;
  daily_bets: DailyBetEntry[];
  bonus_bets: BonusBetEntry[];
  lifetime_stats: LifetimeStats;
  monthly_history: MonthlySnapshot[];
}

// ── §3. HELPER FUNCTIONS ─────────────────────────────────
export const todayStr = () => new Date().toISOString().split('T')[0];
export const currentMonth = () => new Date().toISOString().slice(0, 7);
export const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
export const baseQuota = (port: PortfolioType) => PORTFOLIO_CONFIG[port]?.base_quota ?? 4;
const extraQuota = (currentQ: number, port: PortfolioType) => Math.max(0, currentQ - baseQuota(port));

const applyQuotaRule = (currentQ: number, result: BetResult) =>
  result === 'Win' ? currentQ + QUOTA_RULES.WIN_GAIN : Math.max(0, currentQ - QUOTA_RULES.LOSS_COST);

const hasDailyOnDate = (dailyBets: DailyBetEntry[], date: string) => dailyBets.some(b => b.date === date);

// ── §4. HEALTH SCORE LOGIC ───────────────────────────────
export const calculateHealthScore = (stats: LifetimeStats) => {
  const { total_games, win_count, total_profit, total_loss } = stats;
  const winRate = total_games > 0 ? win_count / total_games : 0;
  const netProfit = total_profit - total_loss;

  let score = 0;
  if (total_games > 0) {
    const wrScore = Math.round(winRate * 60);
    const profUnit = netProfit > 0 ? Math.min(40, Math.round((netProfit / 5000) * 40)) : 0;
    score = Math.max(0, Math.min(100, wrScore + profUnit));
  }

  if (total_games === 0) return { status: 'Gray', message: 'รอเก็บสถิติ', score: 0, color: '#8E8E93', winRate: 0, netProfit: 0 };
  if (netProfit > 0 && winRate > 0.6) return { status: 'Green', message: 'พอร์ตยังไปต่อได้ดี', score, color: '#34C759', winRate, netProfit };
  if (netProfit > 0) return { status: 'Yellow', message: 'เฝ้าระวัง: ควรปรับปรุงสถิติ', score, color: '#FFCC00', winRate, netProfit };
  return { status: 'Red', message: 'ควรคัดเซียนใหม่', score, color: '#FF3B30', winRate, netProfit };
};

const createDefaultState = (): AppState => ({
  theme: 'light',
  settings: {
    current_portfolio: 500,
    monthly_quota: baseQuota(500),
    bonus_rights: 0,
    current_month: currentMonth(),
  },
  daily_bets: [],
  bonus_bets: [],
  lifetime_stats: { total_profit: 0, total_loss: 0, total_games: 0, win_count: 0 },
  monthly_history: [],
});

// ── §5. CORE STORE CLASS ─────────────────────────────────
class PortfolioStore {
  private _state: AppState;
  private _listeners: ((state: AppState) => void)[] = [];

  constructor() {
    this._state = this._load();
    this._checkMonthRollover();
  }

  private _load(): AppState {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return createDefaultState();
      const saved = JSON.parse(raw);
      const def = createDefaultState();
      return { ...def, ...saved, settings: { ...def.settings, ...saved.settings }, lifetime_stats: { ...def.lifetime_stats, ...saved.lifetime_stats } };
    } catch {
      return createDefaultState();
    }
  }

  private _save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(this._state)); } catch (e) {}
  }

  subscribe(fn: (state: AppState) => void) {
    this._listeners.push(fn);
    return () => { this._listeners = this._listeners.filter(l => l !== fn); };
  }

  private _notify() { this._listeners.forEach(fn => fn(this.state)); }
  private _commit() { this._save(); this._notify(); }

  get state(): AppState { return clone(this._state); }

  private _checkMonthRollover() {
    const s = this._state;
    const now = currentMonth();
    if (s.settings.current_month === now) return;

    const port = s.settings.current_portfolio;
    const base = baseQuota(port);
    const extra = extraQuota(s.settings.monthly_quota, port);

    if (extra > 0) s.lifetime_stats.total_profit += extra;

    s.settings.monthly_quota = base;
    s.settings.bonus_rights = 0;
    s.settings.current_month = now;
    this._commit();
  }

  toggleTheme() {
    this._state.theme = this._state.theme === 'light' ? 'dark' : 'light';
    this._commit();
  }

  setPortfolio(type: PortfolioType) {
    this._state.settings.current_portfolio = type;
    this._state.settings.monthly_quota = baseQuota(type);
    this._state.settings.bonus_rights = 0;
    this._commit();
  }

  monthlyReset() {
    const s = this._state;
    const port = s.settings.current_portfolio;
    const base = baseQuota(port);
    const extra = extraQuota(s.settings.monthly_quota, port);

    if (extra > 0) s.lifetime_stats.total_profit += extra;
    s.settings.monthly_quota = base;
    s.settings.bonus_rights = 0;
    s.settings.current_month = currentMonth();
    this._commit();
  }

  addDailyBet(payload: { date: string; strategy?: string; experts?: string[]; blamed_experts?: string[]; pair_count: number; result: BetResult; net_profit: number }) {
    const s = this._state;
    if (s.settings.monthly_quota <= 0) return { ok: false, error: 'โควต้ารายเดือนหมดแล้ว' };
    
    const absProfit = Math.abs(Number(payload.net_profit));
    const entry: DailyBetEntry = {
      id: uid(),
      date: payload.date,
      strategy: payload.strategy || '',
      experts: payload.experts || [],
      blamed_experts: payload.blamed_experts || [],
      pair_count: Number(payload.pair_count),
      result: payload.result,
      net_profit: payload.result === 'Win' ? absProfit : -absProfit,
    };

    s.daily_bets.push(entry);
    s.settings.monthly_quota = applyQuotaRule(s.settings.monthly_quota, payload.result);

    if (payload.result === 'Win') {
      s.settings.bonus_rights += 1;
      s.lifetime_stats.win_count++;
      s.lifetime_stats.total_profit += absProfit;
    } else {
      s.lifetime_stats.total_loss += absProfit;
    }
    s.lifetime_stats.total_games++;
    this._commit();
    return { ok: true };
  }

  addBonusBet(payload: { parent_date?: string; played_date?: string; experts?: string[]; blamed_experts?: string[]; pair_count?: number; result: BetResult; net_profit: number }) {
    const s = this._state;
    if (s.settings.bonus_rights <= 0) return { ok: false, error: 'ไม่มีสิทธิ์โบนัส' };

    const absProfit = Math.abs(Number(payload.net_profit));
    const entry: BonusBetEntry = {
      id: uid(),
      parent_date: payload.parent_date || todayStr(),
      played_date: payload.played_date || todayStr(),
      experts: payload.experts || [],
      blamed_experts: payload.blamed_experts || [],
      pair_count: payload.pair_count || 12,
      result: payload.result,
      net_profit: payload.result === 'Win' ? absProfit : -absProfit,
    };

    s.bonus_bets.push(entry);
    s.settings.bonus_rights = Math.max(0, s.settings.bonus_rights - 1);

    if (payload.result === 'Win') s.lifetime_stats.total_profit += absProfit;
    else s.lifetime_stats.total_loss += absProfit;
    
    s.lifetime_stats.total_games++;
    this._commit();
    return { ok: true };
  }

  deleteEntry(id: string, type: 'daily' | 'bonus' = 'daily') {
    const s = this._state;
    if (type === 'daily') {
      const entry = s.daily_bets.find(e => e.id === id);
      if (!entry) return { ok: false };
      const absP = Math.abs(entry.net_profit);
      s.lifetime_stats.total_games = Math.max(0, s.lifetime_stats.total_games - 1);
      if (entry.result === 'Win') {
        s.lifetime_stats.win_count = Math.max(0, s.lifetime_stats.win_count - 1);
        s.lifetime_stats.total_profit = Math.max(0, s.lifetime_stats.total_profit - absP);
        
        if (entry.date.startsWith(currentMonth())) {
           s.settings.monthly_quota = Math.max(0, s.settings.monthly_quota - QUOTA_RULES.WIN_GAIN);
        }
        s.settings.bonus_rights = Math.max(0, s.settings.bonus_rights - 1);
      } else {
        s.lifetime_stats.total_loss = Math.max(0, s.lifetime_stats.total_loss - absP);
        if (entry.date.startsWith(currentMonth())) {
           s.settings.monthly_quota += QUOTA_RULES.LOSS_COST;
        }
      }
      s.daily_bets = s.daily_bets.filter(e => e.id !== id);
    } else {
      const entry = s.bonus_bets.find(e => e.id === id);
      if (!entry) return { ok: false };
      const absP = Math.abs(entry.net_profit);
      s.lifetime_stats.total_games = Math.max(0, s.lifetime_stats.total_games - 1);
      if (entry.result === 'Win') {
          s.lifetime_stats.total_profit = Math.max(0, s.lifetime_stats.total_profit - absP);
          s.lifetime_stats.win_count = Math.max(0, s.lifetime_stats.win_count - 1);
      } else {
          s.lifetime_stats.total_loss = Math.max(0, s.lifetime_stats.total_loss - absP);
      }
      s.settings.bonus_rights += 1;
      s.bonus_bets = s.bonus_bets.filter(e => e.id !== id);
    }
    this._commit();
    return { ok: true };
  }

  clearAll() {
    this._state = createDefaultState();
    this._commit();
  }
}

export const storeInstance = new PortfolioStore();

// ── §6. REACT HOOK ───────────────────────────────────────
export function usePortfolioStore() {
  const [state, setState] = useState(storeInstance.state);

  useEffect(() => {
    const unsubscribe = storeInstance.subscribe((newState) => setState(newState));
    return () => unsubscribe();
  }, []);

  return { state, store: storeInstance };
}