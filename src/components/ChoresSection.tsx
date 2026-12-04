import { useState, FormEvent } from 'react';
import {
  Check,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Award,
  Sparkles,
} from 'lucide-react';
import { AppSettings, Chore, ChoreCategory } from '../types';
import { calculateCyclePreview } from '../utils/finance';
import { formatBRL, formatDateOnly } from '../utils/format';

interface ChoresSectionProps {
  chores: Chore[];
  settings: AppSettings;
  investmentBalance: number;
  cycleNumber: number;
  isParentUnlocked: boolean;
  onRequestParentUnlock: (reason?: string) => void;
  onToggleChore: (id: string) => void;
  onAddChore: (chore: Omit<Chore, 'id' | 'completed'>) => void;
  onUpdateChore: (
    id: string,
    updates: Omit<Chore, 'id' | 'completed' | 'completedAt'>
  ) => void;
  onDeleteChore: (id: string) => void;
  onCloseCycle: () => void;
}

const CATEGORY_LABELS: Record<ChoreCategory, string> = {
  organization: 'Organização',
  study: 'Estudos',
  care: 'Cuidado Pessoal',
  family: 'Ajuda em Casa',
};

const FREQUENCY_LABELS: Record<Chore['frequency'], string> = {
  daily: 'Diária',
  weekly: 'Semanal',
  monthly: 'Mensal',
};

