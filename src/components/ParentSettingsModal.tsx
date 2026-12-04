import { useState, useEffect, useRef, FormEvent, ChangeEvent } from 'react';
import {
  Database,
  Download,
  Fingerprint,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AppState,
  Cadence,
  Chore,
  ChoreCategory,
  PotAllocation,
} from '../types';
import { formatBRL, formatDateOnly } from '../utils/format';
import { computeNextClosingDate } from '../utils/finance';
import {
  exportLocalBackupJSON,
  parseLocalBackupJSON,
} from '../data/localDatabase';
import { PWAInstallButton } from './PWAInstallButton';
import {
  isBiometricAvailable,
  registerBiometricPasskey,
} from '../utils/webauthn';

interface ParentSettingsModalProps {
  isOpen: boolean;
  state: AppState;
  onClose: () => void;
  onSaveSettings: (updates: {
    name: string;
    age: number;
    cadence: Cadence;
    autoCloseEnabled: boolean;
    nextClosingDate: string;
    minCompletionPct: number;
    investmentYieldPct: number;
    allocation: PotAllocation;
  }) => void;
  onAddChore: (chore: Omit<Chore, 'id' | 'completed'>) => void;
  onUpdateChore: (
    id: string,
    updates: Omit<Chore, 'id' | 'completed' | 'completedAt'>
  ) => void;
  onDeleteChore: (id: string) => void;
  onUpdatePin: (newPin: string) => void;
  onUpdateBiometric: (enabled: boolean, credentialId?: string) => void;
  onImportBackup: (importedState: AppState) => void;
  onResetDemo: () => void;
}

type SettingsTab = 'rules' | 'chores' | 'security';

