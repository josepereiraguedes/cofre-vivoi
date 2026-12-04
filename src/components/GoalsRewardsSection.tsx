import { useState, FormEvent } from 'react';
import {
  Bike,
  BookOpen,
  Gamepad2,
  Gift,
  Heart,
  Lock,
  Palette,
  Plus,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { AppState, PotKey, RewardGoal } from '../types';
import { calculateCyclePreview } from '../utils/finance';
import { formatBRL } from '../utils/format';

interface GoalsRewardsSectionProps {
  state: AppState;
  isParentUnlocked: boolean;
  onRequestParentUnlock: () => void;
  onAddGoal: (goal: Omit<RewardGoal, 'id' | 'redeemed'>) => void;
  onRedeemGoal: (goalId: string, zeroPot: boolean) => void;
  onDeleteGoal: (goalId: string) => void;
}

const POT_LABEL: Record<PotKey, string> = {
  donation: 'Pote Doação',
  investment: 'Pote Investimentos',
  spending: 'Pote Gastos Livres',
};

const POT_BAR_COLOR: Record<PotKey, string> = {
  donation: 'bg-rose-500',
  investment: 'bg-sky-600',
  spending: 'bg-amber-500',
};

const GOAL_ICONS: Record<RewardGoal['iconKey'], typeof Gift> = {
  bike: Bike,
  heart: Heart,
  palette: Palette,
  book: BookOpen,
  gamepad: Gamepad2,
  gift: Gift,
};

export function GoalsRewardsSection({
  state,
  isParentUnlocked,
  onRequestParentUnlock,
  onAddGoal,
  onRedeemGoal,
  onDeleteGoal,
}: GoalsRewardsSectionProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pot, setPot] = useState<PotKey>('spending');
  const [targetAmount, setTargetAmount] = useState('80');
  const [iconKey, setIconKey] = useState<RewardGoal['iconKey']>('gift');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [zeroPotOnRedeem, setZeroPotOnRedeem] = useState<Record<string, boolean>>({});

  const preview = calculateCyclePreview(
    state.chores,
    state.settings,
    state.balances.investment
  );

  const activeGoals = state.goals.filter((g) => !g.redeemed);
  const redeemedGoals = state.goals.filter((g) => g.redeemed);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericTarget = Number(targetAmount.replace(',', '.'));
    if (!title.trim() || !Number.isFinite(numericTarget) || numericTarget <= 0) {
      return;
    }
    onAddGoal({
      title: title.trim(),
      description:
        description.trim() ||
        'Meta personalizada criada pelos responsáveis.',
      pot,
      targetAmount: numericTarget,
      iconKey,
    });
    setTitle('');
    setDescription('');
    setTargetAmount('80');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900">
            Metas e Recompensas Personalizadas
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Cada objetivo fica conectado ao seu pote ideal. Ao resgatar, você pode descontar o valor ou zerar o pote por completo.
          </p>
        </div>

        <div className="shrink-0">
          {isParentUnlocked ? (
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap min-h-[42px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Nova Meta / Recompensa</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestParentUnlock}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap min-h-[42px]"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Desbloquear para Criar Meta</span>
            </button>
          )}
        </div>
      </div>

      {/* Add Goal Form */}
      {isParentUnlocked && showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Nova Meta ou Recompensa
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-sm text-slate-500 hover:text-slate-900"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="goal-title"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Nome da recompensa ou doação
              </label>
              <input
                id="goal-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Patins ou Doação de Livros"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label
                htmlFor="goal-pot"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Pote vinculado
              </label>
              <select
                id="goal-pot"
                value={pot}
                onChange={(e) => setPot(e.target.value as PotKey)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="spending">Gastos Livres</option>
                <option value="investment">Investimentos</option>
                <option value="donation">Doação</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="goal-amount"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Valor necessário (R$)
              </label>
              <input
                id="goal-amount"
                type="number"
                min={5}
                step={1}
                required
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="goal-desc"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Descrição curta (opcional)
              </label>
              <input
                id="goal-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explique por que essa conquista é especial"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label
                htmlFor="goal-icon"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Ícone ilustrativo
              </label>
              <select
                id="goal-icon"
                value={iconKey}
                onChange={(e) =>
                  setIconKey(e.target.value as RewardGoal['iconKey'])
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="gift">Presente</option>
                <option value="bike">Bicicleta / Esporte</option>
                <option value="heart">Doação / Carinho</option>
                <option value="palette">Arte / Criatividade</option>
                <option value="book">Livros / Estudos</option>
                <option value="gamepad">Jogos / Lazer</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors min-h-[42px]"
            >
              Adicionar Meta
            </button>
          </div>
        </form>
      )}

      {/* Active Goals Grid */}
      {activeGoals.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p className="text-sm text-slate-600">
            Nenhuma meta ativa no momento. Os responsáveis podem adicionar novas recompensas a qualquer hora.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeGoals.map((goal) => {
            const currentBalance = state.balances[goal.pot];
            const progressPct = Math.min(
              100,
              Math.round((currentBalance / goal.targetAmount) * 100)
            );
            const isReady = currentBalance >= goal.targetAmount;
            const remaining = Math.max(0, goal.targetAmount - currentBalance);
            const Icon = GOAL_ICONS[goal.iconKey] ?? Gift;

            const potRatePerCycle =
              (preview.totalMaxSalary * state.settings.allocation[goal.pot]) /
              100;
            const cyclesLeft =
              potRatePerCycle > 0 && remaining > 0
                ? Math.ceil(remaining / potRatePerCycle)
                : 0;
            const cadenceUnit =
              state.settings.cadence === 'weekly' ? 'sem.' : 'mês(es)';

            const shouldZeroPot = zeroPotOnRedeem[goal.id] ?? true;

            return (
              <article
                key={goal.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] w-full bg-slate-100 relative overflow-hidden">
                    {goal.imageUrl && !brokenImages[goal.id] ? (
                      <img
                        src={goal.imageUrl}
                        alt={goal.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [goal.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-100 via-slate-50 to-emerald-50/60 flex flex-col items-center justify-center p-6 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 mb-3">
                          <Icon className="w-8 h-8" aria-hidden="true" />
                        </div>
                        <span className="text-xs font-medium text-slate-500">
                          {POT_LABEL[goal.pot]}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-6">
                    <div className="text-xs text-slate-500">
                      <span>{POT_LABEL[goal.pot]}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="font-mono tabular-nums">
                        Alvo: {formatBRL(goal.targetAmount)}
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-semibold text-slate-900 mt-1">
                      {goal.title}
                    </h2>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      {goal.description}
                    </p>

                    <div className="mt-5">
                      <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                        <span className="font-medium text-slate-700">
                          {formatBRL(Math.min(currentBalance, goal.targetAmount))}{' '}
                          juntados
                        </span>
                        <span className="font-semibold text-slate-900">
                          {progressPct}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${POT_BAR_COLOR[goal.pot]}`}
                          style={{ width: `${Math.max(4, progressPct)}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-500 mt-2 tabular-nums">
                        {isReady
                          ? 'Meta alcançada! Pronta para ser realizada.'
                          : `Faltam ${formatBRL(remaining)}${
                              cyclesLeft > 0
                                ? ` (cerca de ${cyclesLeft} ${cadenceUnit})`
                                : ''
                            }`}
                      </p>
                    </div>
                  </div>
                </div>

                {isParentUnlocked && (
                  <div className="px-6 pb-6 pt-2 space-y-3">
                    {isReady && currentBalance > goal.targetAmount && (
                      <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={shouldZeroPot}
                          onChange={(e) =>
                            setZeroPotOnRedeem((prev) => ({
                              ...prev,
                              [goal.id]: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 accent-emerald-600"
                        />
                        <span>
                          Usar todo o saldo e zerar o pote ({formatBRL(currentBalance)} → R$ 0,00)
                        </span>
                      </label>
                    )}

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={!isReady}
                        onClick={() => onRedeemGoal(goal.id, shouldZeroPot)}
                        className={`flex-1 py-2.5 px-4 text-sm font-medium rounded-lg transition-colors min-h-[42px] ${
                          isReady
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {goal.pot === 'donation'
                          ? 'Realizar Doação'
                          : 'Resgatar Recompensa'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteGoal(goal.id)}
                        aria-label={`Remover meta ${goal.title}`}
                        className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Redeemed Goals History */}
      {redeemedGoals.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">
            Conquistas Realizadas
          </h2>
          <div className="divide-y divide-slate-100">
            {redeemedGoals.map((goal) => (
              <div
                key={goal.id}
                className="py-3 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <CheckCircle2
                    className="w-5 h-5 text-emerald-600 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      {goal.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      {POT_LABEL[goal.pot]}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold text-slate-700 tabular-nums">
                  {formatBRL(goal.targetAmount)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
