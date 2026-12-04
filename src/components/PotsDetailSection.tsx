import { useState, FormEvent } from 'react';
import { CheckCircle2, Lock, RotateCcw } from 'lucide-react';
import { AppState, NavTab, PotKey } from '../types';
import { ThreePotsStrip } from './ThreePotsStrip';
import { ProgressCharts } from './ProgressCharts';
import { calculateCyclePreview } from '../utils/finance';
import { formatBRL } from '../utils/format';

interface PotsDetailSectionProps {
  state: AppState;
  isParentUnlocked: boolean;
  onRequestParentUnlock: () => void;
  onUseOrAdjustPot: (
    pot: PotKey,
    mode: 'zero' | 'subtract' | 'add',
    amount: number,
    title: string
  ) => void;
  onNavigate: (tab: NavTab) => void;
}

const POT_LABEL: Record<PotKey, string> = {
  donation: 'Doação',
  investment: 'Investimentos',
  spending: 'Gastos Livres',
};

export function PotsDetailSection({
  state,
  isParentUnlocked,
  onRequestParentUnlock,
  onUseOrAdjustPot,
  onNavigate,
}: PotsDetailSectionProps) {
  const [selectedPot, setSelectedPot] = useState<PotKey>('spending');
  const [operationMode, setOperationMode] = useState<'zero' | 'subtract' | 'add'>('zero');
  const [amount, setAmount] = useState('10');
  const [reason, setReason] = useState('');

  const preview = calculateCyclePreview(
    state.chores,
    state.settings,
    state.balances.investment
  );
  const cadencePlural =
    state.settings.cadence === 'weekly' ? 'semanas' : 'meses';

  const currentSelectedBalance = state.balances[selectedPot];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (operationMode === 'zero') {
      if (currentSelectedBalance <= 0) return;
      const defaultReason =
        selectedPot === 'donation'
          ? 'Doação realizada com o saldo completo do pote'
          : selectedPot === 'investment'
          ? 'Aplicação / resgate completo do pote de Investimentos'
          : 'Uso completo do pote de Gastos Livres';
      onUseOrAdjustPot(
        selectedPot,
        'zero',
        currentSelectedBalance,
        reason.trim() || defaultReason
      );
      setReason('');
      return;
    }

    const numeric = Number(amount.replace(',', '.'));
    if (!Number.isFinite(numeric) || numeric <= 0) return;

    const defaultLabel =
      operationMode === 'add'
        ? 'Depósito extra dos pais'
        : `Uso registrado no pote ${POT_LABEL[selectedPot]}`;

    onUseOrAdjustPot(
      selectedPot,
      operationMode,
      numeric,
      reason.trim() || defaultLabel
    );
    setReason('');
    setAmount('10');
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900">
            Educação Financeira em 3 Potes
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Quando o dinheiro de um pote é usado, o saldo pode ser zerado para a criança acompanhar com clareza, mantendo tudo salvo no Histórico.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="text-sm font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap self-start md:self-auto"
        >
          Ver histórico completo
        </button>
      </div>

      <ThreePotsStrip
        balances={state.balances}
        allocation={state.settings.allocation}
        yieldPct={state.settings.investmentYieldPct}
        selectedPot={selectedPot}
        onSelectPot={setSelectedPot}
      />

      {/* Parent Pot Usage & Zeroing Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Usar Saldo, Zerar Pote ou Adicionar Bônus
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ao usar o dinheiro de Doação, Investimentos ou Gastos Livres, zere o pote para evitar confusão. O registro permanece no Histórico Detalhado.
            </p>
          </div>
          {!isParentUnlocked && (
            <button
              type="button"
              onClick={onRequestParentUnlock}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Desbloquear para Movimentar</span>
            </button>
          )}
        </div>

        {isParentUnlocked ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              <div>
                <label
                  htmlFor="adj-pot"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Pote escolhido
                </label>
                <select
                  id="adj-pot"
                  value={selectedPot}
                  onChange={(e) => setSelectedPot(e.target.value as PotKey)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  <option value="donation">
                    Doação ({formatBRL(state.balances.donation)})
                  </option>
                  <option value="investment">
                    Investimentos ({formatBRL(state.balances.investment)})
                  </option>
                  <option value="spending">
                    Gastos Livres ({formatBRL(state.balances.spending)})
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="adj-mode"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  O que fazer?
                </label>
                <select
                  id="adj-mode"
                  value={operationMode}
                  onChange={(e) =>
                    setOperationMode(
                      e.target.value as 'zero' | 'subtract' | 'add'
                    )
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  <option value="zero">Usar tudo e zerar pote</option>
                  <option value="subtract">Retirar valor parcial</option>
                  <option value="add">Adicionar bônus / depósito (+)</option>
                </select>
              </div>

              {operationMode === 'zero' ? (
                <div className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                  <div className="text-[11px] text-slate-500">Valor a usar</div>
                  <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatBRL(currentSelectedBalance)} → R$ 0,00
                  </div>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="adj-amount"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Valor (R$)
                  </label>
                  <input
                    id="adj-amount"
                    type="number"
                    min={0.5}
                    step={0.5}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="adj-reason"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Descrição para o histórico
                </label>
                <input
                  id="adj-reason"
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    operationMode === 'add'
                      ? 'Ex: Presente da vovó'
                      : 'Ex: Compra de brinquedo ou doação'
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>
                  Toda operação fica registrada na página <strong>Histórico</strong> com data e saldo resultante.
                </span>
              </p>

              <button
                type="submit"
                disabled={operationMode === 'zero' && currentSelectedBalance <= 0}
                className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg transition-colors min-h-[42px] ${
                  operationMode === 'zero' && currentSelectedBalance <= 0
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : operationMode === 'zero'
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>
                  {operationMode === 'zero'
                    ? `Usar ${formatBRL(currentSelectedBalance)} e Zerar Pote`
                    : operationMode === 'add'
                    ? 'Adicionar ao Pote'
                    : 'Registrar Retirada'}
                </span>
              </button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-slate-500">
            Área protegida. Desbloqueie com o PIN ou biometria dos pais para usar e zerar potes ou registrar depósitos extras.
          </p>
        )}
      </div>

      <ProgressCharts
        history={state.history}
        balances={state.balances}
        estimatedInvestmentContribution={
          (preview.totalMaxSalary * state.settings.allocation.investment) / 100
        }
        yieldPct={state.settings.investmentYieldPct}
        cadenceLabel={cadencePlural}
      />
    </div>
  );
}
