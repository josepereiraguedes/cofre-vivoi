import { AppState, Chore } from '../types';
import { computeNextClosingDate } from '../utils/finance';

export const STORAGE_KEY = 'cofre_vivo_state_v2';
export const LEGACY_STORAGE_KEY = 'cofre_vivo_state_v1';

export const INITIAL_APP_STATE: AppState = {
  profile: {
    name: 'Sofia',
    age: 9,
    avatarUrl: '/src/assets/images/kid_avatar_profile_1796245017996.jpg',
  },
  settings: {
    cadence: 'weekly',
    autoCloseEnabled: true,
    nextClosingDate: computeNextClosingDate('weekly', new Date('2026-12-02T12:00:00.000Z')),
    minCompletionPct: 50,
    investmentYieldPct: 5,
    allocation: {
      donation: 20,
      investment: 30,
      spending: 50,
    },
  },
  security: {
    pin: '1234',
    isDefaultPin: true,
    biometricEnabled: false,
  },
  balances: {
    donation: 34.0,
    investment: 118.5,
    spending: 82.5,
  },
  cycleNumber: 7,
  chores: [
    {
      id: 'chore-1',
      title: 'Arrumar a cama ao acordar',
      category: 'organization',
      frequency: 'daily',
      valueBRL: 6.0,
      completed: true,
      completedAt: '2026-12-02T09:15:00.000Z',
    },
    {
      id: 'chore-2',
      title: 'Guardar brinquedos e livros após usar',
      category: 'organization',
      frequency: 'daily',
      valueBRL: 6.0,
      completed: true,
      completedAt: '2026-12-02T11:30:00.000Z',
    },
    {
      id: 'chore-3',
      title: 'Ler 15 minutos antes de dormir',
      category: 'study',
      frequency: 'daily',
      valueBRL: 8.0,
      completed: true,
      completedAt: '2026-12-01T21:00:00.000Z',
    },
    {
      id: 'chore-4',
      title: 'Ajudar a colocar e tirar a mesa',
      category: 'family',
      frequency: 'daily',
      valueBRL: 6.0,
      completed: false,
    },
    {
      id: 'chore-5',
      title: 'Escovar os dentes após todas as refeições',
      category: 'care',
      frequency: 'daily',
      valueBRL: 6.0,
      completed: true,
      completedAt: '2026-12-02T13:10:00.000Z',
    },
    {
      id: 'chore-6',
      title: 'Organizar a mochila e o uniforme escolar',
      category: 'study',
      frequency: 'weekly',
      valueBRL: 8.0,
      completed: false,
    },
  ],
  goals: [
    {
      id: 'goal-1',
      title: 'Bicicleta Verde Menta',
      description:
        'Meta de médio prazo usando o pote de Investimentos para realizar um grande sonho.',
      pot: 'investment',
      targetAmount: 320,
      redeemed: false,
      imageUrl: '/src/assets/images/reward_bicycle_goal_1796245017764.jpg',
      iconKey: 'bike',
    },
    {
      id: 'goal-2',
      title: 'Ração para Abrigo de Cães',
      description:
        'Doação solidária para ajudar filhotes resgatados com alimento e cuidado.',
      pot: 'donation',
      targetAmount: 40,
      redeemed: false,
      imageUrl: '/src/assets/images/reward_charity_goal_1796245018295.jpg',
      iconKey: 'heart',
    },
    {
      id: 'goal-3',
      title: 'Kit de Pintura e Aquarela',
      description:
        'Recompensa de gastos livres já alcançada e pronta para resgate com os pais.',
      pot: 'spending',
      targetAmount: 65,
      redeemed: false,
      iconKey: 'palette',
    },
  ],
  history: [
    {
      id: 'hist-1',
      label: 'Sem 1',
      closedAt: '2026-10-25T18:00:00.000Z',
      completionRate: 70,
      earnedAmount: 28,
      donationAdded: 5.6,
      investmentAdded: 8.4,
      spendingAdded: 14,
      totalBalanceAfter: 73,
    },
    {
      id: 'hist-2',
      label: 'Sem 2',
      closedAt: '2026-11-01T18:00:00.000Z',
      completionRate: 85,
      earnedAmount: 34,
      donationAdded: 6.8,
      investmentAdded: 10.2,
      spendingAdded: 17,
      totalBalanceAfter: 112.5,
    },
    {
      id: 'hist-3',
      label: 'Sem 3',
      closedAt: '2026-11-08T18:00:00.000Z',
      completionRate: 80,
      earnedAmount: 32,
      donationAdded: 6.4,
      investmentAdded: 9.6,
      spendingAdded: 16,
      totalBalanceAfter: 150.2,
    },
    {
      id: 'hist-4',
      label: 'Sem 4',
      closedAt: '2026-11-15T18:00:00.000Z',
      completionRate: 95,
      earnedAmount: 38,
      donationAdded: 7.6,
      investmentAdded: 11.4,
      spendingAdded: 19,
      totalBalanceAfter: 177.9,
    },
    {
      id: 'hist-5',
      label: 'Sem 5',
      closedAt: '2026-11-22T18:00:00.000Z',
      completionRate: 90,
      earnedAmount: 36,
      donationAdded: 7.2,
      investmentAdded: 10.8,
      spendingAdded: 18,
      totalBalanceAfter: 221.3,
    },
    {
      id: 'hist-6',
      label: 'Sem 6',
      closedAt: '2026-11-29T18:00:00.000Z',
      completionRate: 88,
      earnedAmount: 35.2,
      donationAdded: 7.04,
      investmentAdded: 10.56,
      spendingAdded: 17.6,
      totalBalanceAfter: 235.0,
    },
  ],
  transactions: [
    {
      id: 'tx-6',
      date: '2026-11-29T18:01:00.000Z',
      type: 'yield',
      title: 'Rendimento automático (+5% Investimentos)',
      details: 'Crescimento composto sobre o saldo investido',
      totalAmount: 5.14,
      pot: 'investment',
      balanceAfter: 118.5,
    },
    {
      id: 'tx-5',
      date: '2026-11-29T18:00:00.000Z',
      type: 'allowance',
      title: 'Salário Sem 6 (88% das tarefas)',
      details: 'Divisão automática: 20% Doação · 30% Inv. · 50% Livres',
      totalAmount: 35.2,
      split: {
        donation: 7.04,
        investment: 10.56,
        spending: 17.6,
      },
    },
    {
      id: 'tx-4',
      date: '2026-11-23T15:30:00.000Z',
      type: 'redeem',
      title: 'Uso de Gastos Livres: Livro Ilustrado de Astronomia',
      details: 'Compra realizada na livraria com saldo livre',
      totalAmount: 29.1,
      pot: 'spending',
      balanceAfter: 64.9,
    },
    {
      id: 'tx-3b',
      date: '2026-11-22T18:01:00.000Z',
      type: 'yield',
      title: 'Rendimento automático (+5% Investimentos)',
      totalAmount: 7.4,
      pot: 'investment',
      balanceAfter: 102.8,
    },
    {
      id: 'tx-3',
      date: '2026-11-22T18:00:00.000Z',
      type: 'allowance',
      title: 'Salário Sem 5 (90% das tarefas)',
      totalAmount: 36.0,
      split: {
        donation: 7.2,
        investment: 10.8,
        spending: 18.0,
      },
    },
    {
      id: 'tx-2b',
      date: '2026-11-16T10:20:00.000Z',
      type: 'redeem',
      title: 'Doação realizada (Pote zerado): Campanha Escolar',
      details: 'Todo o saldo acumulado de Doação foi entregue à campanha',
      totalAmount: 16.64,
      pot: 'donation',
      balanceAfter: 0,
      zeroedPot: true,
    },
    {
      id: 'tx-2a',
      date: '2026-11-15T18:00:00.000Z',
      type: 'allowance',
      title: 'Salário Sem 4 (95% das tarefas)',
      totalAmount: 38.0,
      split: {
        donation: 7.6,
        investment: 11.4,
        spending: 19.0,
      },
    },
    {
      id: 'tx-1c',
      date: '2026-11-08T18:00:00.000Z',
      type: 'allowance',
      title: 'Salário Sem 3 (80% das tarefas)',
      totalAmount: 32.0,
      split: {
        donation: 6.4,
        investment: 9.6,
        spending: 16.0,
      },
    },
    {
      id: 'tx-1b',
      date: '2026-11-01T18:00:00.000Z',
      type: 'allowance',
      title: 'Salário Sem 2 (85% das tarefas)',
      totalAmount: 34.0,
      split: {
        donation: 6.8,
        investment: 10.2,
        spending: 17.0,
      },
    },
    {
      id: 'tx-1a',
      date: '2026-10-25T18:00:00.000Z',
      type: 'allowance',
      title: 'Salário Sem 1 (70% das tarefas)',
      totalAmount: 28.0,
      split: {
        donation: 5.6,
        investment: 8.4,
        spending: 14.0,
      },
    },
    {
      id: 'tx-0b',
      date: '2026-10-20T12:00:00.000Z',
      type: 'yield',
      title: 'Rendimentos iniciais acumulados (Semanas 1 a 4)',
      totalAmount: 20.0,
      pot: 'investment',
    },
    {
      id: 'tx-0a',
      date: '2026-10-18T10:00:00.000Z',
      type: 'bonus',
      title: 'Cofre inicial da família',
      details: 'Abertura dos 3 potes com incentivo inicial dos pais',
      totalAmount: 45.0,
      split: {
        donation: 10.0,
        investment: 25.0,
        spending: 10.0,
      },
    },
  ],
};

