/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthPortal } from './components/AuthPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Icon } from './components/Icon';
import { StudentWorkspaceView } from './components/StudentWorkspaceView';
import type { AppState, AuthUser, UserAccount } from './types';
import {
  ACCOUNTS_STORAGE_KEY,
  DEFAULT_STATE,
  STORAGE_KEY,
  STUDENT_ACCOUNT_CODE,
  matchesStudentCode,
  safeLoadAccounts,
  safeLoadState,
  safeSaveAccounts,
  safeSaveState,
} from './utils/storage';

export default function App() {
  const [appState, setAppState] = useState<AppState>(() => safeLoadState());
  const [accounts, setAccounts] = useState<UserAccount[]>(() => safeLoadAccounts());
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [selectedCourseCode, setSelectedCourseCode] = useState<string>('DISC-1042');
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);

  useEffect(() => {
    safeSaveState(appState);
  }, [appState]);

  useEffect(() => {
    safeSaveAccounts(accounts);
  }, [accounts]);

  useEffect(() => {
    const courses = appState.courses || [];
    if (courses.length === 0) return;
    if (!courses.some((c) => c.code === selectedCourseCode)) {
      setSelectedCourseCode(courses[0].code);
    }
  }, [appState.courses, selectedCourseCode]);

  // Reflete de imediato correções ou novos registos feitos noutro separador do mesmo aparelho.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue != null) {
        setAppState(safeLoadState());
      }
      if (e.key === ACCOUNTS_STORAGE_KEY && e.newValue != null) {
        setAccounts(safeLoadAccounts());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Estado de ligação à internet e botão Voltar ao topo
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    const handleScroll = () => setShowScrollTop(window.scrollY > 400);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const handleCreateAccount = (newAcc: UserAccount) => {
    setAccounts((prev) => {
      const exists = prev.some(
        (acc) =>
          acc.username.toLowerCase() === newAcc.username.toLowerCase() ||
          acc.email.toLowerCase() === newAcc.email.toLowerCase()
      );
      return exists ? prev : [...prev, newAcc];
    });
  };

  const handleUpdatePassword = (accountId: string, newPassword: string) => {
    setAccounts((prev) =>
      prev.map((acc) => (acc.id === accountId ? { ...acc, password: newPassword } : acc))
    );
  };

  const handleLogout = () => {
    setAuthUser(null);
  };

  const renderWorkspace = () => {
    if (!authUser) {
      return (
        <AuthPortal
          accounts={accounts}
          onLoginSuccess={(user) => setAuthUser(user)}
          onCreateAccount={handleCreateAccount}
          onUpdatePassword={handleUpdatePassword}
        />
      );
    }

    if (authUser.role === 'student') {
      const activeStudentCode = authUser.studentCode || STUDENT_ACCOUNT_CODE;
      const studentSubs = (appState.submissions || []).filter((s) =>
        matchesStudentCode(s.studentCode, activeStudentCode)
      );
      const studentAttempts = (appState.quizAttempts || []).filter((a) =>
        matchesStudentCode(a.studentCode, activeStudentCode)
      );

      return (
        <div className="min-h-screen bg-surface pb-12">
          <header className="bg-surface-container-lowest border-b border-outline-variant sticky top-0 z-20">
            <div className="h-1 w-full bg-gradient-to-r from-[#1356B8] via-[#12946C] via-[#F5821F] to-[#E62E6B]" />
            <div className="max-w-5xl mx-auto px-gutter-md py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-md bg-surface-container-lowest border border-outline-variant p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src="/assets/aistudio/IMG-20261216-WA0001_fd5681c3.jpg"
                    alt="CDPEx — Centro Digital de Preparação para Exames"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-headline text-headline-md text-on-surface truncate">
                      CDPEx
                    </span>
                    <span className="px-2.5 py-0.5 rounded-sm bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums">
                      {activeStudentCode}
                    </span>
                  </div>
                  <p className="text-body-sm text-on-surface-variant truncate">
                    {authUser.fullName
                      ? `${authUser.fullName} • Centro Digital de Preparação para Exames`
                      : 'Centro Digital de Preparação para Exames'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest text-label-md font-label text-on-surface hover:bg-surface-container-low transition-colors shrink-0 cursor-pointer"
              >
                <Icon name="logout" className="w-4 h-4" />
                <span>Sair</span>
              </button>
            </div>
          </header>

          <main className="max-w-5xl mx-auto px-gutter-md pt-6">
            <StudentWorkspaceView
              studentCode={activeStudentCode}
              studentName={authUser.fullName}
              studentUsername={authUser.username}
              studentEmail={authUser.email}
              courses={appState.courses || []}
              submissions={studentSubs}
              quizAttempts={studentAttempts}
              selectedCourseCode={selectedCourseCode}
              onSelectCourseCode={setSelectedCourseCode}
              onSubmitWork={(newSub) =>
                setAppState((prev) => ({
                  ...prev,
                  submissions: [newSub, ...(prev.submissions || [])],
                }))
              }
              onRecordQuizAttempt={(attemptRecord) =>
                setAppState((prev) => ({
                  ...prev,
                  quizAttempts: [attemptRecord, ...(prev.quizAttempts || [])],
                }))
              }
            />
          </main>
        </div>
      );
    }

    return (
      <AdminDashboard
        authUser={authUser}
        accounts={accounts}
        state={appState}
        setState={setAppState}
        onLogout={handleLogout}
      />
    );
  };

  return (
    <ErrorBoundary onResetState={() => setAppState(DEFAULT_STATE)}>
      {isOffline && (
        <div
          role="status"
          className="fixed left-0 right-0 top-0 z-50 bg-warning text-on-warning text-label-md font-label text-center py-1.5 print-hide"
        >
          Sem ligação à internet. Os dados locais continuam disponíveis.
        </div>
      )}

      {renderWorkspace()}

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed right-4 bottom-4 z-40 px-3.5 py-2 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant shadow-sm font-label text-label-md hover:bg-surface-container-low cursor-pointer print-hide"
        >
          Voltar ao topo
        </button>
      )}
    </ErrorBoundary>
  );
}
