import {
  Lock,
  Unlock,
  LayoutDashboard,
  CheckSquare,
  PieChart,
  Target,
  History,
} from 'lucide-react';
import { NavTab } from '../types';

interface TopBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isParentUnlocked: boolean;
  onPrimaryAuthAction: () => void;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Visão Geral', mobileLabel: 'Início', icon: LayoutDashboard },
  { id: 'chores', label: 'Tarefas', mobileLabel: 'Tarefas', icon: CheckSquare },
  { id: 'pots', label: '3 Potes', mobileLabel: '3 Potes', icon: PieChart },
  { id: 'goals', label: 'Metas', mobileLabel: 'Metas', icon: Target },
  { id: 'history', label: 'Histórico', mobileLabel: 'Histórico', icon: History },
];

export function TopBar({
  activeTab,
  onSelectTab,
  isParentUnlocked,
  onPrimaryAuthAction,
}: TopBarProps) {
  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-md"
          >
            Cofre Vivo
          </button>

          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-md ${
                    isActive
                      ? 'text-slate-900'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600 rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onPrimaryAuthAction}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                isParentUnlocked
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-600'
                  : 'bg-slate-900 text-white hover:bg-slate-800 focus-visible:ring-slate-900'
              }`}
            >
              {isParentUnlocked ? (
                <>
                  <Unlock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Bloquear Pais</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Área dos Pais</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Navegação móvel"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                  isActive ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[10px] font-medium whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