export function ChoresSection({
  chores,
  settings,
  investmentBalance,
  cycleNumber,
  isParentUnlocked,
  onRequestParentUnlock,
  onToggleChore,
  onAddChore,
  onUpdateChore,
  onDeleteChore,
  onCloseCycle,
}: ChoresSectionProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ChoreCategory>('organization');
  const [frequency, setFrequency] = useState<Chore['frequency']>('daily');
  const [valueBRL, setValueBRL] = useState('6');

  const preview = calculateCyclePreview(chores, settings, investmentBalance);
  const missingValue = Math.max(0, preview.totalMaxSalary - preview.completedValue);

  const filteredChores = chores.filter((chore) => {
    if (filter === 'pending') return !chore.completed;
    if (filter === 'completed') return chore.completed;
    return true;
  });

  const openNewForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('organization');
    setFrequency('daily');
    setValueBRL('6');
    setShowAddForm(true);
  };

  const openEditForm = (chore: Chore) => {
    setEditingId(chore.id);
    setTitle(chore.title);
    setCategory(chore.category);
    setFrequency(chore.frequency);
    setValueBRL(String(chore.valueBRL));
    setShowAddForm(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericVal = Number(valueBRL.replace(',', '.'));
    if (!title.trim() || !Number.isFinite(numericVal) || numericVal <= 0) return;

    const payload = {
      title: title.trim(),
      category,
      frequency,
      valueBRL: Math.round(numericVal * 100) / 100,
    };

    if (editingId) {
      onUpdateChore(editingId, payload);
    } else {
      onAddChore(payload);
    }

    setEditingId(null);
    setTitle('');
    setValueBRL('6');
    setShowAddForm(false);
  };

  const isWeekly = settings.cadence === 'weekly';

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900">
            Suas Tarefas — {isWeekly ? `Semana ${cycleNumber}` : `Mês ${cycleNumber}`}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isParentUnlocked
              ? 'Modo Pais ativo: marque as tarefas feitas, edite valores em R$ ou cadastre novas missões.'
              : 'Veja quanto vale cada tarefa. Quando terminar uma, peça para seus pais confirmarem com o PIN ou biometria.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {isParentUnlocked ? (
            <button
              type="button"
              onClick={openNewForm}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap min-h-[42px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Nova Tarefa</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onRequestParentUnlock(
                  'Peça para um responsável digitar o PIN ou usar a biometria para confirmar tarefas.'
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap min-h-[42px]"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Chamar Pais para Confirmar</span>
            </button>
          )}
        </div>
      </div>

      {/* Cycle Summary & Payout Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-700">
                Soma das tarefas ({isWeekly ? 'Semanal' : 'Mensal'}
                {settings.autoCloseEnabled
                  ? ` · pagamento em ${formatDateOnly(settings.nextClosingDate)}`
                  : ''}
                )
              </span>
              <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {formatBRL(preview.completedValue)} de {formatBRL(preview.totalMaxSalary)} ({preview.completionRate}%)
              </span>
            </div>

            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  preview.meetsMinimum ? 'bg-emerald-600' : 'bg-amber-500'
                }`}
                style={{ width: `${Math.min(100, preview.completionRate)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 tabular-nums">
              <span>
                Já garantido:{' '}
                <strong className="text-slate-900">{formatBRL(preview.earnedSalary)}</strong>
                {!preview.meetsMinimum &&
                  ` (precisa de ${settings.minCompletionPct}% para liberar)`}
              </span>
              {missingValue > 0 && (
                <span>
                  Ainda dá para ganhar: <strong className="text-emerald-700">+{formatBRL(missingValue)}</strong>
                </span>
              )}
              <span>
                Doação ({settings.allocation.donation}%): {formatBRL(preview.split.donation)}
              </span>
              <span>
                Invest. ({settings.allocation.investment}%): {formatBRL(preview.split.investment)}
              </span>
              <span>
                Livres ({settings.allocation.spending}%): {formatBRL(preview.split.spending)}
              </span>
            </div>
          </div>

          <div className="lg:col-span-4 flex lg:justify-end">
            {isParentUnlocked ? (
              <button
                type="button"
                onClick={onCloseCycle}
                className="w-full lg:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap min-h-[46px]"
              >
                <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Fechar e Pagar {formatBRL(preview.earnedSalary)}</span>
              </button>
            ) : (
              <div className="text-xs text-slate-500 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
                <Lock className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                <span>Os pais fecham o ciclo e colocam o dinheiro nos potes.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit Chore Form (Parent Only) */}
      {isParentUnlocked && showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {editingId ? 'Editar Tarefa' : 'Cadastrar Nova Tarefa'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setEditingId(null);
              }}
              className="text-sm text-slate-500 hover:text-slate-900"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="chore-title"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Descrição da tarefa
              </label>
              <input
                id="chore-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Regar as plantas da varanda"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label
                htmlFor="chore-category"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Categoria
              </label>
              <select
                id="chore-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ChoreCategory)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="organization">Organização</option>
                <option value="study">Estudos</option>
                <option value="care">Cuidado Pessoal</option>
                <option value="family">Ajuda em Casa</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="chore-freq"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Frequência
                </label>
                <select
                  id="chore-freq"
                  value={frequency}
                  onChange={(e) =>
                    setFrequency(e.target.value as Chore['frequency'])
                  }
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  <option value="daily">Diária</option>
                  <option value="weekly">Semanal</option>
                  <option value="monthly">Mensal</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="chore-value"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Valor (R$)
                </label>
                <input
                  id="chore-value"
                  type="number"
                  min={0.5}
                  step={0.5}
                  required
                  value={valueBRL}
                  onChange={(e) => setValueBRL(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors min-h-[42px]"
            >
              {editingId ? 'Salvar Alterações' : 'Salvar Tarefa'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Controls */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'all', label: `Todas (${chores.length})` },
              {
                id: 'pending',
                label: `Faltam (${chores.filter((c) => !c.completed).length})`,
              },
              {
                id: 'completed',
                label: `Feitas (${chores.filter((c) => c.completed).length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chores List */}
      {filteredChores.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Sparkles className="w-8 h-8 text-slate-300 mx-auto mb-3" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-700">
            Nenhuma tarefa encontrada neste filtro.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {filteredChores.map((chore) => (
            <div
              key={chore.id}
              className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-center gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    if (isParentUnlocked) {
                      onToggleChore(chore.id);
                    } else {
                      onRequestParentUnlock(
                        `Peça para um responsável confirmar a tarefa "${chore.title}".`
                      );
                    }
                  }}
                  aria-label={
                    chore.completed
                      ? `Desmarcar tarefa ${chore.title}`
                      : `Concluir tarefa ${chore.title}`
                  }
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                    chore.completed
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : isParentUnlocked
                      ? 'bg-white border-slate-300 text-transparent hover:border-slate-400'
                      : 'bg-slate-50 border-slate-200 text-slate-400 hover:border-slate-300'
                  }`}
                >
                  {chore.completed ? (
                    <Check className="w-5 h-5" aria-hidden="true" />
                  ) : !isParentUnlocked ? (
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Check className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>

                <div className="min-w-0">
                  <div
                    className={`text-base font-medium truncate ${
                      chore.completed
                        ? 'text-slate-400 line-through'
                        : 'text-slate-900'
                    }`}
                  >
                    {chore.title}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-1.5">
                    <span>{CATEGORY_LABELS[chore.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{FREQUENCY_LABELS[chore.frequency]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-700">
                      Vale {formatBRL(chore.valueBRL)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`text-xs font-medium whitespace-nowrap mr-1 ${
                    chore.completed ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {chore.completed ? 'Feita' : 'Falta fazer'}
                </span>

                {isParentUnlocked && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditForm(chore)}
                      aria-label={`Editar tarefa ${chore.title}`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteChore(chore.id)}
                      aria-label={`Remover tarefa ${chore.title}`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