export function migrateLegacyState(rawState: unknown): AppState {
  if (!rawState || typeof rawState !== 'object') return INITIAL_APP_STATE;
  const candidate = rawState as Omit<Partial<AppState>, 'chores'> & {
    chores?: Array<Partial<Chore> & { points?: number }>;
  };
  if (!candidate.balances || !candidate.settings || !candidate.security) {
    return INITIAL_APP_STATE;
  }

  const rawChores: Array<Partial<Chore> & { points?: number }> =
    candidate.chores || INITIAL_APP_STATE.chores;

  const migratedChores: Chore[] = rawChores.map((c, idx) => ({
    id: c.id || `chore-m-${idx}`,
    title: c.title || 'Tarefa',
    category: c.category || 'organization',
    frequency: c.frequency || 'daily',
    valueBRL:
      typeof c.valueBRL === 'number'
        ? c.valueBRL
        : typeof c.points === 'number'
        ? Math.max(1, Math.round(c.points * 0.6))
        : 5,
    completed: Boolean(c.completed),
    completedAt: c.completedAt,
  }));

  return {
    ...INITIAL_APP_STATE,
    ...candidate,
    settings: {
      ...INITIAL_APP_STATE.settings,
      ...candidate.settings,
      autoCloseEnabled: candidate.settings.autoCloseEnabled ?? true,
      nextClosingDate:
        candidate.settings.nextClosingDate ||
        computeNextClosingDate(candidate.settings.cadence || 'weekly'),
    },
    chores: migratedChores,
  };
}

export function loadAppState(): AppState {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      return migrateLegacyState(JSON.parse(rawV2));
    }
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      return migrateLegacyState(JSON.parse(rawV1));
    }
    return INITIAL_APP_STATE;
  } catch {
    return INITIAL_APP_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
