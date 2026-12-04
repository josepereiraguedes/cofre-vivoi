export type Cadence = 'weekly' | 'monthly';

export type PotKey = 'donation' | 'investment' | 'spending';

export type ChoreCategory = 'organization' | 'study' | 'care' | 'family';

export type NavTab = 'overview' | 'chores' | 'pots' | 'goals' | 'history';

export interface PotAllocation {
  donation: number;
  investment: number;
  spending: number;
}

export interface PotBalances {
  donation: number;
  investment: number;
  spending: number;
}

export interface Chore {
  id: string;
  title: string;
  category: ChoreCategory;
  frequency: 'daily' | 'weekly' | 'monthly';
  valueBRL: number;
  completed: boolean;
  completedAt?: string;
}

export interface RewardGoal {
  id: string;
  title: string;
  description: string;
  pot: PotKey;
  targetAmount: number;
  redeemed: boolean;
  redeemedAt?: string;
  imageUrl?: string;
  iconKey: 'bike' | 'heart' | 'palette' | 'book' | 'gamepad' | 'gift';
}

export interface Transaction {
  id: string;
  date: string;
  type: 'allowance' | 'yield' | 'redeem' | 'bonus';
  title: string;
  details?: string;
  totalAmount: number;
  pot?: PotKey;
  split?: PotBalances;
  balanceAfter?: number;
  zeroedPot?: boolean;
}

export interface CycleHistoryPoint {
  id: string;
  label: string;
  closedAt: string;
  completionRate: number;
  earnedAmount: number;
  donationAdded: number;
  investmentAdded: number;
  spendingAdded: number;
  totalBalanceAfter: number;
}

export interface ChildProfile {
  name: string;
  age: number;
  avatarUrl: string;
}

export interface AppSettings {
  cadence: Cadence;
  autoCloseEnabled: boolean;
  nextClosingDate: string;
  minCompletionPct: number;
  investmentYieldPct: number;
  allocation: PotAllocation;
}

export interface SecuritySettings {
  pin: string;
  isDefaultPin: boolean;
  biometricEnabled: boolean;
  biometricCredentialId?: string;
}

export interface AppState {
  profile: ChildProfile;
  settings: AppSettings;
  security: SecuritySettings;
  balances: PotBalances;
  chores: Chore[];
  goals: RewardGoal[];
  history: CycleHistoryPoint[];
  transactions: Transaction[];
  cycleNumber: number;
}
