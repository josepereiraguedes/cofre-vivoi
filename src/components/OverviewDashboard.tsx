import { ArrowRight, CheckCircle2, Clock, Lock, ShieldCheck, Target, Unlock } from 'lucide-react';
import { AppState, NavTab } from '../types';
import { calculateCyclePreview } from '../utils/finance';
import { formatBRL, formatDateOnly, formatShortDate } from '../utils/format';
import { ThreePotsStrip } from './ThreePotsStrip';
import { ProgressCharts } from './ProgressCharts';

interface OverviewDashboardProps {
  state: AppState;
  isParentUnlocked: boolean;
  onNavigate: (tab: NavTab) => void;
  onRequestParentUnlock: () => void;
}

export function OverviewDashboard({
  state,
  isParentUnlocked,
  onNavigate,
  onRequestParentUnlock,
}: OverviewDashboardProps) {
  const preview = calculateCyclePreview(
    state.chores,
    state.settings,
    state.balances.investment
  );
  const completedCount = state.chores.filter((c) => c.completed).length;
  const totalChores = state.chores.length;
  const pendingCount = totalChores - completedCount;
  const missingValue = Math.max(0, preview.totalMaxSalary - preview.completedValue);

  const totalAccumulated =
    state.balances.donation +
    state.balances.investment +
    state.balances.spending;

  const isWeekly = state.settings.cadence === 'weekly';
  const periodTitle = isWeekly
    ? `Semana ${state.cycleNumber}`
    : `Mês ${state.cycleNumber}`;
  const cadenceLabel = isWeekly ? 'semanas' : 'meses';

  const activeGoals = state.goals.filter((g) => !g.redeemed);
  const readyGoalsCount = activeGoals.filter(
    (g) => state.balances[g.pot] >= g.targetAmount
  ).length;

  return (
    <div className="space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                <img
                  src={state.profile.avatarUrl}
                  alt={`Retrato de ${state.profile.name}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {periodTitle}
                  {state.settings.autoCloseEnabled && (
                    <>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="tabular-nums">
                        Pagamento em {formatDateOnly(state.settings.nextClosingDate)}
                      </span>
                    </>
                  )}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight mt-0.5 text-balance">
                  Olá, {state.profile.name}!
                </h1>
              </div>
            </div>

            <div className="mt-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="text-sm text-slate-600">
                    {isWeekly
                      ? 'Quanto você já garantiu esta semana'
                      : 'Quanto você já garantiu neste mês'}
                  </span>
                  <div className="font-mono text-4xl font-semibold text-slate-900 tabular-nums mt-1">
                    {formatBRL(preview.earnedSalary)}
                    <span className="text-base font-normal text-slate-400 ml-2">
                      de {formatBRL(preview.totalMaxSalary)}
                    </span>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-sm font-semibold text-emerald-700 tabular-nums">
                    {preview.completionRate}% feito
                  </span>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {completedCount} de {totalChores} tarefas
                  </div>
                </div>
              </div>

              <div className="mt-4 relative">
                <div className="h-3.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      preview.meetsMinimum ? 'bg-emerald-600' : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.min(100, preview.completionRate)}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500 tabular-nums">
                  <span>
                    Mínimo para ganhar: {state.settings.minCompletionPct}%
                  </span>
                  <span>
                    {preview.meetsMinimum
                      ? 'Você já bateu o mínimo para receber!'
                      : `Falta ${Math.max(0, state.settings.minCompletionPct - preview.completionRate)}% para liberar`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-7 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-sm text-slate-700">
              {pendingCount === 0 ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Você completou todas as tarefas!</span>
                </>
              ) : (
                <>
                  <Clock className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
                  <span>
                    Faltam <strong>{pendingCount}</strong>{' '}
                    {pendingCount === 1 ? 'tarefa' : 'tarefas'} para ganhar mais{' '}
                    <strong className="font-mono tabular-nums">
                      {formatBRL(missingValue)}
                    </strong>.
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('chores')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <span>Ver tarefas</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right Hero Card */}
        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[300px]">
          <img
            src="/src/assets/images/three_jars_concept_1796245018096.jpg"
            alt="Três potes de vidro simbolizando Gastos Livres, Investimentos e Doação"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-slate-950/15"
          />

          <div className="absolute inset-0 p-6 sm:p-7 flex flex-col justify-between text-white">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/90">
                {isParentUnlocked ? (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                    Modo Pais · Edição liberada
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                    Modo Criança · Só acompanhamento
                  </>
                )}
              </span>

              {!isParentUnlocked && (
                <button
                  type="button"
                  onClick={onRequestParentUnlock}
                  className="text-xs font-medium text-white/95 underline underline-offset-4 hover:text-white whitespace-nowrap shrink-0"
                >
                  Entrar como Pai/Mãe
                </button>
              )}
            </div>

            <div>
              <p className="text-xs text-white/80">
                Seu dinheiro guardado agora
              </p>
              <div className="font-mono text-4xl font-semibold tabular-nums mt-1">
                {formatBRL(totalAccumulated)}
              </div>
              <p className="text-xs text-white/80 mt-2 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                <span>Somente os responsáveis podem confirmar tarefas ou mexer nos saldos.</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Pots Strip */}
      <ThreePotsStrip
        balances={state.balances}
        allocation={state.settings.allocation}
        yieldPct={state.settings.investmentYieldPct}
        goals={state.goals}
        onSelectPot={() => onNavigate('pots')}
      />

      {/* Goals Spotlight for Kid Motivation */}
      {activeGoals.length > 0 && (
        <section
          aria-labelledby="goals-preview-heading"
          className="bg-white rounded-2xl border border-slate-200 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2
                id="goals-preview-heading"
                className="font-display text-xl font-semibold text-slate-900"
              >
                Suas Metas e Recompensas
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {readyGoalsCount > 0
                  ? `Você já tem saldo suficiente para resgatar ${readyGoalsCount} ${
                      readyGoalsCount === 1 ? 'recompensa' : 'recompensas'
                    }!`
                  : 'Veja quanto falta para alcançar seus próximos objetivos.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('goals')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              <Target className="w-4 h-4" aria-hidden="true" />
              <span>Abrir todas as metas</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeGoals.slice(0, 3).map((goal) => {
              const balance = state.balances[goal.pot];
              const pct = Math.min(
                100,
                Math.round((balance / goal.targetAmount) * 100)
              );
              const isReady = balance >= goal.targetAmount;
              const remaining = Math.max(0, goal.targetAmount - balance);

              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => onNavigate('goals')}
                  className="text-left p-4 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {goal.pot === 'donation'
                        ? 'Pote Doação'
                        : goal.pot === 'investment'
                        ? 'Pote Investimentos'
                        : 'Pote Gastos Livres'}
                    </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        isReady ? 'text-emerald-700' : 'text-slate-700'
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div className="font-display text-base font-semibold text-slate-900 mt-1 truncate">
                    {goal.title}
                  </div>
                  <div className="h-2 w-full bg-slate-200/80 rounded-full overflow-hidden mt-3">
                    <div
                      className={`h-full rounded-full ${
                        isReady ? 'bg-emerald-600' : 'bg-slate-900'
                      }`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  <div className="text-xs text-slate-600 mt-2 tabular-nums">
                    {isReady
                      ? 'Pronta para resgatar com seus pais!'
                      : `Faltam ${formatBRL(remaining)} de ${formatBRL(goal.targetAmount)}`}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Charts */}
      <ProgressCharts
        history={state.history}
        balances={state.balances}
        estimatedInvestmentContribution={
          (preview.totalMaxSalary * state.settings.allocation.investment) / 100
        }
        yieldPct={state.settings.investmentYieldPct}
        cadenceLabel={cadenceLabel}
      />

      {/* Recent Transactions */}
      <section aria-labelledby="recent-activity-heading" className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2
              id="recent-activity-heading"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Últimas Movimentações
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Veja o que entrou e o que você já usou recentemente
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
          >
            Ver histórico completo
          </button>
        </div>

        {state.transactions.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            Nenhuma movimentação registrada ainda.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {state.transactions.slice(0, 5).map((tx) => {
              const isOutflow = tx.type === 'redeem';
              return (
                <div
                  key={tx.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {tx.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {formatShortDate(tx.date)}
                      {tx.split && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="tabular-nums">
                            Doação {formatBRL(tx.split.donation)} · Inv.{' '}
                            {formatBRL(tx.split.investment)} · Livres{' '}
                            {formatBRL(tx.split.spending)}
                          </span>
                        </>
                      )}
                      {typeof tx.balanceAfter === 'number' && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="tabular-nums">
                            Ficou: {formatBRL(tx.balanceAfter)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div
                    className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                      isOutflow ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {isOutflow ? '-' : '+'}
                    {formatBRL(tx.totalAmount)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
