/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  DatabaseBackup,
  FileSpreadsheet,
  History,
  Home,
  List,
  ReceiptIndianRupee,
  Scale,
  TrendingUp,
  Upload,
  UserPlus,
} from 'lucide-react';
import {
  Account,
  AccountType,
  AppScreen,
  BackupPayload,
  ExportReportContext,
  TransactionEntry,
} from './types/accounting';
import {
  deleteVoucherGroupsAtomic,
  generateId,
  loadDatabase,
  putAccount,
  removeAccount,
  replaceDatabase,
  saveVoucherAtomic,
} from './db/storage';
import {computeAllAccountSummaries, groupEntriesByVoucher} from './utils/accounting';
import {BrandIcon, BrandWordmark} from './components/BrandMark';
import {FinacleMenuCommand} from './components/MenuShortcutBar';
import {HomeScreen} from './components/HomeScreen';
import {AccountsSummaryScreen} from './components/AccountsSummaryScreen';
import {RecentTransactionsScreen} from './components/RecentTransactionsScreen';
import {AccountLedgerScreen} from './components/AccountLedgerScreen';
import {TransactionFormScreen} from './components/TransactionFormScreen';
import {
  BalanceSheetScreen,
  ProfitLossScreen,
  TrialBalanceScreen,
} from './components/FinancialStatements';
import {AccountFormModal} from './components/AccountFormModal';
import {DeleteTransactionsModal} from './components/DeleteTransactionsModal';
import {BackupRestoreModal} from './components/BackupRestoreModal';
import {ExportReportModal, PrintableReportView} from './components/ExportReportModal';
import {Toast, ToastMessage} from './components/Toast';