export function ParentSettingsModal({
  isOpen,
  state,
  onClose,
  onSaveSettings,
  onAddChore,
  onUpdateChore,
  onDeleteChore,
  onUpdatePin,
  onUpdateBiometric,
  onImportBackup,
  onResetDemo,
}: ParentSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('rules');

  // Rules tab state
  const [name, setName] = useState(state.profile.name);
  const [age, setAge] = useState(state.profile.age);
  const [cadence, setCadence] = useState<Cadence>(state.settings.cadence);
  const [autoCloseEnabled, setAutoCloseEnabled] = useState(
    state.settings.autoCloseEnabled
  );
  const [nextClosingDateInput, setNextClosingDateInput] = useState('');
  const [minCompletionPct, setMinCompletionPct] = useState(
    state.settings.minCompletionPct
  );
  const [investmentYieldPct, setInvestmentYieldPct] = useState(
    state.settings.investmentYieldPct
  );
  const [allocation, setAllocation] = useState<PotAllocation>(
    state.settings.allocation
  );

  // Chores tab state
  const [editingChoreId, setEditingChoreId] = useState<string | null>(null);
  const [choreTitle, setChoreTitle] = useState('');
  const [choreCategory, setChoreCategory] =
    useState<ChoreCategory>('organization');
  const [choreFrequency, setChoreFrequency] =
    useState<Chore['frequency']>('daily');
  const [choreValueBRL, setChoreValueBRL] = useState('6');

  // Security tab state
  const [newPin, setNewPin] = useState('');
  const [pinFeedback, setPinFeedback] = useState('');
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioFeedback, setBioFeedback] = useState('');
  const [isRegisteringBio, setIsRegisteringBio] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState('');
  const [backupIsError, setBackupIsError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!justOpened) return;

    setName(state.profile.name);
    setAge(state.profile.age);
    setCadence(state.settings.cadence);
    setAutoCloseEnabled(state.settings.autoCloseEnabled);
    setNextClosingDateInput(
      state.settings.nextClosingDate.slice(0, 10)
    );
    setMinCompletionPct(state.settings.minCompletionPct);
    setInvestmentYieldPct(state.settings.investmentYieldPct);
    setAllocation(state.settings.allocation);
    setEditingChoreId(null);
    setChoreTitle('');
    setChoreValueBRL('6');
    setPinFeedback('');
    setBioFeedback('');
    setBackupFeedback('');
    setBackupIsError(false);
    setConfirmReset(false);
    isBiometricAvailable().then(setBioAvailable);
  }, [isOpen, state]);

  if (!isOpen) return null;

  const totalChoreSum = state.chores.reduce(
    (sum, c) => sum + (Number(c.valueBRL) || 0),
    0
  );

  const handleCadenceSwitch = (nextCadence: Cadence) => {
    setCadence(nextCadence);
    const computed = computeNextClosingDate(nextCadence);
    setNextClosingDateInput(computed.slice(0, 10));
  };

  const updateAllocationKey = (
    key: keyof PotAllocation,
    rawValue: number
  ) => {
    const val = Math.max(0, Math.min(100, Math.round(rawValue)));
    const otherKeys = (
      ['donation', 'investment', 'spending'] as (keyof PotAllocation)[]
    ).filter((k) => k !== key);
    const remaining = 100 - val;
    const currentOtherSum =
      allocation[otherKeys[0]] + allocation[otherKeys[1]];

    let firstVal = 0;
    let secondVal = 0;
    if (currentOtherSum === 0) {
      firstVal = Math.floor(remaining / 2);
      secondVal = remaining - firstVal;
    } else {
      firstVal = Math.round(
        (allocation[otherKeys[0]] / currentOtherSum) * remaining
      );
      secondVal = remaining - firstVal;
    }

    setAllocation({
      ...allocation,
      [key]: val,
      [otherKeys[0]]: firstVal,
      [otherKeys[1]]: secondVal,
    });
  };

  const handleSaveMain = (e: FormEvent) => {
    e.preventDefault();
    const parsedDate = nextClosingDateInput
      ? new Date(`${nextClosingDateInput}T18:00:00`)
      : new Date(computeNextClosingDate(cadence));

    onSaveSettings({
      name: name.trim() || 'Criança',
      age: Math.max(3, Math.min(18, Number(age) || 9)),
      cadence,
      autoCloseEnabled,
      nextClosingDate: Number.isNaN(parsedDate.getTime())
        ? computeNextClosingDate(cadence)
        : parsedDate.toISOString(),
      minCompletionPct: Math.max(
        0,
        Math.min(100, Number(minCompletionPct) || 0)
      ),
      investmentYieldPct: Math.max(
        0,
        Math.min(50, Number(investmentYieldPct) || 0)
      ),
      allocation,
    });
    onClose();
  };

  const startEditChore = (chore: Chore) => {
    setEditingChoreId(chore.id);
    setChoreTitle(chore.title);
    setChoreCategory(chore.category);
    setChoreFrequency(chore.frequency);
    setChoreValueBRL(String(chore.valueBRL));
  };

  const handleChoreSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericVal = Number(choreValueBRL.replace(',', '.'));
    if (!choreTitle.trim() || !Number.isFinite(numericVal) || numericVal <= 0) {
      return;
    }
    const payload = {
      title: choreTitle.trim(),
      category: choreCategory,
      frequency: choreFrequency,
      valueBRL: Math.round(numericVal * 100) / 100,
    };
    if (editingChoreId) {
      onUpdateChore(editingChoreId, payload);
      setEditingChoreId(null);
    } else {
      onAddChore(payload);
    }
    setChoreTitle('');
    setChoreValueBRL('6');
  };

  const handleSavePin = () => {
    if (!/^\d{4}$/.test(newPin)) {
      setPinFeedback('O PIN precisa ter exatamente 4 números.');
      return;
    }
    onUpdatePin(newPin);
    setNewPin('');
    setPinFeedback('Novo PIN salvo com sucesso!');
  };

  const handleToggleBiometric = async () => {
    if (state.security.biometricEnabled) {
      onUpdateBiometric(false, undefined);
      setBioFeedback('Biometria desativada.');
      return;
    }
    setIsRegisteringBio(true);
    setBioFeedback('');
    const result = await registerBiometricPasskey(name.trim() || 'Responsável');
    setIsRegisteringBio(false);
    if (result.ok) {
      onUpdateBiometric(true, result.credentialId);
      setBioFeedback('Biometria cadastrada com sucesso neste dispositivo!');
    } else {
      setBioFeedback(result.reason);
    }
  };

  const handleExportBackup = () => {
    const content = exportLocalBackupJSON(state);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cofre-vivo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setBackupIsError(false);
    setBackupFeedback('Cópia local (.json) salva no dispositivo.');
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseLocalBackupJSON(text);
      if (result.ok) {
        onImportBackup(result.state);
        setBackupIsError(false);
        setBackupFeedback('Dados locais restaurados com sucesso!');
      } else {
        setBackupIsError(true);
        setBackupFeedback(result.error);
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-settings-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2
              id="parent-settings-title"
              className="font-display text-xl font-semibold text-slate-900"
            >
              Configurações dos Responsáveis
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Edite tarefas e valores, escolha o fechamento semanal ou mensal automático e gerencie segurança.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Settings Navigation Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mt-5 w-full sm:w-auto sm:inline-flex">
          {(
            [
              { id: 'rules', label: 'Salário & Fechamento' },
              { id: 'chores', label: `Tarefas e Valores (${state.chores.length})` },
              { id: 'security', label: 'PIN & Biometria' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 sm:flex-initial px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: RULES & AUTOMATIC CLOSING */}
        {activeTab === 'rules' && (
          <form onSubmit={handleSaveMain} className="space-y-6 mt-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="cfg-name"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Nome da criança
                </label>
                <input
                  id="cfg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label
                  htmlFor="cfg-age"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Idade
                </label>
                <input
                  id="cfg-age"
                  type="number"
                  min={3}
                  max={18}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div className="pt-5 border-t border-slate-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Fechamento Automático e Soma das Tarefas
                </h3>
                <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                  Soma automática atual: {formatBRL(totalChoreSum)} / ciclo
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    Frequência do fechamento
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => handleCadenceSwitch('weekly')}
                      className={`py-2 text-xs font-medium rounded-md transition-colors ${
                        cadence === 'weekly'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Semanal (7 dias)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCadenceSwitch('monthly')}
                      className={`py-2 text-xs font-medium rounded-md transition-colors ${
                        cadence === 'monthly'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Mensal (1 mês)
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cfg-closing-date"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Data do próximo fechamento
                  </label>
                  <input
                    id="cfg-closing-date"
                    type="date"
                    value={nextClosingDateInput}
                    onChange={(e) => setNextClosingDateInput(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cfg-min-pct"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Meta mínima para liberar pagamento (%)
                  </label>
                  <input
                    id="cfg-min-pct"
                    type="number"
                    min={0}
                    max={100}
                    step={5}
                    value={minCompletionPct}
                    onChange={(e) => setMinCompletionPct(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cfg-yield"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Rendimento dos Investimentos (% por ciclo)
                  </label>
                  <input
                    id="cfg-yield"
                    type="number"
                    min={0}
                    max={30}
                    step={1}
                    value={investmentYieldPct}
                    onChange={(e) =>
                      setInvestmentYieldPct(Number(e.target.value))
                    }
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={autoCloseEnabled}
                  onChange={(e) => setAutoCloseEnabled(e.target.checked)}
                  className="rounded border-slate-300 accent-emerald-600"
                />
                <span>
                  Fechar ciclo e creditar os 3 potes automaticamente na data programada (
                  {nextClosingDateInput
                    ? formatDateOnly(`${nextClosingDateInput}T12:00:00`)
                    : '—'}
                  )
                </span>
              </label>
            </div>

            <div className="space-y-4 pt-5 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Divisão Automática nos 3 Potes
                </h3>
                <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                  Total: {allocation.donation + allocation.investment + allocation.spending}%
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="alloc-don" className="font-medium text-rose-700">
                      Doação (Generosidade)
                    </label>
                    <span className="font-mono font-semibold tabular-nums">
                      {allocation.donation}%
                    </span>
                  </div>
                  <input
                    id="alloc-don"
                    type="range"
                    min={5}
                    max={80}
                    step={5}
                    value={allocation.donation}
                    onChange={(e) =>
                      updateAllocationKey('donation', Number(e.target.value))
                    }
                    className="w-full accent-rose-600 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="alloc-inv" className="font-medium text-sky-700">
                      Investimentos (Futuro)
                    </label>
                    <span className="font-mono font-semibold tabular-nums">
                      {allocation.investment}%
                    </span>
                  </div>
                  <input
                    id="alloc-inv"
                    type="range"
                    min={5}
                    max={80}
                    step={5}
                    value={allocation.investment}
                    onChange={(e) =>
                      updateAllocationKey('investment', Number(e.target.value))
                    }
                    className="w-full accent-sky-600 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="alloc-spend" className="font-medium text-amber-700">
                      Gastos Livres (Escolhas)
                    </label>
                    <span className="font-mono font-semibold tabular-nums">
                      {allocation.spending}%
                    </span>
                  </div>
                  <input
                    id="alloc-spend"
                    type="range"
                    min={5}
                    max={80}
                    step={5}
                    value={allocation.spending}
                    onChange={(e) =>
                      updateAllocationKey('spending', Number(e.target.value))
                    }
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors min-h-[42px]"
              >
                Salvar Regras de Fechamento
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: CHORES & VALUES MANAGER */}
        {activeTab === 'chores' && (
          <div className="space-y-6 mt-6">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-emerald-900">
                  Soma automática de todas as tarefas no ciclo ({cadence === 'weekly' ? 'Semanal' : 'Mensal'})
                </div>
                <div className="text-xs text-emerald-700 mt-0.5">
                  Cada tarefa cumprida soma seu valor diretamente ao salário do ciclo.
                </div>
              </div>
              <div className="font-mono text-xl font-semibold text-emerald-800 tabular-nums">
                {formatBRL(totalChoreSum)}
              </div>
            </div>

            <form
              onSubmit={handleChoreSubmit}
              className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  {editingChoreId
                    ? 'Editando Tarefa Selecionada'
                    : 'Cadastrar Nova Tarefa'}
                </h3>
                {editingChoreId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingChoreId(null);
                      setChoreTitle('');
                      setChoreValueBRL('6');
                    }}
                    className="text-xs text-slate-500 hover:text-slate-900"
                  >
                    Cancelar edição
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-5">
                  <label
                    htmlFor="m-chore-title"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Nome da tarefa
                  </label>
                  <input
                    id="m-chore-title"
                    type="text"
                    required
                    value={choreTitle}
                    onChange={(e) => setChoreTitle(e.target.value)}
                    placeholder="Ex: Dobrar as roupas"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor="m-chore-cat"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Categoria
                  </label>
                  <select
                    id="m-chore-cat"
                    value={choreCategory}
                    onChange={(e) =>
                      setChoreCategory(e.target.value as ChoreCategory)
                    }
                    className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option value="organization">Organização</option>
                    <option value="study">Estudos</option>
                    <option value="care">Cuidado Pessoal</option>
                    <option value="family">Ajuda em Casa</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="m-chore-val"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Valor (R$)
                  </label>
                  <input
                    id="m-chore-val"
                    type="number"
                    min={0.5}
                    step={0.5}
                    required
                    value={choreValueBRL}
                    onChange={(e) => setChoreValueBRL(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors min-h-[38px]"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{editingChoreId ? 'Atualizar' : 'Adicionar'}</span>
                  </button>
                </div>
              </div>
            </form>

            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
              {state.chores.length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">
                  Nenhuma tarefa cadastrada. Adicione a primeira tarefa acima.
                </p>
              ) : (
                state.chores.map((chore) => (
                  <div
                    key={chore.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {chore.title}
                      </div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        Valor: {formatBRL(chore.valueBRL)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditChore(chore)}
                        aria-label={`Editar ${chore.title}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteChore(chore.id)}
                        aria-label={`Excluir ${chore.title}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SECURITY */}
        {activeTab === 'security' && (
          <div className="space-y-5 mt-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-slate-700" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900">
                Segurança dos Responsáveis (PIN e Biometria)
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
                <label
                  htmlFor="cfg-new-pin"
                  className="block text-xs font-medium text-slate-700"
                >
                  Alterar PIN de 4 dígitos
                </label>
                <div className="flex gap-2">
                  <input
                    id="cfg-new-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) =>
                      setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="Novo PIN (4 números)"
                    className="flex-1 px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={handleSavePin}
                    className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Atualizar
                  </button>
                </div>
                {pinFeedback && (
                  <p className="text-xs text-emerald-700 font-medium">
                    {pinFeedback}
                  </p>
                )}
              </div>

              <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="text-xs font-medium text-slate-700">
                  Biometria do dispositivo (Touch ID / Face ID)
                </div>
                <button
                  type="button"
                  disabled={isRegisteringBio}
                  onClick={handleToggleBiometric}
                  className={`w-full py-2.5 px-3.5 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors ${
                    state.security.biometricEnabled
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-white border border-slate-300 text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Fingerprint className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isRegisteringBio
                      ? 'Configurando...'
                      : state.security.biometricEnabled
                      ? 'Biometria Ativa (Clique para desativar)'
                      : bioAvailable
                      ? 'Ativar Biometria neste Dispositivo'
                      : 'Testar Cadastro Biométrico'}
                  </span>
                </button>
                {bioFeedback && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {bioFeedback}
                  </p>
                )}
              </div>
            </div>

            {/* Local Database & Offline Backup */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <h4 className="text-xs font-semibold text-slate-900">
                    Banco de Dados Local (100% Offline)
                  </h4>
                </div>
                <PWAInstallButton />
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Todos os saldos, tarefas, metas e histórico ficam salvos somente neste aparelho (IndexedDB local), sem internet ou nuvem. Você pode salvar uma cópia em arquivo ou restaurar quando quiser.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Exportar Cópia (.json)</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Importar Cópia (.json)</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>

              {backupFeedback && (
                <p
                  className={`text-xs font-medium ${
                    backupIsError ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  {backupFeedback}
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
              <span className="text-xs text-slate-500">
                Deseja recomeçar a demonstração?
              </span>
              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-xs text-slate-500 hover:text-slate-900 px-2 py-1"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemo();
                      onClose();
                    }}
                    className="text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg"
                  >
                    Confirmar restauração
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Restaurar dados iniciais</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
