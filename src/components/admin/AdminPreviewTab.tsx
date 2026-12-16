import React, { useMemo, useState } from 'react';
import type { Course, QuizAttempt, Submission, UserAccount } from '../../types';
import {
  STUDENT_ACCOUNT_CODE,
  generateStudentCode,
  matchesStudentCode,
} from '../../utils/storage';
import { StudentWorkspaceView } from '../StudentWorkspaceView';

interface AdminPreviewTabProps {
  accounts: UserAccount[];
  courses: Course[];
  submissions: Submission[];
  quizAttempts: QuizAttempt[];
  previewCourseCode: string;
  onSelectPreviewCourseCode: (code: string) => void;
}

export const AdminPreviewTab: React.FC<AdminPreviewTabProps> = ({
  accounts,
  courses,
  submissions,
  quizAttempts,
  previewCourseCode,
  onSelectPreviewCourseCode,
}) => {
  const [previewStudentCode, setPreviewStudentCode] = useState(STUDENT_ACCOUNT_CODE);
  const [previewModeAll, setPreviewModeAll] = useState(false);
  const [previewSubmissions, setPreviewSubmissions] = useState<Submission[]>([]);
  const [previewQuizAttempts, setPreviewQuizAttempts] = useState<QuizAttempt[]>([]);

  const effectiveStudentCode = (previewStudentCode || STUDENT_ACCOUNT_CODE).trim().toUpperCase();

  const matchedAccount = useMemo(
    () =>
      accounts.find(
        (acc) =>
          acc.role === 'student' &&
          (acc.studentCode || STUDENT_ACCOUNT_CODE).toUpperCase() === effectiveStudentCode
      ) || null,
    [accounts, effectiveStudentCode]
  );

  const combinedPreviewSubmissions = useMemo(
    () =>
      [...previewSubmissions, ...submissions].filter((s) =>
        matchesStudentCode(s.studentCode, effectiveStudentCode)
      ),
    [previewSubmissions, submissions, effectiveStudentCode]
  );

  const combinedPreviewAttempts = useMemo(
    () =>
      [...previewQuizAttempts, ...quizAttempts].filter((a) =>
        matchesStudentCode(a.studentCode, effectiveStudentCode)
      ),
    [previewQuizAttempts, quizAttempts, effectiveStudentCode]
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-surface-container-lowest rounded-lg border border-primary p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <span className="inline-block px-2.5 py-0.5 rounded-sm bg-primary-container text-on-primary-container font-label text-label-sm w-fit">
            SIMULAÇÃO ISOLADA DO ESTUDANTE
          </span>
          <h2 className="font-headline text-headline-lg text-on-surface mt-1">
            Pré-Visualização na Resolução do Estudante
          </h2>
          <p className="text-body-sm text-on-surface-variant max-w-prose">
            Teste o fluxo real do estudante (leituras, vídeos, pesquisas, quiz sequencial até &ldquo;Conquistada&rdquo;, envio de trabalhos em documento ou imagem, boletim e pauta) sem alterar os dados oficiais.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface">
              Código de Estudante Simulado (ALN-XXXX)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={previewStudentCode}
                onChange={(e) => setPreviewStudentCode(e.target.value.toUpperCase())}
                placeholder="ALN-4821"
                className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md font-semibold text-on-surface tabular-nums focus:outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setPreviewStudentCode(generateStudentCode())}
                className="px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-low text-label-md font-label text-on-surface hover:bg-surface-container shrink-0 cursor-pointer"
              >
                Novo Código
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface">
              Disciplina em Simulação
            </label>
            <select
              value={previewCourseCode}
              onChange={(e) => onSelectPreviewCourseCode(e.target.value)}
              className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.code}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <StudentWorkspaceView
        studentCode={effectiveStudentCode}
        studentName={matchedAccount?.fullName}
        studentUsername={matchedAccount?.username}
        studentEmail={matchedAccount?.email}
        courses={courses}
        submissions={combinedPreviewSubmissions}
        quizAttempts={combinedPreviewAttempts}
        selectedCourseCode={previewCourseCode}
        onSelectCourseCode={onSelectPreviewCourseCode}
        isPreview={true}
        previewModeAll={previewModeAll}
        onTogglePreviewModeAll={() => setPreviewModeAll((v) => !v)}
        onSubmitWork={(newSub) => setPreviewSubmissions((prev) => [newSub, ...prev])}
        onRecordQuizAttempt={(attemptRecord) =>
          setPreviewQuizAttempts((prev) => [attemptRecord, ...prev])
        }
        onResetPreview={() => {
          setPreviewSubmissions([]);
          setPreviewQuizAttempts([]);
        }}
      />
    </div>
  );
};
