import { Heart, Sprout, ShoppingBag } from 'lucide-react';
import { PotAllocation, PotBalances, PotKey, RewardGoal } from '../types';
import { formatBRL } from '../utils/format';

interface ThreePotsStripProps {
  balances: PotBalances;
  allocation: PotAllocation;
  yieldPct: number;
  goals?: RewardGoal[];
  selectedPot?: PotKey | null;
  onSelectPot?: (pot: PotKey) => void;
}

const POT_METADATA: {
  key: PotKey;
  title: string;
  subtitle: string;
  lesson: string;
  icon: typeof Heart;
  iconBg: string;
  iconColor: string;
  barColor: string;
}[] = [
  {
    key: 'donation',
    title: 'Doação',
    subtitle: 'Para ajudar',
    lesson: 'Para ajudar pessoas, animais e causas especiais.',
    icon: Heart,
    iconBg: 'bg-rose-50',
    iconColor: 'text-rose-600',
    barColor: 'bg-rose-500',
  },
  {
    key: 'investment',
    title: 'Investimentos',
    subtitle: 'Cresce sozinho',
    lesson: 'Dinheiro guardado que rende e cresce com o tempo.',
    icon: Sprout,
    iconBg: 'bg-sky-50',
    iconColor: 'text-sky-600',
    barColor: 'bg-sky-600',
  },
  {
    key: 'spending',
    title: 'Gastos Livres',
    subtitle: 'Sua escolha',
    lesson: 'Para passeios, jogos, presentes e o que você quiser.',
    icon: ShoppingBag,
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600',
    barColor: 'bg-amber-500',
  },
];

export function ThreePotsStrip({
  balances,
  allocation,
  yieldPct,
  goals = [],
  selectedPot,
  onSelectPot,
}: ThreePotsStripProps) {
  return (
    <section aria-labelledby="pots-heading">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
        <div>
          <h2
            id="pots-heading"
            className="font-display text-2xl font-semibold text-slate-900"
          >
            Seus 3 Potes de Dinheiro
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Quando você ganha seu salário, ele é dividido automaticamente entre ajudar, guardar para crescer e usar livremente.
          </p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          <span>Regra de divisão: {allocation.donation}%</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span>{allocation.investment}%</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span>{allocation.spending}%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {POT_METADATA.map((pot) => {
          const Icon = pot.icon;
          const amount = balances[pot.key];
          const pct = allocation[pot.key];
          const isSelected = selectedPot === pot.key;

          const nextGoal = goals.find((g) => !g.redeemed && g.pot === pot.key);
          const goalPct = nextGoal
            ? Math.min(100, Math.round((amount / nextGoal.targetAmount) * 100))
            : null;

          return (
            <button
              key={pot.key}
              type="button"
              onClick={() => onSelectPot?.(pot.key)}
              className={`text-left bg-white rounded-2xl p-6 border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                isSelected
                  ? 'border-slate-900 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${pot.iconBg} ${pot.iconColor}`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      {pot.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {pot.subtitle}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="tabular-nums">Recebe {pct}%</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="font-mono text-3xl font-semibold text-slate-900 tabular-nums tracking-tight">
                  {formatBRL(amount)}
                </div>
                {pot.key === 'investment' ? (
                  <p className="text-xs text-sky-700 font-medium mt-1 tabular-nums">
                    Rende +{yieldPct}% a cada pagamento
                  </p>
                ) : (
                  <p className="text-xs text-slate-500 mt-1">
                    {amount === 0 ? 'Pote zerado · pronto para juntar de novo' : 'Disponível neste pote'}
                  </p>
                )}
              </div>

              {nextGoal ? (
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5 tabular-nums gap-2">
                    <span className="truncate">Meta: {nextGoal.title}</span>
                    <span className="font-semibold shrink-0">{goalPct}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${pot.barColor}`}
                      style={{ width: `${Math.max(4, goalPct ?? 0)}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="mt-4">
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${pot.barColor}`}
                      style={{ width: amount > 0 ? '100%' : '0%' }}
                    />
                  </div>
                </div>
              )}

              <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                {pot.lesson}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
