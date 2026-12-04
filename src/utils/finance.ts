import { AppSettings, Cadence, Chore, PotAllocation, PotBalances } from '../types';
import { roundCurrency } from './format';

export interface CycleSalaryPreview {
  totalMaxSalary: number;
  completedValue: number;
  completedCount: number;
  totalCount: number;
  completionRate: number;
  meetsMinimum: boolean;
  earnedSalary: number;
  split: PotBalances;
  investmentYield: number;
}

export function computeNextClosingDate(
  cadence: Cadence,
  fromDate: Date = new Date()
): string {
  const next = new Date(fromDate);
  if (cadence === 'weekly') {
    next.setDate(next.getDate() + 7);
  } else {
    next.setMonth(next.getMonth() + 1);
  }
  return next.toISOString();
}

export function splitAmountByAllocation(
  totalAmount: number,
  allocation: PotAllocation
): PotBalances {
  if (totalAmount <= 0) {
    return { donation: 0, investment: 0, spending: 0 };
  }
  const donation = roundCurrency((totalAmount * allocation.donation) / 100);
  const investment = roundCurrency((totalAmount * allocation.investment) / 100);
  const spending = roundCurrency(totalAmount - donation - investment);
  return {
    donation: Math.max(0, donation),
    investment: Math.max(0, investment),
    spending: Math.max(0, spending),
  };
}

export function calculateCyclePreview(
  chores: Chore[],
  settings: AppSettings,
  currentInvestmentBalance: number
): CycleSalaryPreview {
  const totalMaxSalary = roundCurrency(
    chores.reduce((sum, c) => sum + (Number(c.valueBRL) || 0), 0)
  );
  const completedChores = chores.filter((c) => c.completed);
  const completedValue = roundCurrency(
    completedChores.reduce((sum, c) => sum + (Number(c.valueBRL) || 0), 0)
  );

  const completionRate =
    totalMaxSalary > 0
      ? Math.round((completedValue / totalMaxSalary) * 100)
      : 0;

  const meetsMinimum =
    totalMaxSalary > 0 && completionRate >= settings.minCompletionPct;
  const earnedSalary = meetsMinimum ? completedValue : 0;

  const split = splitAmountByAllocation(earnedSalary, settings.allocation);
  const investmentYield = roundCurrency(
    (currentInvestmentBalance * settings.investmentYieldPct) / 100
  );

  return {
    totalMaxSalary,
    completedValue,
    completedCount: completedChores.length,
    totalCount: chores.length,
    completionRate,
    meetsMinimum,
    earnedSalary,
    split,
    investmentYield,
  };
}

export function simulateInvestmentGrowth(
  startingInvestment: number,
  contributionPerCycle: number,
  yieldPctPerCycle: number,
  cycles: number
): { cycle: number; withoutYield: number; withYield: number }[] {
  const points: { cycle: number; withoutYield: number; withYield: number }[] = [];
  let principalOnly = startingInvestment;
  let compounded = startingInvestment;

  points.push({
    cycle: 0,
    withoutYield: roundCurrency(principalOnly),
    withYield: roundCurrency(compounded),
  });

  for (let i = 1; i <= cycles; i++) {
    principalOnly = roundCurrency(principalOnly + contributionPerCycle);
    compounded = roundCurrency(
      compounded * (1 + yieldPctPerCycle / 100) + contributionPerCycle
    );
    points.push({
      cycle: i,
      withoutYield: principalOnly,
      withYield: compounded,
    });
  }

  return points;
}