export default function App() {
  const [isLoaded, setIsLoaded] = useState(false);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<TransactionEntry[]>([]);

  const [screen, setScreen] = useState<AppScreen>({name: 'home'});
  const [historyStack, setHistoryStack] = useState<AppScreen[]>([]);

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [deleteTxModalOpen, setDeleteTxModalOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [exportContext, setExportContext] = useState<ExportReportContext | null>(null);
  const [printContext, setPrintContext] = useState<ExportReportContext | null>(null);

  const [pendingDeleteAccount, setPendingDeleteAccount] = useState<Account | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setToast({id: Date.now() + Math.random(), text, tone});
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    let active = true;
    loadDatabase().then((db) => {
      if (!active) return;
      setAccounts(db.accounts);
      setTransactions(db.transactions);
      setIsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const accountsById = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
  );

  const summaries = useMemo(
    () => computeAllAccountSummaries(accounts, transactions),
    [accounts, transactions]
  );

  const summariesById = useMemo(
    () => new Map(summaries.map((s) => [s.account.id, s])),
    [summaries]
  );

  const voucherGroups = useMemo(
    () => groupEntriesByVoucher(transactions, accountsById),
    [transactions, accountsById]
  );

  const navigate = useCallback(
    (next: AppScreen, options?: {replace?: boolean; resetStack?: boolean}) => {
      setToast(null);
      setScreen((current) => {
        if (options?.resetStack) {
          setHistoryStack([]);
        } else if (!options?.replace) {
          setHistoryStack((prev) => [...prev, current]);
        }
        return next;
      });
      window.scrollTo({top: 0});
    },
    []
  );

  const goBack = useCallback(() => {
    setToast(null);
    setHistoryStack((prev) => {
      if (prev.length === 0) {
        setScreen({name: 'home'});
        return [];
      }
      const nextStack = prev.slice(0, -1);
      const target = prev[prev.length - 1];
      setScreen(target);
      return nextStack;
    });
    window.scrollTo({top: 0});
  }, []);

  const handleSaveAccount = useCallback(
    async (data: {name: string; type: AccountType; amountLimitPaise: number}) => {
      if (editingAccount) {
        const updated: Account = {
          ...editingAccount,
          name: data.name,
          type: data.type,
          amountLimitPaise: data.amountLimitPaise,
        };
        setAccounts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        await putAccount(updated);
        notify(`Account '${updated.name.replace(/\S+/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())}' updated successfully.`, 'success');
      } else {
        const created: Account = {
          id: generateId('acc'),
          name: data.name,
          type: data.type,
          openingBalancePaise: 0,
          openingBalanceDateMillis: 0,
          amountLimitPaise: data.amountLimitPaise,
          createdAt: Date.now(),
        };
        setAccounts((prev) => [...prev, created]);
        await putAccount(created);
        notify(`Account '${created.name.replace(/\S+/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())}' created successfully.`, 'success');
      }
      setEditingAccount(null);
    },
    [editingAccount, notify]
  );

  const handleUpdateAccountDirect = useCallback(async (updated: Account) => {
    setAccounts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    await putAccount(updated);
  }, []);

  const requestDeleteAccount = useCallback(
    (account: Account) => {
      const summary = summariesById.get(account.id);
      if (summary && summary.entryCount > 0) {
        notify(
          `Cannot delete '${account.name.replace(/\S+/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())}' while it has ${summary.entryCount} linked ${
            summary.entryCount === 1 ? 'entry' : 'entries'
          }. Delete its transactions first.`,
          'error'
        );
        return;
      }
      setPendingDeleteAccount(account);
    },
    [summariesById, notify]
  );

  const confirmDeleteAccount = useCallback(async () => {
    if (!pendingDeleteAccount) return;
    const acc = pendingDeleteAccount;
    const formattedName = acc.name.replace(
      /\S+/g,
      (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
    );
    setPendingDeleteAccount(null);
    setAccounts((prev) => prev.filter((a) => a.id !== acc.id));
    notify(`Account '${formattedName}' deleted successfully.`, 'info');
    window.scrollTo({top: 0});
    try {
      await removeAccount(acc.id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete account.', 'error');
    }
  }, [pendingDeleteAccount, notify]);

  const handleSaveVoucher = useCallback(
    async (newEntries: TransactionEntry[], replaceVoucherGroupId?: string) => {
      setTransactions((prev) => {
        const base = replaceVoucherGroupId
          ? prev.filter((t) => t.voucherGroupId !== replaceVoucherGroupId)
          : prev;
        return [...base, ...newEntries];
      });
      await saveVoucherAtomic(newEntries, replaceVoucherGroupId);
    },
    []
  );

  const handleDeleteVouchers = useCallback(
    async (voucherGroupIds: string[], successMessage?: string) => {
      if (voucherGroupIds.length === 0) return;
      const idSet = new Set(voucherGroupIds);
      setTransactions((prev) => prev.filter((t) => !idSet.has(t.voucherGroupId)));
      notify(
        successMessage ||
          `${voucherGroupIds.length} ${
            voucherGroupIds.length === 1 ? 'voucher' : 'vouchers'
          } deleted successfully.`,
        'info'
      );
      window.scrollTo({top: 0});
      try {
        await deleteVoucherGroupsAtomic(voucherGroupIds);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to delete vouchers.', 'error');
      }
    },
    [notify]
  );

  const handleRestoreDatabase = useCallback(
    async (payload: BackupPayload) => {
      const nextState = {
        accounts: payload.accounts,
        transactions: payload.transactions,
      };
      setAccounts(nextState.accounts);
      setTransactions(nextState.transactions);
      await replaceDatabase(nextState);
      navigate({name: 'home'}, {resetStack: true});
      notify(
        `Restored ${nextState.accounts.length} accounts and ${nextState.transactions.length} entries.`,
        'success'
      );
    },
    [navigate, notify]
  );

  const handlePrintPdf = useCallback((ctx: ExportReportContext) => {
    setPrintContext(ctx);
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 60);
    });
  }, []);

  const menuCommands: FinacleMenuCommand[] = useMemo(
    () => [
      {
        code: 'Poa',
        label: 'Accounts Summary',
        keywords: ['accounts', 'summary', 'list', 'master', 'balance'],
        action: () => navigate({name: 'accounts'}),
      },
      {
        code: 'Ptm',
        label: 'Add Transaction Voucher',
        keywords: ['transaction', 'voucher', 'entry', 'debit', 'credit', 'post'],
        action: () => navigate({name: 'transaction'}),
      },
      {
        code: 'Pacli',
        label: 'Account Ledger Inquiry',
        keywords: ['ledger', 'passbook', 'statement', 'account'],
        action: () => {
          if (accounts.length > 0) {
            navigate({name: 'ledger', accountId: accounts[0].id});
          } else {
            notify('Create an account first to view its ledger.', 'info');
          }
        },
      },
      {
        code: 'Pfti',
        label: 'Recent Transactions',
        keywords: ['recent', 'history', 'inquiry', 'transactions'],
        action: () => navigate({name: 'recent'}, {resetStack: true}),
      },
      {
        code: 'Ptb',
        label: 'Trial Balance',
        keywords: ['trial', 'balance', 'tallied'],
        action: () => navigate({name: 'trial-balance'}),
      },
      {
        code: 'Ppl',
        label: 'Profit & Loss A/c',
        keywords: ['profit', 'loss', 'income', 'expense', 'pnl'],
        action: () => navigate({name: 'profit-loss'}),
      },
      {
        code: 'Pbs',
        label: 'Balance Sheet',
        keywords: ['balance', 'sheet', 'assets', 'liabilities'],
        action: () => navigate({name: 'balance-sheet'}),
      },
      {
        code: 'Pca',
        label: 'Create New Account',
        keywords: ['new', 'create', 'account', 'add'],
        action: () => {
          setEditingAccount(null);
          setAccountModalOpen(true);
        },
      },
      {
        code: 'Pbkp',
        label: 'Backup & Restore (Json)',
        keywords: ['backup', 'restore', 'json', 'save'],
        action: () => setBackupModalOpen(true),
      },
      {
        code: 'Pexp',
        label: 'Export Report (Csv / Pdf)',
        keywords: ['export', 'csv', 'pdf', 'excel', 'print'],
        action: () => setExportContext({type: 'all-accounts'}),
      },
      {
        code: 'Pdel',
        label: 'Delete Transactions by Account',
        keywords: ['delete', 'clear', 'remove', 'bulk'],
        action: () => setDeleteTxModalOpen(true),
      },
    ],
    [accounts, navigate, notify]
  );

  const handleUnknownMenuCode = useCallback(
    (code: string) => {
      notify(`Menu "${code}" not found.`, 'error');
    },
    [notify]
  );

  const activeNavTab: 'home' | 'accounts' | 'recent' | null =
    screen.name === 'home'
      ? 'home'
      : screen.name === 'accounts' || screen.name === 'ledger'
        ? 'accounts'
        : screen.name === 'recent'
          ? 'recent'
          : null;

  const hideNavChrome = screen.name === 'transaction';

  const currentLedgerSummary =
    screen.name === 'ledger' ? summariesById.get(screen.accountId) : undefined;

  const statusBanner = toast ? (
    <Toast toast={toast} onDismiss={dismissToast} />
  ) : null;

  return (
    <>
      <div className="min-h-dvh w-full max-w-full overflow-x-hidden bg-[#F1F1EE] text-black flex no-print">
        {/* Classic Finacle Left Navigation Tree Rail (Desktop) */}
        {!hideNavChrome && (
          <aside className="hidden lg:flex flex-col w-[236px] shrink-0 border-r border-[#D1D5DB] bg-white sticky top-0 h-screen select-none">
            <div className="px-4 h-13 bg-[#1E4E79] border-b border-[#163B5C] flex items-center gap-2.5">
              <BrandIcon className="w-7 h-7 shrink-0" />
              <BrandWordmark size="sm" variant="light" />
            </div>

            <div className="classic-2005-sidebar-body flex-1 overflow-y-auto py-2 px-1.5 space-y-3">
              <div>
                <p className="px-2 pb-1 text-[10.5px] font-bold text-[#4B5563]">
                  Workspace
                </p>
                <nav className="space-y-0.5" aria-label="Primary navigation">
                  <button
                    type="button"
                    onClick={() => navigate({name: 'home'}, {resetStack: true})}
                    data-active={activeNavTab === 'home'}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-[12px] cursor-pointer ${
                      activeNavTab === 'home'
                        ? 'bg-[#F3F4F6] text-[#111827] border-[#D1D5DB]'
                        : 'text-[#111827] border-transparent hover:bg-[#F3F4F6]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Home className={`w-4 h-4 shrink-0 ${activeNavTab === 'home' ? 'text-[#111827]' : 'text-[#4B5563]'}`} />
                      <span className="truncate">Home</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate({name: 'accounts'})}
                    data-active={activeNavTab === 'accounts'}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-[12px] cursor-pointer ${
                      activeNavTab === 'accounts'
                        ? 'bg-[#F3F4F6] text-[#111827] border-[#D1D5DB]'
                        : 'text-[#111827] border-transparent hover:bg-[#F3F4F6]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <List className={`w-4 h-4 shrink-0 ${activeNavTab === 'accounts' ? 'text-[#111827]' : 'text-[#4B5563]'}`} />
                      <span className="truncate">Accounts Summary</span>
                    </span>
                    <span className="font-mono text-[9.5px] font-bold px-1 py-0.5 rounded-[2px] bg-[#F3F4F6] text-[#111827] shrink-0">
                      Poa
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate({name: 'recent'}, {resetStack: true})}
                    data-active={activeNavTab === 'recent'}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-[12px] cursor-pointer ${
                      activeNavTab === 'recent'
                        ? 'bg-[#F3F4F6] text-[#111827] border-[#D1D5DB]'
                        : 'text-[#111827] border-transparent hover:bg-[#F3F4F6]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <History className={`w-4 h-4 shrink-0 ${activeNavTab === 'recent' ? 'text-[#111827]' : 'text-[#4B5563]'}`} />
                      <span className="truncate">Recent Transactions</span>
                    </span>
                    <span className="font-mono text-[9.5px] font-bold px-1 py-0.5 rounded-[2px] bg-[#F3F4F6] text-[#111827] shrink-0">
                      Pfti
                    </span>
                  </button>
                </nav>
              </div>

              <div>
                <p className="px-2 pb-1 text-[10.5px] font-bold text-[#4B5563]">
                  Financial Statements
                </p>
                <nav className="space-y-0.5" aria-label="Financial statements">
                  <button
                    type="button"
                    onClick={() => navigate({name: 'trial-balance'})}
                    data-active={screen.name === 'trial-balance'}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-[12px] cursor-pointer ${
                      screen.name === 'trial-balance'
                        ? 'bg-[#F3F4F6] text-[#111827] border-[#D1D5DB]'
                        : 'text-[#111827] border-transparent hover:bg-[#F3F4F6]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Scale className={`w-4 h-4 shrink-0 ${screen.name === 'trial-balance' ? 'text-[#111827]' : 'text-[#4B5563]'}`} />
                      <span className="truncate">Trial Balance</span>
                    </span>
                    <span className="font-mono text-[9.5px] font-bold px-1 py-0.5 rounded-[2px] bg-[#F3F4F6] text-[#111827] shrink-0">
                      Ptb
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate({name: 'profit-loss'})}
                    data-active={screen.name === 'profit-loss'}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-[12px] cursor-pointer ${
                      screen.name === 'profit-loss'
                        ? 'bg-[#F3F4F6] text-[#111827] border-[#D1D5DB]'
                        : 'text-[#111827] border-transparent hover:bg-[#F3F4F6]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <TrendingUp className={`w-4 h-4 shrink-0 ${screen.name === 'profit-loss' ? 'text-[#111827]' : 'text-[#4B5563]'}`} />
                      <span className="truncate">Profit &amp; Loss A/c</span>
                    </span>
                    <span className="font-mono text-[9.5px] font-bold px-1 py-0.5 rounded-[2px] bg-[#F3F4F6] text-[#111827] shrink-0">
                      Ppl
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate({name: 'balance-sheet'})}
                    data-active={screen.name === 'balance-sheet'}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1 text-[12px] cursor-pointer ${
                      screen.name === 'balance-sheet'
                        ? 'bg-[#F3F4F6] text-[#111827] border-[#D1D5DB]'
                        : 'text-[#111827] border-transparent hover:bg-[#F3F4F6]'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <FileSpreadsheet className={`w-4 h-4 shrink-0 ${screen.name === 'balance-sheet' ? 'text-[#111827]' : 'text-[#4B5563]'}`} />
                      <span className="truncate">Balance Sheet</span>
                    </span>
                    <span className="font-mono text-[9.5px] font-bold px-1 py-0.5 rounded-[2px] bg-[#F3F4F6] text-[#111827] shrink-0">
                      Pbs
                    </span>
                  </button>
                </nav>
              </div>

              <div>
                <p className="px-2 pb-1 text-[10.5px] font-bold text-[#4B5563]">
                  Quick Menus
                </p>
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => navigate({name: 'transaction'})}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[2px] text-[12px] font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <ReceiptIndianRupee className="w-3.5 h-3.5 text-[#111827] shrink-0" />
                      <span className="truncate">Add Transaction</span>
                    </span>
                    <span className="font-mono text-[9.5px] font-bold px-1 py-0.5 rounded-[2px] bg-[#F3F4F6] text-[#111827] shrink-0">
                      Ptm
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAccount(null);
                      setAccountModalOpen(true);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[2px] text-[12px] font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <UserPlus className="w-3.5 h-3.5 text-[#111827] shrink-0" />
                      <span className="truncate">Create Account</span>
                    </span>
                    <span className="font-mono text-[9.5px] font-bold px-1 py-0.5 rounded-[2px] bg-[#F3F4F6] text-[#111827] shrink-0">
                      Pca
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBackupModalOpen(true)}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[2px] text-[12px] font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <DatabaseBackup className="w-3.5 h-3.5 text-[#4B5563] shrink-0" />
                      <span className="truncate">Backup &amp; Restore</span>
                    </span>
                    <span className="font-mono text-[9.5px] font-bold px-1 py-0.5 rounded-[2px] bg-[#F3F4F6] text-[#111827] shrink-0">
                      Pbkp
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportContext({type: 'all-accounts'})}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[2px] text-[12px] font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Upload className="w-3.5 h-3.5 text-[#4B5563] shrink-0" />
                      <span className="truncate">Export Report</span>
                    </span>
                    <span className="font-mono text-[9.5px] font-bold px-1 py-0.5 rounded-[2px] bg-[#F3F4F6] text-[#111827] shrink-0">
                      Pexp
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div className="px-2.5 py-1.5 bg-[#DFDDD5] border-t border-[#7F9DB9] text-[11px] text-black tabular-nums font-[Tahoma,Arial,sans-serif]">
              {accounts.length} accounts
            </div>
          </aside>
        )}

        {/* Main Viewport */}
        <div className="flex-1 min-w-0 w-full min-h-dvh overflow-x-hidden bg-[#F1F1EE] flex flex-col">
          <div className="flex-1 w-full flex flex-col">
          {!isLoaded ? (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 space-y-3">
              <div className="h-8 w-52 rounded-[2px] bg-[#E5E7EB] animate-pulse" />
              <div className="h-64 w-full rounded-[2px] border border-[#D1D5DB] bg-white animate-pulse" />
            </div>
          ) : screen.name === 'home' ? (
            <HomeScreen
              menuCommands={menuCommands}
              onUnknownMenuCode={handleUnknownMenuCode}
              statusBanner={statusBanner}
            />
          ) : screen.name === 'accounts' ? (
            <AccountsSummaryScreen
              summaries={summaries}
              menuCommands={menuCommands}
              onUnknownMenuCode={handleUnknownMenuCode}
              onBack={goBack}
              onOpenLedger={(accountId) => navigate({name: 'ledger', accountId})}
              onCreateAccount={() => {
                setEditingAccount(null);
                setAccountModalOpen(true);
              }}
              onEditAccount={(account) => {
                setEditingAccount(account);
                setAccountModalOpen(true);
              }}
              onDeleteAccount={requestDeleteAccount}
              statusBanner={statusBanner}
            />
          ) : screen.name === 'recent' ? (
            <RecentTransactionsScreen
              vouchers={voucherGroups}
              menuCommands={menuCommands}
              onUnknownMenuCode={handleUnknownMenuCode}
              onBack={goBack}
              onEditVoucher={(voucherGroupId) =>
                navigate({name: 'transaction', editVoucherGroupId: voucherGroupId})
              }
              onDeleteVouchers={(ids) => handleDeleteVouchers(ids)}
              onAddTransaction={() => navigate({name: 'transaction'})}
              statusBanner={statusBanner}
            />
          ) : screen.name === 'ledger' && currentLedgerSummary ? (
            <AccountLedgerScreen
              summary={currentLedgerSummary}
              allEntries={transactions}
              menuCommands={menuCommands}
              onUnknownMenuCode={handleUnknownMenuCode}
              onBack={goBack}
              onExport={() =>
                setExportContext({type: 'ledger', accountId: currentLedgerSummary.account.id})
              }
              onEditVoucher={(voucherGroupId) =>
                navigate({name: 'transaction', editVoucherGroupId: voucherGroupId})
              }
              onUpdateAccount={handleUpdateAccountDirect}
              onNotify={notify}
              statusBanner={statusBanner}
            />
          ) : screen.name === 'transaction' ? (
            <TransactionFormScreen
              accounts={accounts}
              allEntries={transactions}
              menuCommands={menuCommands}
              onUnknownMenuCode={handleUnknownMenuCode}
              editVoucherGroupId={screen.editVoucherGroupId}
              presetAccountId={screen.presetAccountId}
              onCancel={goBack}
              onSaveVoucher={handleSaveVoucher}
              onNotify={notify}
              statusBanner={statusBanner}
            />
          ) : screen.name === 'trial-balance' ? (
            <TrialBalanceScreen
              accounts={accounts}
              entries={transactions}
              menuCommands={menuCommands}
              onUnknownMenuCode={handleUnknownMenuCode}
              onBack={goBack}
              onExport={() => setExportContext({type: 'trial-balance'})}
              onOpenLedger={(accountId) => navigate({name: 'ledger', accountId})}
              statusBanner={statusBanner}
            />
          ) : screen.name === 'profit-loss' ? (
            <ProfitLossScreen
              accounts={accounts}
              entries={transactions}
              menuCommands={menuCommands}
              onUnknownMenuCode={handleUnknownMenuCode}
              onBack={goBack}
              onExport={() => setExportContext({type: 'profit-loss'})}
              onOpenLedger={(accountId) => navigate({name: 'ledger', accountId})}
              statusBanner={statusBanner}
            />
          ) : screen.name === 'balance-sheet' ? (
            <BalanceSheetScreen
              accounts={accounts}
              entries={transactions}
              menuCommands={menuCommands}
              onUnknownMenuCode={handleUnknownMenuCode}
              onBack={goBack}
              onExport={() => setExportContext({type: 'balance-sheet'})}
              onOpenLedger={(accountId) => navigate({name: 'ledger', accountId})}
              statusBanner={statusBanner}
            />
          ) : (
            <HomeScreen
              menuCommands={menuCommands}
              onUnknownMenuCode={handleUnknownMenuCode}
              statusBanner={statusBanner}
            />
          )}
          </div>
        </div>

      </div>

      <AccountFormModal
        open={accountModalOpen}
        editingAccount={editingAccount}
        existingAccounts={accounts}
        onClose={() => {
          setAccountModalOpen(false);
          setEditingAccount(null);
        }}
        onSave={handleSaveAccount}
      />

      <DeleteTransactionsModal
        open={deleteTxModalOpen}
        summaries={summaries}
        allEntries={transactions}
        onClose={() => setDeleteTxModalOpen(false)}
        onConfirmDeleteVoucherGroups={(ids, accCount) =>
          handleDeleteVouchers(
            ids,
            `${ids.length} ${ids.length === 1 ? 'voucher' : 'vouchers'} deleted successfully across ${accCount} ${
              accCount === 1 ? 'account' : 'accounts'
            }.`
          )
        }
      />

      <BackupRestoreModal
        open={backupModalOpen}
        accounts={accounts}
        transactions={transactions}
        onClose={() => setBackupModalOpen(false)}
        onRestore={handleRestoreDatabase}
        onNotify={notify}
      />

      <ExportReportModal
        context={exportContext}
        accounts={accounts}
        transactions={transactions}
        onClose={() => setExportContext(null)}
        onPrintPdf={handlePrintPdf}
        onNotify={notify}
      />

      {pendingDeleteAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4 animate-fade-in no-print"
          onClick={() => setPendingDeleteAccount(null)}
        >
          <div
            className="classic-2005-modal w-full max-w-sm overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-white text-[#111827] border-b border-[#E5E7EB]">
              <h3 className="text-[15.5px] font-bold">
                Delete &ldquo;{pendingDeleteAccount.name}&rdquo;?
              </h3>
            </div>
            <div className="p-4">
              <p className="text-[13px] text-[#4B5563] leading-relaxed">
                This account has no linked transactions and will be permanently removed.
              </p>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingDeleteAccount(null)}
                  className="px-3.5 py-1.5 rounded-[2px] border border-[#D1D5DB] bg-white text-[13px] font-bold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteAccount}
                  className="px-4 py-1.5 rounded-[2px] bg-[#A61B1B] hover:bg-[#931e18] text-white text-[13px] font-bold cursor-pointer"
                >
                  Delete Account
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <PrintableReportView
        context={printContext}
        accounts={accounts}
        transactions={transactions}
      />
    </>
  );
}
