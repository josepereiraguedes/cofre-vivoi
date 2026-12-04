import { useState, useEffect, useCallback, useRef } from 'react';
import { Award, Settings, ShieldCheck } from 'lucide-react';
import {
  AppState,
  Cadence,
  Chore,
  NavTab,
  PotAllocation,
  PotKey,
  RewardGoal,
} from './types';
import {
  INITIAL_APP_STATE,
  loadAppState,
  saveAppState,
} from './data/initialState';
import {
  hydrateLocalDatabase,
  writeToIndexedDB,
} from './data/localDatabase';
import {
  calculateCyclePreview,
  computeNextClosingDate,
} from './utils/finance';
import { formatBRL, roundCurrency } from './utils/format';
import { TopBar } from './components/TopBar';
import { OverviewDashboard } from './components/OverviewDashboard';
import { ChoresSection } from './components/ChoresSection';
import { PotsDetailSection } from './components/PotsDetailSection';
import { GoalsRewardsSection } from './components/GoalsRewardsSection';
import { HistorySection } from './components/HistorySection';
import { ParentAuthModal } from './components/ParentAuthModal';
import { ParentSettingsModal } from './components/ParentSettingsModal';
import { PWAInstallButton } from './components/PWAInstallButton';

const POT_LABEL: Record<PotKey, string> = {
  donation: 'Doação',
  investment: 'Investimentos',
  spending: 'Gastos Livres',
};

