import { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Heart,
  ShoppingBag,
  Sprout,
  Wallet,
} from 'lucide-react';
import { AppState, PotKey, Transaction } from '../types';
import { formatBRL, formatFullDateTime, formatDateOnly, roundCurrency } from '../utils/format';

interface HistorySectionProps {
  state: AppState;
}

const POT_LABEL: Record<PotKey, string> = {
  donation: 'Doação',
  investment: 'Investimentos',
  spending: 'Gastos Livres',
};

const POT_TEXT_COLOR: Record<PotKey, string> = {
  donation: 'text-rose-700',
  investment: 'text-sky-700',
  spending: 'text-amber-700',
};

export function HistorySection({ state }: HistorySectionProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | 'in' | 'out'>('all');
  const [potFilter, setPotFilter] = useState<'all' | PotKey>('all');

  const lifetimeEarned = roundCurrency(
    state.transactions
      .filter((tx) => tx.type !== 'redeem')
      .reduce((sum, tx) => sum + tx.totalAmount, 0)
  );

  const lifetimeUsed = roundCurrency(
    state.transactions
      .filter((tx) => tx.type === 'redeem')
      .reduce((sum, tx) => sum + tx.totalAmount, 0)
  );

  const usedByPot = {
    donation: roundCurrency(
      state.transactions
        .filter((tx) => tx.type === 'redeem' && tx.pot === 'donation')
        .reduce((sum, tx) => sum + tx.totalAmount, 0)
    ),
    investment: roundCurrency(
      state.transactions
        .filter((tx) => tx.type === 'redeem' && tx.pot === 'investment')
        .reduce((sum, tx) => sum + tx.totalAmount, 0)
    ),
    spending: roundCurrency(
      state.transactions
        .filter((tx) => tx.type === 'redeem' && tx.pot === 'spending')
        .reduce((sum, tx) => sum + tx.totalAmount, 0)
    ),
  };

  const currentTotal = roundCurrency(
    state.balances.donation +
      state.balances.investment +
      state.balances.spending
  );

  const filteredTransactions = state.transactions.filter((tx) => {
    const isOut = tx.type === 'redeem';
    if (typeFilter === 'in' && isOut) return false;
    if (typeFilter === 'out' && !isOut) return false;
    if (potFilter !== 'all') {
      if (tx.pot === potFilter) return true;
      if (tx.split && tx.split[potFilter] > 0) return true;
      return false;
    }
    return true;
  });

  const renderTransactionIcon = (tx: Transaction) => {
    if (tx.type === 'redeem') {
      return (
        <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
          <ArrowDownRight className="w-5 h-5" aria-hidden="true" />
        </div>
      );
    }
    if (tx.pot === 'investment' || tx.type === 'yield') {
      return (
        <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
          <Sprout className="w-5 h-5" aria-hidden="true" />
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
        <ArrowUpRight className="w-5 h-5" aria-hidden="true" />
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-slate-900">
          Seu Histórico Completo
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Aqui você descobre tudo o que {state.profile.name} já ganhou, usou ou doou — mesmo depois que algum pote foi zerado.
        </p>
      </div>

      {/* Lifetime Summary Cards */}
      <section aria-label="Resumo histórico acumulado" className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500">
            <ArrowUpRight className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            <span>Tudo que você já ganhou</span>
          </div>
          <div className="font-mono text-3xl font-semibold text-emerald-700 tabular-nums mt-2">
            {formatBRL(lifetimeEarned)}
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Soma de todos os salários, bônus e rendimentos recebidos até hoje.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500">
            <ArrowDownRight className="w-4 h-4 text-rose-600" aria-hidden="true" />
            <span>Tudo que você já usou ou doou</span>
          </div>
          <div className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-2">
            {formatBRL(lifetimeUsed)}
          </div>
          <div className="text-xs text-slate-500 mt-2 flex flex-wrap gap-x-2 tabular-nums">
            <span>Doação: {formatBRL(usedByPot.donation)}</span>
            <span aria-hidden="true">·</span>
            <span>Inv.: {formatBRL(usedByPot.investment)}</span>
            <span aria-hidden="true">·</span>
            <span>Livres: {formatBRL(usedByPot.spending)}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500">
            <Wallet className="w-4 h-4 text-sky-600" aria-hidden="true" />
            <span>Guardado agora nos 3 potes</span>
          </div>
          <div className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-2">
            {formatBRL(currentTotal)}
          </div>
          <div className="text-xs text-slate-500 mt-2 flex flex-wrap gap-x-2 tabular-nums">
            <span>Doação: {formatBRL(state.balances.donation)}</span>
            <span aria-hidden="true">·</span>
            <span>Inv.: {formatBRL(state.balances.investment)}</span>
            <span aria-hidden="true">·</span>
            <span>Livres: {formatBRL(state.balances.spending)}</span>
          </div>
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Tudo' },
              { id: 'in', label: 'O que entrou (+)' },
              { id: 'out', label: 'O que usei (-)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                typeFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'Todos os Potes' },
              { id: 'donation', label: 'Doação' },
              { id: 'investment', label: 'Investimentos' },
              { id: 'spending', label: 'Gastos Livres' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPotFilter(tab.id)}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                potFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Detailed Ledger */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Linha do Tempo do Seu Dinheiro
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {filteredTransactions.length}{' '}
            {filteredTransactions.length === 1 ? 'registro' : 'registros'}
          </span>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Nenhuma movimentação encontrada com esses filtros.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTransactions.map((tx) => {
              const isOut = tx.type === 'redeem';
              return (
                <div
                  key={tx.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    {renderTransactionIcon(tx)}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900">
                        {tx.title}
                      </div>
                      {tx.details && (
                        <p className="text-xs text-slate-600 mt-0.5">
                          {tx.details}
                        </p>
                      )}
                      <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="tabular-nums">
                          {formatFullDateTime(tx.date)}
                        </span>
                        {tx.pot && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className={`font-medium ${POT_TEXT_COLOR[tx.pot]}`}>
                              {POT_LABEL[tx.pot]}
                            </span>
                          </>
                        )}
                        {tx.split && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              Doação {formatBRL(tx.split.donation)} · Inv.{' '}
                              {formatBRL(tx.split.investment)} · Livres{' '}
                              {formatBRL(tx.split.spending)}
                            </span>
                          </>
                        )}
                        {typeof tx.balanceAfter === 'number' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-slate-700">
                              Ficou no pote: {formatBRL(tx.balanceAfter)}
                              {tx.zeroedPot ? ' (Zerado)' : ''}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`font-mono text-base font-semibold tabular-nums whitespace-nowrap shrink-0 self-end sm:self-center ${
                      isOut ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {isOut ? '-' : '+'}
                    {formatBRL(tx.totalAmount)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Closed Cycles Summary Table */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Pagamentos Recebidos por Semana ou Mês
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Quanto você conquistou em cada fechamento e como foi dividido
          </p>
        </div>

        {state.history.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Nenhum pagamento fechado ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-6 font-medium">Período</th>
                  <th className="py-3 px-4 font-medium">Data</th>
                  <th className="py-3 px-4 font-medium text-right">Tarefas</th>
                  <th className="py-3 px-4 font-medium text-right">Salário</th>
                  <th className="py-3 px-4 font-medium text-right">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                      Doação
                    </span>
                  </th>
                  <th className="py-3 px-4 font-medium text-right">
                    <span className="inline-flex items-center gap-1">
                      <Sprout className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                      Invest.
                    </span>
                  </th>
                  <th className="py-3 px-6 font-medium text-right">
                    <span className="inline-flex items-center gap-1">
                      <ShoppingBag className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                      Livres
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {[...state.history].reverse().map((cycle) => (
                  <tr key={cycle.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      {cycle.label}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 font-mono text-xs">
                      {cycle.closedAt ? formatDateOnly(cycle.closedAt) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700">
                      {cycle.completionRate}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-emerald-700">
                      {formatBRL(cycle.earnedAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700">
                      {formatBRL(cycle.donationAdded)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700">
                      {formatBRL(cycle.investmentAdded)}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono text-slate-700">
                      {formatBRL(cycle.spendingAdded)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
