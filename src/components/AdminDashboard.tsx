import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { AppState, AuthUser, Course, UserAccount } from '../types';
import { normalizeRestoredState, safeSaveState } from '../utils/storage';
import { Icon } from './Icon';
import { AdminPautaPanel } from './PautaView';
import { AdminCoursesTab } from './admin/AdminCoursesTab';
import { AdminPreviewTab } from './admin/AdminPreviewTab';
import { AdminResourcesTab } from './admin/AdminResourcesTab';
import { AdminSubmissionsTab } from './admin/AdminSubmissionsTab';

interface AdminDashboardProps {
  authUser: AuthUser;
  accounts: UserAccount[];
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  onLogout: () => void;
}

type AdminTabId = 'cursos' | 'conteudos' | 'trabalhos' | 'pauta' | 'previsualizacao';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  authUser,
  accounts,
  state,
  setState,
  onLogout,
}) => {
  const [adminTab, setAdminTab] = useState<AdminTabId>('cursos');
  const [adminNotice, setAdminNotice] = useState('');
  const [adminError, setAdminError] = useState('');
  const [pendingRestoreState, setPendingRestoreState] = useState<AppState | null>(null);
  const [previewCourseCode, setPreviewCourseCode] = useState('DISC-1042');

  const restoreInputRef = useRef<HTMLInputElement>(null);
  const accountMenuRef = useRef<HTMLDetailsElement>(null);

  const courses = Array.isArray(state?.courses) ? state.courses : [];
  const submissions = Array.isArray(state?.submissions) ? state.submissions : [];
  const quizAttempts = Array.isArray(state?.quizAttempts) ? state.quizAttempts : [];

  const studentAccounts = useMemo(
    () => accounts.filter((a) => a.role === 'student'),
    [accounts]
  );

  useEffect(() => {
    if (courses.length === 0) return;
    if (!courses.some((c) => c.code === previewCourseCode)) {
      setPreviewCourseCode(courses[0].code);
    }
  }, [courses, previewCourseCode]);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      const details = accountMenuRef.current;
      if (details?.open && !details.contains(e.target as Node)) {
        details.open = false;
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && accountMenuRef.current?.open) {
        accountMenuRef.current.open = false;
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const f = input.files?.[0];
    if (!f) return;
    setAdminError('');
    f.text()
      .then((t) => {
        try {
          const parsed = JSON.parse(t);
          const normalized = normalizeRestoredState(parsed);
          setPendingRestoreState(normalized);
        } catch {
          setAdminError('Não foi possível restaurar: ficheiro inválido.');
        }
      })
      .finally(() => {
        input.value = '';
      });
  };

  const confirmRestoreBackup = () => {
    if (!pendingRestoreState) return;
    try {
      safeSaveState(pendingRestoreState);
      setState(pendingRestoreState);
      setPendingRestoreState(null);
      setAdminError('');
      setAdminNotice('Cópia de segurança restaurada com sucesso.');
    } catch {
      setAdminError('Não foi possível restaurar: espaço insuficiente ou formato inválido.');
      setPendingRestoreState(null);
    }
  };

  const handleExportBackup = () => {
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cdpex-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setAdminNotice('Cópia de segurança exportada em JSON.');
    } catch {
      setAdminError('Não foi possível gerar o ficheiro de cópia.');
    }
  };

  const handleCreateCourse = (newCourse: Course) => {
    setState((prev) => ({
      ...prev,
      courses: [...(prev.courses || []), newCourse],
    }));
  };

  const handleUpdateCourse = (
    courseId: string,
    updates: { title: string; description: string; instructor: string }
  ) => {
    setState((prev) => {
      let targetCode = '';
      const updatedCourses = (prev.courses || []).map((c) => {
        if (c.id !== courseId) return c;
        targetCode = c.code;
        return {
          ...c,
          title: updates.title,
          description: updates.description,
          instructor: updates.instructor,
        };
      });

      const updatedSubmissions = (prev.submissions || []).map((sub) =>
        targetCode && sub.courseCode === targetCode
          ? { ...sub, courseTitle: updates.title }
          : sub
      );

      const updatedAttempts = (prev.quizAttempts || []).map((att) =>
        targetCode && att.courseCode === targetCode
          ? { ...att, courseTitle: updates.title }
          : att
      );

      return {
        ...prev,
        courses: updatedCourses,
        submissions: updatedSubmissions,
        quizAttempts: updatedAttempts,
      };
    });
  };

  const handleDeleteCourse = (course: Course) => {
    if (!course) return;
    setState((prev) => ({
      ...prev,
      courses: (prev.courses || []).filter((c) => c.id !== course.id),
    }));
    setAdminNotice(`Disciplina ${course.code} — "${course.title}" eliminada.`);
  };

  const handleAddResource = (
    targetCourseCode: string,
    updater: (course: Course) => Course
  ) => {
    setState((prev) => ({
      ...prev,
      courses: (prev.courses || []).map((course) =>
        course.code === targetCourseCode ? updater(course) : course
      ),
    }));
  };

  const handleGradeSubmission = (subId: string, grade: string, feedback: string) => {
    setState((prev) => ({
      ...prev,
      submissions: (prev.submissions || []).map((s) =>
        s.id === subId
          ? {
              ...s,
              status: 'Avaliado',
              grade,
              feedback,
            }
          : s
      ),
    }));
    setAdminNotice('Avaliação do trabalho registrada com sucesso.');
  };

  return (
    <div className="min-h-screen bg-surface pb-12">
      <header className="bg-surface-container-lowest border-b border-outline-variant sticky top-0 z-20">
        <div className="h-1 w-full bg-gradient-to-r from-[#1356B8] via-[#12946C] via-[#F5821F] to-[#E62E6B]" />
        <div className="max-w-6xl mx-auto px-gutter-md py-3.5 flex items-center justify-between gap-3">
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
                <span className="font-headline text-headline-md text-on-surface">
                  CDPEx
                </span>
                <span className="px-2.5 py-0.5 rounded-sm bg-secondary text-on-secondary font-label text-label-sm">
                  ADMIN
                </span>
              </div>
              <p className="text-body-sm text-on-surface-variant truncate">
                Centro Digital de Preparação para Exames • Gestão Académica
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json"
              hidden
              onChange={handleRestoreBackup}
            />
            <details ref={accountMenuRef} className="relative">
              <summary className="list-none inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-surface-container-lowest text-on-surface border border-outline-variant text-label-md font-label cursor-pointer whitespace-nowrap hover:bg-surface-container-low transition-colors">
                <Icon name="person" className="w-4 h-4" />
                <span>Conta</span>
              </summary>
              <div className="absolute right-0 top-full mt-2 w-64 p-2 rounded-md bg-surface-container-lowest border border-outline-variant shadow-sm z-30 flex flex-col gap-1">
                <p className="px-3 py-1 text-body-sm text-on-surface-variant">
                  Administrador: <strong>{authUser.username}</strong>
                </p>
                <p className="px-3 py-1 text-body-sm text-on-surface-variant tabular-nums">
                  Estudantes registados: <strong>{studentAccounts.length}</strong>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (accountMenuRef.current) accountMenuRef.current.open = false;
                    handleExportBackup();
                  }}
                  className="w-full inline-flex items-center gap-2 px-3 py-2 rounded text-label-md font-label text-on-surface hover:bg-surface-container-low cursor-pointer"
                >
                  <Icon name="download" className="w-4 h-4" />
                  <span>Exportar cópia (JSON)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (accountMenuRef.current) accountMenuRef.current.open = false;
                    restoreInputRef.current?.click();
                  }}
                  className="w-full inline-flex items-center gap-2 px-3 py-2 rounded text-label-md font-label text-on-surface hover:bg-surface-container-low cursor-pointer"
                >
                  <Icon name="upload" className="w-4 h-4" />
                  <span>Restaurar cópia</span>
                </button>
              </div>
            </details>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-secondary text-on-secondary text-label-md font-label hover:opacity-90 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Icon name="logout" className="w-4 h-4" />
              <span>Sair</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Secções do painel de administração"
          className="max-w-6xl mx-auto px-gutter-md pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            onClick={() => setAdminTab('cursos')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-label-md font-label transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              adminTab === 'cursos'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <Icon name="library_books" className="w-4 h-4" />
            <span className="tabular-nums">Cursos &amp; Modelo Padrão ({courses.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('conteudos')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-label-md font-label transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              adminTab === 'conteudos'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <Icon name="add_circle" className="w-4 h-4" />
            <span>Inserir &amp; Atribuir Recursos</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('trabalhos')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-label-md font-label transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              adminTab === 'trabalhos'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <Icon name="assignment_turned_in" className="w-4 h-4" />
            <span className="tabular-nums">Gestão de Trabalhos ({submissions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('pauta')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-label-md font-label transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              adminTab === 'pauta'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <Icon name="fact_check" className="w-4 h-4" />
            <span>Pauta</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('previsualizacao')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-label-md font-label transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              adminTab === 'previsualizacao'
                ? 'bg-secondary text-on-secondary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <Icon name="preview" className="w-4 h-4" />
            <span>Pré-Visualização Estudante</span>
          </button>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-gutter-md pt-6 flex flex-col gap-6">
        {pendingRestoreState && (
          <div className="p-4 rounded-md bg-warning-container border border-outline-variant flex items-center justify-between gap-3 flex-wrap">
            <span className="text-label-md font-label text-on-warning-container">
              Confirmar restauro? Os dados atuais serão substituídos pela cópia selecionada.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={confirmRestoreBackup}
                className="px-4 py-2 rounded bg-primary text-on-primary text-label-md font-label cursor-pointer"
              >
                Confirmar Restauro
              </button>
              <button
                type="button"
                onClick={() => setPendingRestoreState(null)}
                className="px-4 py-2 rounded border border-outline-variant bg-surface-container-lowest text-on-surface text-label-md font-label cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {adminError && (
          <div
            role="alert"
            className="p-4 rounded-md bg-error-container border border-outline-variant text-label-md font-label text-on-error-container flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <Icon name="error" className="w-4 h-4 shrink-0" />
              <span>{adminError}</span>
            </div>
            <button
              type="button"
              onClick={() => setAdminError('')}
              aria-label="Fechar erro"
              className="text-on-error-container p-1 rounded hover:bg-surface-container-lowest/40 cursor-pointer"
            >
              <Icon name="close" className="w-4 h-4" />
            </button>
          </div>
        )}

        {adminNotice && (
          <div className="p-4 rounded-md bg-success-container border border-outline-variant text-label-md font-label text-on-success-container flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Icon name="check_circle" className="w-4 h-4 shrink-0" />
              <span>{adminNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setAdminNotice('')}
              aria-label="Fechar aviso"
              className="text-on-success-container p-1 rounded hover:bg-surface-container-lowest/40 cursor-pointer"
            >
              <Icon name="close" className="w-4 h-4" />
            </button>
          </div>
        )}

        {adminTab === 'cursos' && (
          <AdminCoursesTab
            courses={courses}
            onCreateCourse={handleCreateCourse}
            onUpdateCourse={handleUpdateCourse}
            onDeleteCourse={handleDeleteCourse}
            onPreviewCourse={(code) => {
              setPreviewCourseCode(code);
              setAdminTab('previsualizacao');
            }}
            onNotify={(msg) => setAdminNotice(msg)}
          />
        )}

        {adminTab === 'conteudos' && (
          <AdminResourcesTab
            courses={courses}
            studentAccounts={studentAccounts}
            onAddResource={handleAddResource}
            onNotify={(msg) => setAdminNotice(msg)}
            onError={(msg) => setAdminError(msg)}
          />
        )}

        {adminTab === 'trabalhos' && (
          <AdminSubmissionsTab
            courses={courses}
            submissions={submissions}
            onGradeSubmission={handleGradeSubmission}
            onError={(msg) => setAdminError(msg)}
          />
        )}

        {adminTab === 'pauta' && (
          <AdminPautaPanel
            accounts={accounts}
            courses={courses}
            submissions={submissions}
            quizAttempts={quizAttempts}
          />
        )}

        {adminTab === 'previsualizacao' && (
          <AdminPreviewTab
            accounts={accounts}
            courses={courses}
            submissions={submissions}
            quizAttempts={quizAttempts}
            previewCourseCode={previewCourseCode}
            onSelectPreviewCourseCode={setPreviewCourseCode}
          />
        )}
      </main>
    </div>
  );
};