function settleCycleOnState(prev: AppState, isAutomatic: boolean): AppState {
  const preview = calculateCyclePreview(
    prev.chores,
    prev.settings,
    prev.balances.investment
  );

  const newBalances = {
    donation: roundCurrency(prev.balances.donation + preview.split.donation),
    investment: roundCurrency(
      prev.balances.investment +
        preview.split.investment +
        preview.investmentYield
    ),
    spending: roundCurrency(prev.balances.spending + preview.split.spending),
  };

  const totalBalanceAfter = roundCurrency(
    newBalances.donation + newBalances.investment + newBalances.spending
  );

  const cycleLabel =
    prev.settings.cadence === 'weekly'
      ? `Sem ${prev.cycleNumber}`
      : `Mês ${prev.cycleNumber}`;

  const nowIso = new Date().toISOString();
  const newTransactions = [...prev.transactions];

  if (preview.investmentYield > 0) {
    newTransactions.unshift({
      id: `tx-yield-${Date.now()}`,
      date: nowIso,
      type: 'yield' as const,
      title: `Rendimento automático (+${prev.settings.investmentYieldPct}% Investimentos)`,
      details: 'Crescimento composto aplicado no fechamento do ciclo',
      totalAmount: preview.investmentYield,
      pot: 'investment' as const,
      balanceAfter: newBalances.investment,
    });
  }

  newTransactions.unshift({
    id: `tx-pay-${Date.now() + 1}`,
    date: nowIso,
    type: 'allowance' as const,
    title: `Salário ${cycleLabel} (${preview.completionRate}% das tarefas)`,
    details: isAutomatic
      ? `Fechamento automático (${prev.settings.cadence === 'weekly' ? 'Semanal' : 'Mensal'})`
      : 'Fechamento realizado pelos responsáveis',
    totalAmount: preview.earnedSalary,
    split: preview.split,
  });

  return {
    ...prev,
    balances: newBalances,
    cycleNumber: prev.cycleNumber + 1,
    settings: {
      ...prev.settings,
      nextClosingDate: computeNextClosingDate(prev.settings.cadence),
    },
    chores: prev.chores.map((c) => ({
      ...c,
      completed: false,
      completedAt: undefined,
    })),
    history: [
      ...prev.history,
      {
        id: `hist-${Date.now()}`,
        label: cycleLabel,
        closedAt: nowIso,
        completionRate: preview.completionRate,
        earnedAmount: preview.earnedSalary,
        donationAdded: preview.split.donation,
        investmentAdded: preview.split.investment,
        spendingAdded: preview.split.spending,
        totalBalanceAfter,
      },
    ],
    transactions: newTransactions.slice(0, 60),
  };
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [isParentUnlocked, setIsParentUnlocked] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const isHydratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    hydrateLocalDatabase().then((hydrated) => {
      if (!active) return;
      isHydratedRef.current = true;
      setState(hydrated);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveAppState(state);
    if (isHydratedRef.current) {
      void writeToIndexedDB(state);
    }
  }, [state]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  // Automatic Weekly / Monthly closing check
  useEffect(() => {
    const checkAutoClose = () => {
      setState((prev) => {
        if (!prev.settings.autoCloseEnabled) return prev;
        const closingTime = new Date(prev.settings.nextClosingDate).getTime();
        if (Number.isNaN(closingTime) || Date.now() < closingTime) {
          return prev;
        }
        const settled = settleCycleOnState(prev, true);
        showToast(
          `Ciclo fechado automaticamente (${prev.settings.cadence === 'weekly' ? 'Semanal' : 'Mensal'})!`
        );
        return settled;
      });
    };

    checkAutoClose();
    const interval = setInterval(checkAutoClose, 60000);
    return () => clearInterval(interval);
  }, [showToast]);

  const openAuthModal = (reason?: string) => {
    setAuthReason(reason);
    setIsAuthModalOpen(true);
  };

  const handlePrimaryAuthAction = () => {
    if (isParentUnlocked) {
      setIsParentUnlocked(false);
      setIsSettingsOpen(false);
      showToast('Modo Criança ativado. Edições bloqueadas.');
    } else {
      openAuthModal();
    }
  };

  const handleToggleChore = (id: string) => {
    setState((prev) => ({
      ...prev,
      chores: prev.chores.map((chore) =>
        chore.id === id
          ? {
              ...chore,
              completed: !chore.completed,
              completedAt: !chore.completed
                ? new Date().toISOString()
                : undefined,
            }
          : chore
      ),
    }));
  };

  const handleAddChore = (chore: Omit<Chore, 'id' | 'completed'>) => {
    setState((prev) => ({
      ...prev,
      chores: [
        {
          ...chore,
          id: `chore-${Date.now()}`,
          completed: false,
        },
        ...prev.chores,
      ],
    }));
    showToast('Nova tarefa adicionada e somada ao ciclo.');
  };

  const handleUpdateChore = (
    id: string,
    updates: Omit<Chore, 'id' | 'completed' | 'completedAt'>
  ) => {
    setState((prev) => ({
      ...prev,
      chores: prev.chores.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    }));
    showToast('Tarefa e valor atualizados.');
  };

  const handleDeleteChore = (id: string) => {
    setState((prev) => ({
      ...prev,
      chores: prev.chores.filter((c) => c.id !== id),
    }));
    showToast('Tarefa removida.');
  };

  const handleCloseCycle = () => {
    const preview = calculateCyclePreview(
      state.chores,
      state.settings,
      state.balances.investment
    );
    setState((prev) => settleCycleOnState(prev, false));
    showToast(
      `Ciclo fechado! ${formatBRL(preview.earnedSalary)} divididos nos 3 potes.`
    );
  };

  const handleUseOrAdjustPot = (
    pot: PotKey,
    mode: 'zero' | 'subtract' | 'add',
    amount: number,
    title: string
  ) => {
    setState((prev) => {
      const current = prev.balances[pot];
      let nextBalance = current;
      let txAmount = amount;
      let zeroedPot = false;

      if (mode === 'zero') {
        txAmount = current;
        nextBalance = 0;
        zeroedPot = true;
      } else if (mode === 'subtract') {
        txAmount = Math.min(current, amount);
        nextBalance = roundCurrency(Math.max(0, current - amount));
        zeroedPot = nextBalance === 0;
      } else {
        nextBalance = roundCurrency(current + amount);
      }

      if (txAmount <= 0 && mode !== 'add') return prev;

      return {
        ...prev,
        balances: {
          ...prev.balances,
          [pot]: nextBalance,
        },
        transactions: [
          {
            id: `tx-adj-${Date.now()}`,
            date: new Date().toISOString(),
            type: mode === 'add' ? ('bonus' as const) : ('redeem' as const),
            title: zeroedPot
              ? `${title} (Pote ${POT_LABEL[pot]} zerado)`
              : title,
            details: zeroedPot
              ? `Saldo total de ${formatBRL(txAmount)} utilizado e pote zerado para R$ 0,00`
              : mode === 'add'
              ? `Depósito manual no pote ${POT_LABEL[pot]}`
              : `Retirada parcial do pote ${POT_LABEL[pot]}`,
            totalAmount: roundCurrency(txAmount),
            pot,
            balanceAfter: nextBalance,
            zeroedPot,
          },
          ...prev.transactions,
        ].slice(0, 60),
      };
    });

    showToast(
      mode === 'zero'
        ? `Pote ${POT_LABEL[pot]} zerado e salvo no Histórico.`
        : 'Movimentação salva no Histórico.'
    );
  };

  const handleAddGoal = (goal: Omit<RewardGoal, 'id' | 'redeemed'>) => {
    setState((prev) => ({
      ...prev,
      goals: [
        {
          ...goal,
          id: `goal-${Date.now()}`,
          redeemed: false,
        },
        ...prev.goals,
      ],
    }));
    showToast('Nova meta cadastrada com sucesso!');
  };

  const handleRedeemGoal = (goalId: string, zeroPot: boolean) => {
    const goal = state.goals.find((g) => g.id === goalId);
    if (!goal || goal.redeemed) return;
    const currentPotBalance = state.balances[goal.pot];
    if (currentPotBalance < goal.targetAmount) return;

    const amountUsed = zeroPot ? currentPotBalance : goal.targetAmount;
    const nextPotBalance = zeroPot
      ? 0
      : roundCurrency(currentPotBalance - goal.targetAmount);

    setState((prev) => ({
      ...prev,
      balances: {
        ...prev.balances,
        [goal.pot]: nextPotBalance,
      },
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? { ...g, redeemed: true, redeemedAt: new Date().toISOString() }
          : g
      ),
      transactions: [
        {
          id: `tx-redeem-${Date.now()}`,
          date: new Date().toISOString(),
          type: 'redeem' as const,
          title: `Meta realizada: ${goal.title}`,
          details:
            nextPotBalance === 0
              ? `Saldo do pote ${POT_LABEL[goal.pot]} utilizado e zerado`
              : `Valor da meta descontado do pote ${POT_LABEL[goal.pot]}`,
          totalAmount: roundCurrency(amountUsed),
          pot: goal.pot,
          balanceAfter: nextPotBalance,
          zeroedPot: nextPotBalance === 0,
        },
        ...prev.transactions,
      ].slice(0, 60),
    }));
    showToast(`Parabéns! "${goal.title}" foi resgatada e salva no Histórico.`);
  };

  const handleDeleteGoal = (goalId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
    }));
    showToast('Meta removida.');
  };

  const handleSaveSettings = (updates: {
    name: string;
    age: number;
    cadence: Cadence;
    autoCloseEnabled: boolean;
    nextClosingDate: string;
    minCompletionPct: number;
    investmentYieldPct: number;
    allocation: PotAllocation;
  }) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        name: updates.name,
        age: updates.age,
      },
      settings: {
        cadence: updates.cadence,
        autoCloseEnabled: updates.autoCloseEnabled,
        nextClosingDate: updates.nextClosingDate,
        minCompletionPct: updates.minCompletionPct,
        investmentYieldPct: updates.investmentYieldPct,
        allocation: updates.allocation,
      },
    }));
    showToast('Regras e fechamento automático atualizados.');
  };

  const handleUpdatePin = (newPin: string) => {
    setState((prev) => ({
      ...prev,
      security: {
        ...prev.security,
        pin: newPin,
        isDefaultPin: false,
      },
    }));
  };

  const handleUpdateBiometric = (
    enabled: boolean,
    credentialId?: string
  ) => {
    setState((prev) => ({
      ...prev,
      security: {
        ...prev.security,
        biometricEnabled: enabled,
        biometricCredentialId: credentialId,
      },
    }));
  };

  const handleResetDemo = () => {
    setState(INITIAL_APP_STATE);
    showToast('Dados de demonstração restaurados.');
  };

  const preview = calculateCyclePreview(
    state.chores,
    state.settings,
    state.balances.investment
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] pb-20 md:pb-12">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isParentUnlocked={isParentUnlocked}
        onPrimaryAuthAction={handlePrimaryAuthAction}
      />

      {isParentUnlocked && (
        <div className="bg-emerald-50 border-b border-emerald-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-emerald-900">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                Modo Pais ativo — edite tarefas, valores, potes e fechamento com segurança.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCloseCycle}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Fechar Ciclo ({formatBRL(preview.earnedSalary)})</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-emerald-200 hover:bg-emerald-100/50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Configurações dos Pais</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'overview' && (
          <OverviewDashboard
            state={state}
            isParentUnlocked={isParentUnlocked}
            onNavigate={setActiveTab}
            onRequestParentUnlock={() => openAuthModal()}
          />
        )}

        {activeTab === 'chores' && (
          <ChoresSection
            chores={state.chores}
            settings={state.settings}
            investmentBalance={state.balances.investment}
            cycleNumber={state.cycleNumber}
            isParentUnlocked={isParentUnlocked}
            onRequestParentUnlock={(reason) => openAuthModal(reason)}
            onToggleChore={handleToggleChore}
            onAddChore={handleAddChore}
            onUpdateChore={handleUpdateChore}
            onDeleteChore={handleDeleteChore}
            onCloseCycle={handleCloseCycle}
          />
        )}

        {activeTab === 'pots' && (
          <PotsDetailSection
            state={state}
            isParentUnlocked={isParentUnlocked}
            onRequestParentUnlock={() =>
              openAuthModal('Peça para um responsável digitar o PIN para mexer nos potes.')
            }
            onUseOrAdjustPot={handleUseOrAdjustPot}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'goals' && (
          <GoalsRewardsSection
            state={state}
            isParentUnlocked={isParentUnlocked}
            onRequestParentUnlock={() =>
              openAuthModal('Peça para um responsável digitar o PIN para criar ou resgatar metas.')
            }
            onAddGoal={handleAddGoal}
            onRedeemGoal={handleRedeemGoal}
            onDeleteGoal={handleDeleteGoal}
          />
        )}

        {activeTab === 'history' && <HistorySection state={state} />}
      </main>

      <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-3">
        <span>Cofre Vivo — Banco de dados local 100% offline</span>
        <div className="flex items-center gap-3">
          <PWAInstallButton />
          <span>
            {isParentUnlocked
              ? 'Sessão dos responsáveis desbloqueada'
              : 'Modo infantil seguro ativo'}
          </span>
        </div>
      </footer>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 bg-slate-900 text-white text-sm font-medium px-4 py-3 rounded-xl shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      <ParentAuthModal
        isOpen={isAuthModalOpen}
        reason={authReason}
        security={state.security}
        onClose={() => {
          setIsAuthModalOpen(false);
          setAuthReason(undefined);
        }}
        onUnlockSuccess={() => {
          setIsAuthModalOpen(false);
          setAuthReason(undefined);
          setIsParentUnlocked(true);
          showToast('Área dos Pais desbloqueada!');
        }}
      />

      <ParentSettingsModal
        isOpen={isSettingsOpen}
        state={state}
        onClose={() => setIsSettingsOpen(false)}
        onSaveSettings={handleSaveSettings}
        onAddChore={handleAddChore}
        onUpdateChore={handleUpdateChore}
        onDeleteChore={handleDeleteChore}
        onUpdatePin={handleUpdatePin}
        onUpdateBiometric={handleUpdateBiometric}
        onImportBackup={(importedState) => {
          setState(importedState);
          void writeToIndexedDB(importedState);
          showToast('Cópia local restaurada no banco de dados!');
        }}
        onResetDemo={handleResetDemo}
      />
    </div>
  );
}
