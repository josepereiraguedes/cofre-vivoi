import { useState, useEffect } from 'react';
import { CycleHistoryPoint, PotBalances } from '../types';
import { formatBRL } from '../utils/format';
import { simulateInvestmentGrowth } from '../utils/finance';

interface ProgressChartsProps {
  history: CycleHistoryPoint[];
  balances: PotBalances;
  estimatedInvestmentContribution: number;
  yieldPct: number;
  cadenceLabel: string;
}

export function ProgressCharts({
  history,
  balances,
  estimatedInvestmentContribution,
  yieldPct,
  cadenceLabel,
}: ProgressChartsProps) {
  const visibleHistory = history.slice(-6);
  const [hoveredCycleIndex, setHoveredCycleIndex] = useState<number | null>(
    visibleHistory.length > 0 ? visibleHistory.length - 1 : null
  );
  const [simCycles, setSimCycles] = useState<number>(12);

  useEffect(() => {
    if (visibleHistory.length === 0) {
      setHoveredCycleIndex(null);
    } else {
      setHoveredCycleIndex(visibleHistory.length - 1);
    }
  }, [visibleHistory.length]);

  const maxEarned = Math.max(
    ...visibleHistory.map((h) => h.earnedAmount),
    10
  );

  const totalPots = balances.donation + balances.investment + balances.spending;
  const segments = [
    {
      key: 'donation',
      label: 'Doação',
      value: balances.donation,
      color: '#E11D48',
    },
    {
      key: 'investment',
      label: 'Investimentos',
      value: balances.investment,
      color: '#0284C7',
    },
    {
      key: 'spending',
      label: 'Gastos Livres',
      value: balances.spending,
      color: '#D97706',
    },
  ];

  // SVG Donut geometry
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  // Compound growth simulation
  const contribution = Math.max(5, estimatedInvestmentContribution);
  const simulation = simulateInvestmentGrowth(
    balances.investment,
    contribution,
    yieldPct,
    simCycles
  );
  const maxSimValue = Math.max(...simulation.map((p) => p.withYield), 10);
  const minSimValue = Math.min(...simulation.map((p) => p.withoutYield), 0);
  const simRange = Math.max(maxSimValue - minSimValue, 1);

  const chartWidth = 520;
  const chartHeight = 180;
  const padX = 16;
  const padY = 16;

  const getPointX = (idx: number) =>
    padX + (idx / Math.max(simulation.length - 1, 1)) * (chartWidth - padX * 2);
  const getPointY = (val: number) =>
    chartHeight -
    padY -
    ((val - minSimValue) / simRange) * (chartHeight - padY * 2);

  const withYieldPath = simulation
    .map(
      (p, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${getPointX(idx).toFixed(1)} ${getPointY(
          p.withYield
        ).toFixed(1)}`
    )
    .join(' ');
  const withoutYieldPath = simulation
    .map(
      (p, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${getPointX(idx).toFixed(1)} ${getPointY(
          p.withoutYield
        ).toFixed(1)}`
    )
    .join(' ');

  const finalSim = simulation[simulation.length - 1];
  const bonusEarnedFromYield = finalSim
    ? Math.max(0, finalSim.withYield - finalSim.withoutYield)
    : 0;

  const activeCycle =
    hoveredCycleIndex !== null && visibleHistory[hoveredCycleIndex]
      ? visibleHistory[hoveredCycleIndex]
      : null;

  return (
    <section aria-labelledby="charts-heading" className="space-y-6">
      <div>
        <h2
          id="charts-heading"
          className="font-display text-2xl font-semibold text-slate-900"
        >
          Seus Gráficos de Progresso
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Veja quanto você ganhou em cada pagamento, como está dividido o seu dinheiro e quanto seus investimentos podem crescer.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Chart 1: Earnings & Task Completion Bar Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Quanto Você Ganhou por Pagamento
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Toque em uma barra para ver quanto foi para cada pote
              </p>
            </div>
            {activeCycle && (
              <div className="text-left sm:text-right">
                <div className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                  {activeCycle.label}: {formatBRL(activeCycle.earnedAmount)}
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  {activeCycle.completionRate}% das tarefas feitas
                </div>
              </div>
            )}
          </div>

          {visibleHistory.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Nenhum pagamento fechado ainda. Quando os pais fecharem o primeiro pagamento, o gráfico aparece aqui!
            </div>
          ) : (
            <div className="mt-6">
              <div className="grid grid-cols-6 gap-3 items-end h-48 pt-4">
                {visibleHistory.map((item, idx) => {
                  const totalHeightPct = Math.max(
                    12,
                    Math.round((item.earnedAmount / maxEarned) * 100)
                  );
                  const donPct =
                    item.earnedAmount > 0
                      ? (item.donationAdded / item.earnedAmount) * 100
                      : 0;
                  const invPct =
                    item.earnedAmount > 0
                      ? (item.investmentAdded / item.earnedAmount) * 100
                      : 0;
                  const spendPct = Math.max(0, 100 - donPct - invPct);
                  const isFocused = hoveredCycleIndex === idx;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setHoveredCycleIndex(idx)}
                      onFocus={() => setHoveredCycleIndex(idx)}
                      onClick={() => setHoveredCycleIndex(idx)}
                      className="group flex flex-col items-center h-full justify-end focus-visible:outline-none"
                    >
                      <span className="font-mono text-[11px] font-medium text-slate-600 mb-1.5 tabular-nums">
                        {item.completionRate}%
                      </span>
                      <div
                        className={`w-full max-w-[44px] rounded-t-xl overflow-hidden flex flex-col-reverse transition-transform duration-150 ${
                          isFocused
                            ? 'ring-2 ring-slate-900 ring-offset-2 scale-[1.03]'
                            : 'opacity-90 group-hover:opacity-100'
                        }`}
                        style={{ height: `${totalHeightPct}%` }}
                      >
                        <div
                          className="w-full bg-amber-500"
                          style={{ height: `${spendPct}%` }}
                          title={`Gastos Livres: ${formatBRL(item.spendingAdded)}`}
                        />
                        <div
                          className="w-full bg-sky-600"
                          style={{ height: `${invPct}%` }}
                          title={`Investimentos: ${formatBRL(item.investmentAdded)}`}
                        />
                        <div
                          className="w-full bg-rose-500"
                          style={{ height: `${donPct}%` }}
                          title={`Doação: ${formatBRL(item.donationAdded)}`}
                        />
                      </div>
                      <span
                        className={`mt-2.5 text-xs font-medium whitespace-nowrap ${
                          isFocused ? 'text-slate-900 font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {activeCycle && (
                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 tabular-nums">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" aria-hidden="true" />
                    <span>Doação: {formatBRL(activeCycle.donationAdded)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm bg-sky-600 inline-block" aria-hidden="true" />
                    <span>Investimentos: {formatBRL(activeCycle.investmentAdded)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" aria-hidden="true" />
                    <span>Gastos Livres: {formatBRL(activeCycle.spendingAdded)}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Chart 2: 3-Pot Donut Balance Chart */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Como Seu Cofre Está Dividido
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Quanto do seu dinheiro está em cada pote hoje
            </p>
          </div>

          <div className="my-5 flex items-center justify-center">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg
                viewBox="0 0 160 160"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label="Gráfico de distribuição dos 3 potes"
              >
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="18"
                />
                {totalPots > 0 &&
                  segments.map((seg) => {
                    const pct = seg.value / totalPots;
                    const strokeLength = pct * circumference;
                    const dashArray = `${strokeLength} ${circumference}`;
                    const dashOffset = -cumulativeOffset;
                    cumulativeOffset += strokeLength;
                    return (
                      <circle
                        key={seg.key}
                        cx="80"
                        cy="80"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="18"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="butt"
                      />
                    );
                  })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                <span className="text-[11px] font-medium text-slate-500">
                  Total guardado
                </span>
                <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
                  {formatBRL(totalPots)}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-slate-100">
            {segments.map((seg) => {
              const pct =
                totalPots > 0 ? Math.round((seg.value / totalPots) * 100) : 0;
              return (
                <div
                  key={seg.key}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: seg.color }}
                      aria-hidden="true"
                    />
                    <span className="text-slate-700 font-medium">{seg.label}</span>
                  </div>
                  <div className="font-mono text-slate-900 tabular-nums">
                    {formatBRL(seg.value)}
                    <span className="text-slate-400 ml-1.5 text-xs">({pct}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Chart 3: Interactive Future Savings Simulator (Kid-friendly) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Veja Seus Investimentos Crescerem
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Mexa na barra abaixo para descobrir quanto você pode juntar no pote de Investimentos se continuar guardando.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <label
                  htmlFor="sim-cycles-range"
                  className="font-medium text-slate-700"
                >
                  Se eu guardar por:
                </label>
                <span className="font-mono font-semibold text-sky-700 tabular-nums">
                  {simCycles} {cadenceLabel}
                </span>
              </div>
              <input
                id="sim-cycles-range"
                type="range"
                min={2}
                max={24}
                step={1}
                value={simCycles}
                onChange={(e) => setSimCycles(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer h-2 bg-slate-100 rounded-lg"
              />
              <div className="flex justify-between text-xs text-slate-400 mt-1 tabular-nums">
                <span>2 {cadenceLabel}</span>
                <span>12 {cadenceLabel}</span>
                <span>24 {cadenceLabel}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <div className="text-xs text-slate-500">Você terá guardado</div>
                <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-0.5">
                  {formatBRL(finalSim?.withYield ?? 0)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Ganho extra sem gastar</div>
                <div className="font-mono text-xl font-semibold text-emerald-700 tabular-nums mt-0.5">
                  +{formatBRL(bonusEarnedFromYield)}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-2 text-xs text-slate-600">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-sky-600 inline-block" aria-hidden="true" />
                    Com bônus de rendimento (+{yieldPct}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-slate-400 border-b border-dashed inline-block" aria-hidden="true" />
                    Sem rendimento
                  </span>
                </div>
                <span className="font-mono tabular-nums text-slate-500">
                  +{formatBRL(contribution)}/pagamento
                </span>
              </div>

              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full h-44 overflow-visible"
                role="img"
                aria-label="Simulação de crescimento do pote de investimentos"
              >
                <line
                  x1={padX}
                  y1={chartHeight - padY}
                  x2={chartWidth - padX}
                  y2={chartHeight - padY}
                  stroke="#CBD5E1"
                  strokeWidth="1"
                />
                <path
                  d={withoutYieldPath}
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth="2.5"
                  strokeDasharray="6 5"
                />
                <path
                  d={withYieldPath}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                {finalSim && (
                  <circle
                    cx={getPointX(simulation.length - 1)}
                    cy={getPointY(finalSim.withYield)}
                    r="5.5"
                    fill="#0284C7"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                )}
              </svg>

              <div className="flex items-center justify-between text-xs text-slate-500 mt-1 font-mono tabular-nums">
                <span>Hoje: {formatBRL(balances.investment)}</span>
                <span>
                  Em {simCycles} {cadenceLabel}: {formatBRL(finalSim?.withYield ?? 0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
