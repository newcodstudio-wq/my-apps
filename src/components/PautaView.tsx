import React, { useMemo, useState } from 'react';
import type { Course, QuizAttempt, Submission, UserAccount } from '../types';
import {
  STUDENT_ACCOUNT_CODE,
  computeHighestQuizScoresByCourse,
  getAttemptScore,
  matchesStudentCode,
} from '../utils/storage';
import { Icon } from './Icon';

interface StudentPautaPanelProps {
  studentCode: string;
  studentName?: string;
  studentUsername?: string;
  studentEmail?: string;
  courses: Course[];
  submissions: Submission[];
  quizAttempts: QuizAttempt[];
  courseFilterCode?: string;
}

interface AcademicEvent {
  id: string;
  date: string;
  courseCode: string;
  courseTitle: string;
  type: 'Quiz' | 'Trabalho';
  activity: string;
  scoreLabel: string;
  statusLabel: string;
  isPositive: boolean;
  notesOrFeedback?: string;
}

export const StudentPautaPanel: React.FC<StudentPautaPanelProps> = ({
  studentCode,
  studentName,
  studentUsername,
  studentEmail,
  courses,
  submissions,
  quizAttempts,
  courseFilterCode = 'ALL',
}) => {
  const filteredCourses = useMemo(() => {
    if (courseFilterCode === 'ALL') return courses;
    return courses.filter((c) => c.code === courseFilterCode);
  }, [courses, courseFilterCode]);

  const courseRows = useMemo(() => {
    const bestByCourse = computeHighestQuizScoresByCourse(filteredCourses, quizAttempts);
    return filteredCourses.map((course) => {
      const courseSubs = submissions.filter((s) => s.courseCode === course.code);
      const bestRecord = bestByCourse[course.code];
      const bestQuizScore = bestRecord ? bestRecord.highestScore : null;
      const attemptsCount = bestRecord ? bestRecord.attemptsCount : 0;

      const minRequired = course.quizzes?.[0]?.minScore ?? 70;
      const gradedSubs = courseSubs.filter(
        (s) => s.status === 'Avaliado' && !!String(s.grade || '').trim()
      );

      let situation = 'Sem Registo';
      let situationTone: 'success' | 'warning' | 'neutral' = 'neutral';

      if (bestQuizScore !== null && bestQuizScore >= minRequired) {
        situation = gradedSubs.length > 0 ? 'Aprovado / Avaliado' : 'Aprovado no Quiz';
        situationTone = 'success';
      } else if (bestQuizScore !== null || courseSubs.length > 0) {
        situation = gradedSubs.length > 0 ? 'Trabalho Avaliado' : 'Em Progresso';
        situationTone = 'warning';
      }

      return {
        course,
        attemptsCount,
        bestQuizScore,
        minRequired,
        submissions: courseSubs,
        gradedCount: gradedSubs.length,
        situation,
        situationTone,
      };
    });
  }, [filteredCourses, quizAttempts, submissions]);

  const timelineEvents = useMemo<AcademicEvent[]>(() => {
    const events: AcademicEvent[] = [];

    quizAttempts
      .filter((a) => courseFilterCode === 'ALL' || a.courseCode === courseFilterCode)
      .forEach((att) => {
        const score = getAttemptScore(att);
        events.push({
          id: `ev-quiz-${att.id}`,
          date: att.submittedAt || '—',
          courseCode: att.courseCode,
          courseTitle: att.courseTitle || att.courseCode,
          type: 'Quiz',
          activity: att.quizTitle,
          scoreLabel: `${score}%`,
          statusLabel: att.manualStatus || 'Conquistada',
          isPositive: true,
          notesOrFeedback: att.feedback || undefined,
        });
      });

    submissions
      .filter((s) => courseFilterCode === 'ALL' || s.courseCode === courseFilterCode)
      .forEach((sub) => {
        const isGraded = sub.status === 'Avaliado' && !!String(sub.grade || '').trim();
        events.push({
          id: `ev-sub-${sub.id}`,
          date: sub.submittedAt || '—',
          courseCode: sub.courseCode,
          courseTitle: sub.courseTitle || sub.courseCode,
          type: 'Trabalho',
          activity: `${sub.title} (${sub.fileFormat})`,
          scoreLabel: isGraded ? String(sub.grade) : 'Por avaliar',
          statusLabel: sub.status || 'Submetido',
          isPositive: isGraded,
          notesOrFeedback: sub.feedback || sub.notes || undefined,
        });
      });

    return events.sort((a, b) => b.date.localeCompare(a.date));
  }, [quizAttempts, submissions, courseFilterCode]);

  const quizAverage = useMemo(() => {
    const scores = courseRows
      .map((r) => r.bestQuizScore)
      .filter((v): v is number => v !== null);
    if (scores.length === 0) return null;
    return Math.round(scores.reduce((sum, v) => sum + v, 0) / scores.length);
  }, [courseRows]);

  const totalSubmissionsCount = useMemo(
    () =>
      submissions.filter((s) => courseFilterCode === 'ALL' || s.courseCode === courseFilterCode)
        .length,
    [submissions, courseFilterCode]
  );

  const gradedSubmissionsCount = useMemo(
    () =>
      submissions.filter(
        (s) =>
          (courseFilterCode === 'ALL' || s.courseCode === courseFilterCode) &&
          s.status === 'Avaliado'
      ).length,
    [submissions, courseFilterCode]
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Cabeçalho da Pauta Individual */}
      <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm uppercase tracking-wider text-primary tabular-nums">
              Pauta Académica Individual · {studentCode}
            </span>
            <h2 className="font-headline text-headline-lg text-on-surface">
              {studentName ? `Histórico Académico — ${studentName}` : `Histórico Académico (${studentCode})`}
            </h2>
            <p className="text-body-sm text-on-surface-variant">
              {[
                studentUsername ? `Username: ${studentUsername}` : null,
                studentEmail ? `Email: ${studentEmail}` : null,
                `Emitido em ${new Date().toLocaleDateString('pt-PT')}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded border border-outline-variant bg-surface-container-low text-label-md font-label text-on-surface hover:bg-surface-container transition-colors cursor-pointer print-hide shrink-0"
          >
            <Icon name="print" className="w-4 h-4" />
            <span>Imprimir Pauta</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 items-stretch">
          <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1">
            <div className="text-label-md font-label text-on-surface-variant">
              Disciplinas na Pauta
            </div>
            <div className="font-headline text-headline-lg text-on-surface tabular-nums">
              {courseRows.length}
            </div>
          </div>
          <div className="p-4 rounded-md bg-primary-container/40 border border-outline-variant flex flex-col gap-1">
            <div className="text-label-md font-label text-on-primary-container">
              Média Quizzes (Maior Nota)
            </div>
            <div className="font-headline text-headline-lg text-on-surface tabular-nums">
              {quizAverage !== null ? `${quizAverage}%` : '—'}
            </div>
          </div>
          <div className="p-4 rounded-md bg-secondary-container/50 border border-outline-variant flex flex-col gap-1">
            <div className="text-label-md font-label text-on-secondary-container">
              Trabalhos Submetidos
            </div>
            <div className="font-headline text-headline-lg text-on-surface tabular-nums">
              {totalSubmissionsCount}
            </div>
          </div>
          <div className="p-4 rounded-md bg-success-container/60 border border-outline-variant flex flex-col gap-1">
            <div className="text-label-md font-label text-on-success-container">
              Trabalhos Avaliados
            </div>
            <div className="font-headline text-headline-lg text-on-surface tabular-nums">
              {gradedSubmissionsCount} / {totalSubmissionsCount}
            </div>
          </div>
        </div>
      </div>

      {/* Quadro de Pauta por Disciplina */}
      <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="font-headline text-headline-md text-on-surface">
            Pauta por Disciplina
          </h3>
          <p className="text-body-sm text-on-surface-variant">
            Síntese de aproveitamento com a maior nota obtida nos quizzes e as classificações atribuídas aos trabalhos.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant text-label-md font-label text-on-surface-variant">
                <th className="py-3 pr-4">Código</th>
                <th className="py-3 pr-4">Disciplina</th>
                <th className="py-3 pr-4">Quiz (Maior Nota)</th>
                <th className="py-3 pr-4">Trabalhos &amp; Notas</th>
                <th className="py-3">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/70 text-body-md">
              {courseRows.map((row) => (
                <tr key={row.course.id} className="align-top">
                  <td className="py-3.5 pr-4 font-mono text-label-md text-primary whitespace-nowrap tabular-nums">
                    {row.course.code}
                  </td>
                  <td className="py-3.5 pr-4">
                    <div className="font-title text-title-md text-on-surface">
                      {row.course.title}
                    </div>
                    <div className="text-body-sm text-on-surface-variant">
                      {row.course.instructor}
                    </div>
                  </td>
                  <td className="py-3.5 pr-4 whitespace-nowrap tabular-nums">
                    {row.bestQuizScore !== null ? (
                      <div>
                        <span className="font-title text-title-md text-on-surface">
                          {row.bestQuizScore}%
                        </span>
                        <div className="text-body-sm text-on-surface-variant">
                          {row.attemptsCount} tentativa(s)
                        </div>
                      </div>
                    ) : (
                      <span className="text-body-sm text-on-surface-variant">Sem tentativas</span>
                    )}
                  </td>
                  <td className="py-3.5 pr-4">
                    {row.submissions.length === 0 ? (
                      <span className="text-body-sm text-on-surface-variant">
                        Nenhum trabalho submetido
                      </span>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        {row.submissions.map((sub) => {
                          const hasGrade =
                            sub.status === 'Avaliado' && !!String(sub.grade || '').trim();
                          return (
                            <div key={sub.id} className="text-body-sm">
                              <span className="font-semibold text-on-surface">{sub.title}</span>
                              <span className="text-on-surface-variant">
                                {' '}
                                ({sub.fileFormat}) —{' '}
                              </span>
                              <span
                                className={`font-semibold tabular-nums ${
                                  hasGrade ? 'text-success' : 'text-warning'
                                }`}
                              >
                                {hasGrade ? sub.grade : 'Por avaliar'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded text-label-md font-label ${
                        row.situationTone === 'success'
                          ? 'bg-success-container text-on-success-container'
                          : row.situationTone === 'warning'
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {row.situation}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Histórico Académico Cronológico */}
      <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-headline text-headline-md text-on-surface tabular-nums">
            Registo Cronológico de Avaliações ({timelineEvents.length})
          </h3>
          <span className="text-body-sm text-on-surface-variant">
            Quizzes e trabalhos ordenados do mais recente para o mais antigo
          </span>
        </div>

        {timelineEvents.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">
            Ainda não existem registos de avaliações ou submissões no histórico académico deste estudante.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant text-label-md font-label text-on-surface-variant">
                  <th className="py-3 pr-4">Data / Hora</th>
                  <th className="py-3 pr-4">Disciplina</th>
                  <th className="py-3 pr-4">Tipo</th>
                  <th className="py-3 pr-4">Atividade</th>
                  <th className="py-3 pr-4">Nota</th>
                  <th className="py-3">Estado / Parecer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/70 text-body-sm">
                {timelineEvents.map((ev) => (
                  <tr key={ev.id} className="align-top">
                    <td className="py-3 pr-4 whitespace-nowrap text-on-surface-variant tabular-nums">
                      {ev.date}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap font-mono text-primary tabular-nums">
                      {ev.courseCode}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap font-semibold text-on-surface">
                      {ev.type}
                    </td>
                    <td className="py-3 pr-4 text-on-surface">
                      <div>{ev.activity}</div>
                      {ev.notesOrFeedback && (
                        <div className="text-on-surface-variant mt-0.5">
                          Obs/Parecer: {ev.notesOrFeedback}
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap font-semibold tabular-nums text-on-surface">
                      {ev.scoreLabel}
                    </td>
                    <td className="py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded text-label-sm font-label ${
                          ev.isPositive
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-warning-container text-on-warning-container'
                        }`}
                      >
                        {ev.statusLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

interface AdminPautaPanelProps {
  accounts: UserAccount[];
  courses: Course[];
  submissions: Submission[];
  quizAttempts: QuizAttempt[];
}

export const AdminPautaPanel: React.FC<AdminPautaPanelProps> = ({
  accounts,
  courses,
  submissions,
  quizAttempts,
}) => {
  const [viewMode, setViewMode] = useState<'all' | 'individual'>('all');
  const [selectedStudentCode, setSelectedStudentCode] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilterCode, setCourseFilterCode] = useState('ALL');

  // Reúne todos os estudantes (contas registadas + quaisquer códigos existentes em trabalhos/quizzes)
  const studentDirectory = useMemo(() => {
    const map = new Map<
      string,
      {
        studentCode: string;
        fullName: string;
        username: string;
        email: string;
        createdAt: string;
      }
    >();

    accounts
      .filter((a) => a.role === 'student')
      .forEach((acc) => {
        const code = (acc.studentCode || STUDENT_ACCOUNT_CODE).toUpperCase();
        map.set(code, {
          studentCode: code,
          fullName: acc.fullName || acc.username,
          username: acc.username,
          email: acc.email || '—',
          createdAt: acc.createdAt || '—',
        });
      });

    submissions.forEach((s) => {
      const code = (s.studentCode || STUDENT_ACCOUNT_CODE).toUpperCase();
      if (!map.has(code)) {
        map.set(code, {
          studentCode: code,
          fullName: `Estudante ${code}`,
          username: code.toLowerCase(),
          email: '—',
          createdAt: '—',
        });
      }
    });

    quizAttempts.forEach((a) => {
      const code = (a.studentCode || STUDENT_ACCOUNT_CODE).toUpperCase();
      if (!map.has(code)) {
        map.set(code, {
          studentCode: code,
          fullName: `Estudante ${code}`,
          username: code.toLowerCase(),
          email: '—',
          createdAt: '—',
        });
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      a.studentCode.localeCompare(b.studentCode)
    );
  }, [accounts, submissions, quizAttempts]);

  const effectiveSelectedCode =
    selectedStudentCode && studentDirectory.some((s) => s.studentCode === selectedStudentCode)
      ? selectedStudentCode
      : studentDirectory[0]?.studentCode || '';

  const selectedStudentMeta = useMemo(
    () => studentDirectory.find((s) => s.studentCode === effectiveSelectedCode) || null,
    [studentDirectory, effectiveSelectedCode]
  );

  const studentSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return studentDirectory
      .filter((st) => {
        if (!q) return true;
        return [st.studentCode, st.fullName, st.username, st.email]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .map((st) => {
        const stSubs = submissions.filter(
          (s) =>
            matchesStudentCode(s.studentCode, st.studentCode) &&
            (courseFilterCode === 'ALL' || s.courseCode === courseFilterCode)
        );
        const stAttempts = quizAttempts.filter(
          (a) =>
            matchesStudentCode(a.studentCode, st.studentCode) &&
            (courseFilterCode === 'ALL' || a.courseCode === courseFilterCode)
        );

        // Maior nota por disciplina para este estudante
        const bestScoresByCourse = new Map<string, number>();
        stAttempts.forEach((att) => {
          const score = getAttemptScore(att);
          const prev = bestScoresByCourse.get(att.courseCode);
          if (prev === undefined || score > prev) {
            bestScoresByCourse.set(att.courseCode, score);
          }
        });

        const bestScoresList = Array.from(bestScoresByCourse.values());
        const avgQuiz =
          bestScoresList.length > 0
            ? Math.round(
                bestScoresList.reduce((acc, v) => acc + v, 0) / bestScoresList.length
              )
            : null;

        const gradedCount = stSubs.filter(
          (s) => s.status === 'Avaliado' && !!String(s.grade || '').trim()
        ).length;

        const activeCourseCodes = new Set<string>([
          ...stAttempts.map((a) => a.courseCode),
          ...stSubs.map((s) => s.courseCode),
        ]);

        let statusLabel = 'Sem Atividade';
        let statusTone: 'success' | 'warning' | 'neutral' = 'neutral';
        if (stAttempts.length > 0 || stSubs.length > 0) {
          if (avgQuiz !== null && avgQuiz >= 70 && (stSubs.length === 0 || gradedCount === stSubs.length)) {
            statusLabel = 'Regular / Aprovado';
            statusTone = 'success';
          } else {
            statusLabel = 'Em Acompanhamento';
            statusTone = 'warning';
          }
        }

        return {
          ...st,
          submissions: stSubs,
          attempts: stAttempts,
          avgQuiz,
          quizzesCompleted: bestScoresByCourse.size,
          gradedCount,
          activeCoursesCount: activeCourseCodes.size,
          statusLabel,
          statusTone,
        };
      });
  }, [studentDirectory, searchQuery, submissions, quizAttempts, courseFilterCode]);

  const handleExportCsv = () => {
    const header = [
      'Codigo Estudante',
      'Nome Completo',
      'Username',
      'Email',
      'Disciplinas Ativas',
      'Quizzes Realizados',
      'Media Quizzes (%)',
      'Trabalhos Submetidos',
      'Trabalhos Avaliados',
      'Situacao',
    ];
    const rows = studentSummaries.map((st) => [
      st.studentCode,
      st.fullName,
      st.username,
      st.email,
      String(st.activeCoursesCount),
      String(st.quizzesCompleted),
      st.avgQuiz !== null ? String(st.avgQuiz) : '',
      String(st.submissions.length),
      String(st.gradedCount),
      st.statusLabel,
    ]);

    const csvContent = [header, ...rows]
      .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pauta-cdpex-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Painel de Controlo da Pauta (Geral vs Particularizada) */}
      <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-4 print-hide">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm uppercase tracking-wider text-primary">
              Registo Académico Oficial
            </span>
            <h2 className="font-headline text-headline-lg text-on-surface">
              Pauta Geral &amp; Histórico Particularizado
            </h2>
            <p className="text-body-sm text-on-surface-variant max-w-prose">
              Consulte o histórico académico consolidado de todos os estudantes ou selecione um estudante específico para abrir a sua pauta individual detalhada.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-outline-variant bg-surface-container-low text-label-md font-label text-on-surface hover:bg-surface-container cursor-pointer"
            >
              <Icon name="download" className="w-4 h-4" />
              <span>Exportar Pauta (CSV)</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-outline-variant bg-surface-container-low text-label-md font-label text-on-surface hover:bg-surface-container cursor-pointer"
            >
              <Icon name="print" className="w-4 h-4" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap pt-1 border-t border-outline-variant">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-label text-label-md transition-colors cursor-pointer ${
                viewMode === 'all'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <Icon name="library_books" className="w-4 h-4" />
              <span className="tabular-nums">
                Todos os Estudantes ({studentDirectory.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('individual')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-label text-label-md transition-colors cursor-pointer ${
                viewMode === 'individual'
                  ? 'bg-secondary text-on-secondary'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <Icon name="person" className="w-4 h-4" />
              <span>Pauta Particularizada</span>
            </button>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <select
              aria-label="Filtrar pauta por disciplina"
              value={courseFilterCode}
              onChange={(e) => setCourseFilterCode(e.target.value)}
              className="px-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="ALL">Todas as Disciplinas</option>
              {courses.map((c) => (
                <option key={c.id} value={c.code}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>

            {viewMode === 'all' ? (
              <div className="relative flex items-center">
                <span className="text-on-surface-variant absolute left-3 pointer-events-none flex items-center">
                  <Icon name="search" className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar ALN-XXXX ou nome..."
                  className="pl-9 pr-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>
            ) : (
              <select
                aria-label="Selecionar estudante para pauta particularizada"
                value={effectiveSelectedCode}
                onChange={(e) => setSelectedStudentCode(e.target.value)}
                className="px-3.5 py-2 rounded border border-primary bg-surface-container-lowest text-body-sm font-semibold text-on-surface focus:outline-none focus:border-primary"
              >
                {studentDirectory.map((st) => (
                  <option key={st.studentCode} value={st.studentCode}>
                    {st.studentCode} — {st.fullName} (@{st.username})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Vista 1: Pauta Geral de Todos os Estudantes */}
      {viewMode === 'all' && (
        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="font-headline text-headline-md text-on-surface tabular-nums">
              Histórico Académico Geral ({studentSummaries.length} estudantes)
            </h3>
            <span className="text-body-sm text-on-surface-variant">
              Clique em &ldquo;Ver Pauta Particular&rdquo; para consultar o detalhe completo de um estudante
            </span>
          </div>

          {studentSummaries.length === 0 ? (
            <p className="text-body-md text-on-surface-variant">
              Nenhum estudante encontrado com o termo pesquisado.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant text-label-md font-label text-on-surface-variant">
                    <th className="py-3 pr-4">Código</th>
                    <th className="py-3 pr-4">Estudante</th>
                    <th className="py-3 pr-4">Quizzes (Maior Nota)</th>
                    <th className="py-3 pr-4">Trabalhos</th>
                    <th className="py-3 pr-4">Situação</th>
                    <th className="py-3 text-right print-hide">Pauta Particular</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/70 text-body-md">
                  {studentSummaries.map((st) => (
                    <tr key={st.studentCode} className="align-middle">
                      <td className="py-3.5 pr-4 font-mono text-label-md text-primary whitespace-nowrap tabular-nums">
                        {st.studentCode}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="font-title text-title-md text-on-surface">
                          {st.fullName}
                        </div>
                        <div className="text-body-sm text-on-surface-variant">
                          @{st.username} · {st.email}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap tabular-nums">
                        {st.avgQuiz !== null ? (
                          <div>
                            <span className="font-title text-title-md text-on-surface">
                              Média {st.avgQuiz}%
                            </span>
                            <div className="text-body-sm text-on-surface-variant">
                              {st.quizzesCompleted} disciplina(s) · {st.attempts.length} tentativa(s)
                            </div>
                          </div>
                        ) : (
                          <span className="text-body-sm text-on-surface-variant">
                            Sem quizzes
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap tabular-nums">
                        <div className="text-body-md text-on-surface">
                          {st.gradedCount} / {st.submissions.length} avaliado(s)
                        </div>
                        <div className="text-body-sm text-on-surface-variant">
                          {st.activeCoursesCount} disciplina(s) com atividade
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded text-label-md font-label ${
                            st.statusTone === 'success'
                              ? 'bg-success-container text-on-success-container'
                              : st.statusTone === 'warning'
                              ? 'bg-warning-container text-on-warning-container'
                              : 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          {st.statusLabel}
                        </span>
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap print-hide">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedStudentCode(st.studentCode);
                            setViewMode('individual');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary-container text-on-primary-container text-label-md font-label hover:opacity-90 cursor-pointer"
                        >
                          <Icon name="fact_check" className="w-4 h-4" />
                          <span>Ver Pauta Particular</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Vista 2: Pauta Particularizada do Estudante Selecionado */}
      {viewMode === 'individual' && selectedStudentMeta && (
        <StudentPautaPanel
          studentCode={selectedStudentMeta.studentCode}
          studentName={selectedStudentMeta.fullName}
          studentUsername={selectedStudentMeta.username}
          studentEmail={selectedStudentMeta.email}
          courses={courses}
          submissions={submissions.filter((s) =>
            matchesStudentCode(s.studentCode, selectedStudentMeta.studentCode)
          )}
          quizAttempts={quizAttempts.filter((a) =>
            matchesStudentCode(a.studentCode, selectedStudentMeta.studentCode)
          )}
          courseFilterCode={courseFilterCode}
        />
      )}
    </div>
  );
};
