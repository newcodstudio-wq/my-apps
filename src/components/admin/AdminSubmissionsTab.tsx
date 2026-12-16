import React, { useMemo, useState } from 'react';
import type { Course, Submission } from '../../types';
import { Icon } from '../Icon';

interface AdminSubmissionsTabProps {
  courses: Course[];
  submissions: Submission[];
  onGradeSubmission: (subId: string, grade: string, feedback: string) => void;
  onError: (message: string) => void;
}

export const AdminSubmissionsTab: React.FC<AdminSubmissionsTabProps> = ({
  courses,
  submissions,
  onGradeSubmission,
  onError,
}) => {
  const [gradingMap, setGradingMap] = useState<
    Record<string, { grade: string; feedback: string }>
  >({});
  const [submissionCourseFilter, setSubmissionCourseFilter] = useState('ALL');
  const [submissionStatusFilter, setSubmissionStatusFilter] = useState('ALL');
  const [submissionSearchQuery, setSubmissionSearchQuery] = useState('');
  const [inspectingSubmissionId, setInspectingSubmissionId] = useState<string | null>(null);

  const filteredSubmissions = useMemo(() => {
    const q = (submissionSearchQuery || '').trim().toLowerCase();
    return submissions.filter((sub) => {
      if (submissionCourseFilter !== 'ALL' && sub.courseCode !== submissionCourseFilter) {
        return false;
      }
      if (submissionStatusFilter === 'PENDING' && sub.status === 'Avaliado') {
        return false;
      }
      if (submissionStatusFilter === 'GRADED' && sub.status !== 'Avaliado') {
        return false;
      }
      if (q) {
        const haystack = [
          sub.studentCode,
          sub.courseCode,
          sub.courseTitle,
          sub.title,
          sub.fileName,
          sub.fileFormat,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [submissions, submissionCourseFilter, submissionStatusFilter, submissionSearchQuery]);

  const handleSaveGrade = (sub: Submission) => {
    const draft = gradingMap[sub.id] || {
      grade: sub.grade || '',
      feedback: sub.feedback || '',
    };
    const finalGrade = String(draft.grade ?? '').trim();
    if (!finalGrade) {
      onError('Indique a nota do trabalho antes de submeter a avaliação.');
      return;
    }
    onError('');
    onGradeSubmission(sub.id, finalGrade, draft.feedback || '');
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-lg text-on-surface tabular-nums">
              Correção de Trabalhos dos Estudantes ({filteredSubmissions.length} de{' '}
              {submissions.length})
            </h2>
            <p className="text-body-sm text-on-surface-variant max-w-prose">
              Aceda aos trabalhos submetidos pelos estudantes (PDF, Word, Excel, PowerPoint e Imagem), inspecione os detalhes e registe a correção com nota e parecer.
            </p>
          </div>
          <div className="flex items-center gap-2 text-label-md font-label tabular-nums">
            <span className="px-3 py-1 rounded-md bg-warning-container text-on-warning-container border border-outline-variant">
              Pendentes: {submissions.filter((s) => s.status !== 'Avaliado').length}
            </span>
            <span className="px-3 py-1 rounded-md bg-success-container text-on-success-container border border-outline-variant">
              Avaliados: {submissions.filter((s) => s.status === 'Avaliado').length}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-on-surface-variant">
              Filtrar por Disciplina
            </label>
            <select
              value={submissionCourseFilter}
              onChange={(e) => setSubmissionCourseFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="ALL">Todas as Disciplinas</option>
              {courses.map((c) => (
                <option key={c.id} value={c.code}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-on-surface-variant">
              Filtrar por Estado
            </label>
            <select
              value={submissionStatusFilter}
              onChange={(e) => setSubmissionStatusFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="ALL">Todos os Estados</option>
              <option value="PENDING">Por Corrigir (Submetido)</option>
              <option value="GRADED">Avaliados</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-on-surface-variant">
              Pesquisar Estudante ou Título
            </label>
            <div className="relative flex items-center">
              <span className="text-on-surface-variant absolute left-3 pointer-events-none flex items-center">
                <Icon name="search" className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={submissionSearchQuery}
                onChange={(e) => setSubmissionSearchQuery(e.target.value)}
                placeholder="Ex: ALN-4821 ou Relatório"
                className="w-full pl-9 pr-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>
      </div>

      {filteredSubmissions.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 text-body-md text-on-surface-variant">
          Nenhum trabalho encontrado com os filtros selecionados.
        </div>
      ) : (
        filteredSubmissions.map((sub) => {
          const draft = gradingMap[sub.id] || {
            grade: sub.grade || '',
            feedback: sub.feedback || '',
          };
          const isInspecting = inspectingSubmissionId === sub.id;
          return (
            <div
              key={sub.id}
              className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-3.5"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-sm bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums">
                    {sub.studentCode}
                  </span>
                  <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                    {sub.courseCode} • {sub.fileFormat}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectingSubmissionId(isInspecting ? null : sub.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-outline-variant bg-surface-container-low text-label-md font-label text-on-surface hover:bg-surface-container cursor-pointer"
                  >
                    <Icon
                      name={isInspecting ? 'visibility_off' : 'folder_open'}
                      className="w-4 h-4"
                    />
                    <span>{isInspecting ? 'Ocultar Detalhes' : 'Abrir Trabalho'}</span>
                  </button>
                  <span
                    className={`px-3 py-1 rounded-md text-label-md font-label ${
                      sub.status === 'Avaliado'
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-warning-container text-on-warning-container'
                    }`}
                  >
                    {sub.status}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <h3 className="font-title text-title-lg text-on-surface">{sub.title}</h3>
                <p className="text-body-sm text-on-surface-variant tabular-nums">
                  Disciplina: <strong>{sub.courseTitle || sub.courseCode}</strong> • Arquivo:{' '}
                  <strong>{sub.fileName}</strong> • Enviado em {sub.submittedAt}
                </p>
                {sub.fileFormat === 'Imagem' && sub.previewUrl && (
                  <div className="pt-2">
                    <img
                      src={sub.previewUrl}
                      alt={sub.title}
                      className="max-h-48 rounded border border-outline-variant object-contain bg-surface-container-low"
                    />
                  </div>
                )}
                {sub.notes && (
                  <p className="text-body-sm text-on-surface-variant mt-1">
                    Observação do estudante: {sub.notes}
                  </p>
                )}
                {sub.status === 'Avaliado' && sub.grade && (
                  <p className="text-label-md font-label text-success mt-1 tabular-nums">
                    Nota atribuída: {sub.grade}
                  </p>
                )}
              </div>

              {isInspecting && (
                <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1.5 text-body-sm text-on-surface">
                  <div className="font-title text-title-md text-on-surface">
                    Ficha de Inspeção do Trabalho
                  </div>
                  <div className="tabular-nums">
                    Estudante: <strong>{sub.studentCode}</strong>
                  </div>
                  <div>
                    Disciplina: <strong>{sub.courseCode}</strong> —{' '}
                    {sub.courseTitle || 'Disciplina'}
                  </div>
                  <div>
                    Ficheiro submetido: <strong>{sub.fileName}</strong> ({sub.fileFormat})
                  </div>
                  <div className="tabular-nums">Data/Hora de envio: {sub.submittedAt}</div>
                  <div>
                    Observações do estudante:{' '}
                    {sub.notes ? sub.notes : 'Sem observações adicionais.'}
                  </div>
                  {sub.feedback && <div>Parecer atual registado: {sub.feedback}</div>}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <input
                  type="text"
                  value={draft.grade}
                  onChange={(e) =>
                    setGradingMap((prev) => ({
                      ...prev,
                      [sub.id]: { ...draft, grade: e.target.value },
                    }))
                  }
                  placeholder="Nota de correção (ex: 18 / 20)"
                  className="px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface focus:outline-none focus:border-primary"
                />
                <input
                  type="text"
                  value={draft.feedback}
                  onChange={(e) =>
                    setGradingMap((prev) => ({
                      ...prev,
                      [sub.id]: { ...draft, feedback: e.target.value },
                    }))
                  }
                  placeholder="Parecer / correção para o estudante..."
                  className="px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => handleSaveGrade(sub)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded bg-success text-on-success text-label-md font-label hover:opacity-90 transition-colors cursor-pointer"
                >
                  <Icon name="grading" className="w-4 h-4" />
                  <span>Guardar Correção</span>
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
