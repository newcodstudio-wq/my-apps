import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Course, QuizAttempt, QuizItem, Submission } from '../types';
import {
  DOC_EXTENSIONS,
  IMAGE_EXTENSIONS,
  computeHighestQuizScoresByCourse,
  getAttemptScore,
  isItemAssignedToStudent,
} from '../utils/storage';
import { Icon } from './Icon';
import { StudentPautaPanel } from './PautaView';

interface StudentWorkspaceViewProps {
  studentCode: string;
  studentName?: string;
  studentUsername?: string;
  studentEmail?: string;
  courses: Course[];
  submissions: Submission[];
  quizAttempts: QuizAttempt[];
  onSubmitWork: (submission: Submission) => void;
  onRecordQuizAttempt: (attempt: QuizAttempt) => void;
  isPreview?: boolean;
  previewModeAll?: boolean;
  onTogglePreviewModeAll?: () => void;
  selectedCourseCode: string;
  onSelectCourseCode: (code: string) => void;
  onResetPreview?: () => void;
}

export const StudentWorkspaceView: React.FC<StudentWorkspaceViewProps> = ({
  studentCode,
  studentName,
  studentUsername,
  studentEmail,
  courses,
  submissions,
  quizAttempts,
  onSubmitWork,
  onRecordQuizAttempt,
  isPreview = false,
  previewModeAll = false,
  onTogglePreviewModeAll,
  selectedCourseCode,
  onSelectCourseCode,
  onResetPreview,
}) => {
  const [studentTab, setStudentTab] = useState<'disciplinas' | 'trabalhos' | 'notas' | 'pauta'>(
    'disciplinas'
  );
  const [activeReadingId, setActiveReadingId] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [completedReadings, setCompletedReadings] = useState<Record<string, boolean>>({});
  const [completedVideos, setCompletedVideos] = useState<Record<string, boolean>>({});

  const [quizOpenCourseCode, setQuizOpenCourseCode] = useState<string | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizJustConquered, setQuizJustConquered] = useState<{
    courseCode: string;
    quizTitle: string;
    score: number;
    bestScore: number;
    status: string;
  } | null>(null);

  const [workCourseCode, setWorkCourseCode] = useState(
    selectedCourseCode || courses[0]?.code || 'DISC-1042'
  );
  const [workTitle, setWorkTitle] = useState('');
  const [workFile, setWorkFile] = useState<File | null>(null);
  const [workFilePreview, setWorkFilePreview] = useState('');
  const [workNotes, setWorkNotes] = useState('');
  const [workMessage, setWorkMessage] = useState('');
  const workFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (selectedCourseCode) {
      setWorkCourseCode(selectedCourseCode);
    }
  }, [selectedCourseCode]);

  const currentCourse = useMemo(
    () => courses.find((c) => c.code === selectedCourseCode) || courses[0] || null,
    [courses, selectedCourseCode]
  );

  const showAllItems = isPreview && previewModeAll;

  const visibleMaterials = useMemo(() => {
    if (!currentCourse) return [];
    return (currentCourse.materials || []).filter((m) =>
      isItemAssignedToStudent(m, studentCode, showAllItems)
    );
  }, [currentCourse, studentCode, showAllItems]);

  const visibleVideos = useMemo(() => {
    if (!currentCourse) return [];
    return (currentCourse.videos || []).filter((v) =>
      isItemAssignedToStudent(v, studentCode, showAllItems)
    );
  }, [currentCourse, studentCode, showAllItems]);

  const visibleResearchTasks = useMemo(() => {
    if (!currentCourse) return [];
    return (currentCourse.researchTasks || []).filter((t) =>
      isItemAssignedToStudent(t, studentCode, showAllItems)
    );
  }, [currentCourse, studentCode, showAllItems]);

  const currentQuiz = useMemo(() => {
    if (!currentCourse) return null;
    const available = (currentCourse.quizzes || []).filter((q) =>
      isItemAssignedToStudent(q, studentCode, showAllItems)
    );
    return available[0] || currentCourse.quizzes?.[0] || null;
  }, [currentCourse, studentCode, showAllItems]);

  const quizQuestions = Array.isArray(currentQuiz?.questions) ? currentQuiz.questions : [];
  const activeQuestion = quizQuestions[currentQuestionIndex] || null;

  const highestGradesByCourse = useMemo(
    () => computeHighestQuizScoresByCourse(courses, quizAttempts),
    [courses, quizAttempts]
  );

  const bestCourseRecord = currentCourse ? highestGradesByCourse[currentCourse.code] : null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setWorkFile(file);
    setWorkFilePreview('');
    if (!file) return;
    const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
    const isImg =
      IMAGE_EXTENSIONS.includes(ext) || (file.type && file.type.startsWith('image/'));
    if (isImg) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setWorkFilePreview(String(ev.target?.result || ''));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitWorkForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workTitle.trim() || !workFile) {
      setWorkMessage('Preencha o título do trabalho e selecione um arquivo válido.');
      return;
    }
    const name = workFile.name || '';
    const ext = name.split('.').pop()?.toLowerCase() || '';
    const isImage =
      IMAGE_EXTENSIONS.includes(ext) || (workFile.type && workFile.type.startsWith('image/'));

    if (!DOC_EXTENSIONS.includes(ext) && !isImage) {
      setWorkMessage(
        'Formato inválido. Utilize PDF, Word (.doc/.docx), Excel (.xls/.xlsx), PowerPoint (.ppt/.pptx) ou Imagem (JPG, PNG, WEBP, GIF).'
      );
      return;
    }

    const formatLabel = isImage
      ? 'Imagem'
      : ext === 'pdf'
      ? 'PDF'
      : ext.startsWith('doc')
      ? 'Word'
      : ext.startsWith('xls')
      ? 'Excel'
      : 'PowerPoint';

    const courseObj = courses.find((c) => c.code === workCourseCode) || courses[0];
    onSubmitWork({
      id: `sub-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      studentCode,
      courseCode: courseObj?.code || workCourseCode,
      courseTitle: courseObj?.title || 'Disciplina',
      title: workTitle.trim(),
      fileName: name,
      fileFormat: formatLabel,
      previewUrl: isImage ? workFilePreview : '',
      notes: workNotes.trim(),
      submittedAt: new Date().toLocaleString('pt-PT', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'Submetido',
      grade: '',
      feedback: '',
    });

    setWorkTitle('');
    setWorkFile(null);
    setWorkFilePreview('');
    setWorkNotes('');
    setWorkMessage(
      isPreview
        ? 'Trabalho submetido na pré-visualização com sucesso!'
        : 'Trabalho submetido com sucesso!'
    );
    if (workFileInputRef.current) {
      workFileInputRef.current.value = '';
    }
  };

  const startQuizForCourse = (courseCode: string) => {
    setQuizOpenCourseCode(courseCode);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setQuizJustConquered(null);
  };

  const handleSubmitSequentialQuiz = (course: Course, quiz: QuizItem) => {
    const questions = Array.isArray(quiz?.questions) ? quiz.questions : [];
    if (questions.length === 0) return;

    let correctCount = 0;
    questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctIndex) {
        correctCount += 1;
      }
    });
    const autoScore = Math.round((correctCount / questions.length) * 100);

    const attemptRecord: QuizAttempt = {
      id: `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      studentCode,
      courseCode: course.code,
      courseTitle: course.title,
      quizId: quiz.id,
      quizTitle: quiz.title,
      autoScore,
      manualScore: null,
      finalScore: autoScore,
      manualStatus: 'Conquistada',
      feedback: '',
      answers: { ...selectedAnswers },
      submittedAt: new Date().toLocaleString('pt-PT', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    onRecordQuizAttempt(attemptRecord);

    const prevBest = highestGradesByCourse[course.code]?.highestScore ?? 0;
    const nextBest = Math.max(prevBest, autoScore);

    setQuizJustConquered({
      courseCode: course.code,
      quizTitle: quiz.title,
      score: autoScore,
      bestScore: nextBest,
      status: 'Conquistada',
    });
  };

  const canAccessQuiz =
    visibleMaterials.some((m) => !!completedReadings[m.id]) ||
    visibleVideos.some((v) => !!completedVideos[v.id]) ||
    visibleMaterials.length === 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Sub-navegação interna do espaço do estudante */}
      <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-3 flex items-center justify-between gap-3 flex-wrap shadow-sm">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setStudentTab('disciplinas')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-label text-label-md transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              studentTab === 'disciplinas'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <Icon name="menu_book" className="w-4 h-4" />
            <span>Disciplinas</span>
          </button>

          <button
            type="button"
            onClick={() => setStudentTab('trabalhos')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-label text-label-md transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              studentTab === 'trabalhos'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <Icon name="upload_file" className="w-4 h-4" />
            <span className="tabular-nums">Meus Trabalhos ({submissions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setStudentTab('notas')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-label text-label-md transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              studentTab === 'notas'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <Icon name="workspace_premium" className="w-4 h-4" />
            <span>Notas</span>
          </button>

          <button
            type="button"
            onClick={() => setStudentTab('pauta')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-label text-label-md transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              studentTab === 'pauta'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <Icon name="fact_check" className="w-4 h-4" />
            <span>Pauta</span>
          </button>
        </div>

        {isPreview && (
          <div className="flex items-center gap-2 flex-wrap">
            {onTogglePreviewModeAll && (
              <button
                type="button"
                onClick={onTogglePreviewModeAll}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-label-md font-label border transition-colors cursor-pointer ${
                  previewModeAll
                    ? 'bg-secondary-container text-on-secondary-container border-outline-variant'
                    : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:bg-surface-container'
                }`}
              >
                <Icon name="filter_list" className="w-4 h-4" />
                <span>
                  {previewModeAll
                    ? `Modo: Todos os Itens (${studentCode})`
                    : `Modo: Filtrado para ${studentCode}`}
                </span>
              </button>
            )}
            {onResetPreview && (
              <button
                type="button"
                onClick={() => {
                  setCompletedReadings({});
                  setCompletedVideos({});
                  setQuizOpenCourseCode(null);
                  setQuizJustConquered(null);
                  onResetPreview();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-warning-container text-on-warning-container border border-outline-variant text-label-md font-label hover:opacity-90 transition-colors cursor-pointer"
              >
                <Icon name="restart_alt" className="w-4 h-4" />
                <span>Reiniciar Simulação</span>
              </button>
            )}
          </div>
        )}
      </div>

      {studentTab === 'disciplinas' && !currentCourse && (
        <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm text-body-md text-on-surface-variant">
          Nenhuma disciplina disponível no momento.
        </div>
      )}

      {studentTab === 'disciplinas' && currentCourse && (
        <>
          {/* Seletor de disciplinas */}
          <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-5 shadow-sm flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-label text-label-md uppercase tracking-wider text-on-surface-variant">
                Selecionar Disciplina ({courses.length})
              </span>
              <span className="px-2.5 py-0.5 rounded-sm bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums">
                {studentCode}
              </span>
            </div>
            <select
              aria-label="Selecionar disciplina"
              value={currentCourse.code}
              onChange={(e) => {
                const c = courses.find((x) => x.code === e.target.value);
                if (!c) return;
                onSelectCourseCode(c.code);
                setActiveReadingId(null);
                setActiveVideoId(null);
                setQuizOpenCourseCode(null);
                setQuizJustConquered(null);
              }}
              className="w-full px-4 py-3 rounded-md border border-primary bg-surface-container-lowest text-on-surface font-title text-title-md cursor-pointer"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.code}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
          </div>

          {/* Conteúdos do módulo único da disciplina selecionada */}
          <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-outline-variant">
              <div className="flex flex-col gap-1 max-w-prose">
                <span className="font-label text-label-sm text-primary uppercase tabular-nums">
                  {currentCourse.code} · {currentCourse.instructor}
                </span>
                <h2 className="font-headline text-headline-lg text-on-surface text-balance">
                  Módulo Único — {currentCourse.title}
                </h2>
                <p className="text-body-md text-on-surface-variant text-pretty">
                  {currentCourse.description}
                </p>
              </div>
              {bestCourseRecord && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-success-container text-on-success-container text-label-md font-label tabular-nums shrink-0">
                  <Icon name="verified" className="w-4 h-4" />
                  <span>Maior Nota Assumida: {bestCourseRecord.highestScore}%</span>
                </div>
              )}
            </div>

            {/* Materiais de leitura */}
            <div className="flex flex-col gap-3">
              {visibleMaterials.map((mat) => {
                const isOpen = activeReadingId === mat.id;
                const isDone = !!completedReadings[mat.id];
                return (
                  <div
                    key={mat.id}
                    className="rounded-md border border-outline-variant bg-surface-container-low p-5 flex flex-col gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex items-center gap-1.5 font-label text-label-sm uppercase tracking-wider text-primary">
                          <Icon name="description" className="w-4 h-4" />
                          <span>LEITURA • PDF</span>
                        </span>
                        <h3 className="font-title text-title-lg text-on-surface">{mat.title}</h3>
                        <p className="text-body-sm text-on-surface-variant tabular-nums">
                          {mat.pages || 12} págs • {mat.readMinutes || 10} min de leitura
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-label-md font-label shrink-0 ${
                          isDone
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {isDone && <Icon name="check" className="w-3.5 h-3.5" />}
                        <span>{isDone ? 'Concluído' : 'Disponível'}</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveReadingId(isOpen ? null : mat.id)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded bg-surface-container-lowest border border-outline-variant text-label-md font-label text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                      >
                        <Icon
                          name={isOpen ? 'close' : 'chrome_reader_mode'}
                          className="w-4 h-4"
                        />
                        <span>{isOpen ? 'Fechar Leitura' : 'Abrir Ambiente de Leitura'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCompletedReadings((prev) => ({ ...prev, [mat.id]: true }))
                        }
                        className="inline-flex items-center gap-2 px-4 py-2 rounded bg-success text-on-success text-label-md font-label hover:opacity-90 transition-colors cursor-pointer"
                      >
                        <Icon name="check_circle" className="w-4 h-4" />
                        <span>Marcar Leitura Concluída</span>
                      </button>
                    </div>

                    {isOpen && (
                      <div className="p-5 rounded-md bg-surface-container-lowest border border-outline-variant flex flex-col gap-3 text-body-md text-on-surface leading-relaxed">
                        <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-outline-variant">
                          <span className="text-label-sm text-on-surface-variant">
                            Arquivo: {mat.fileName}
                          </span>
                          {mat.fileDataUrl && (
                            <a
                              href={mat.fileDataUrl}
                              download={mat.fileName || 'documento.pdf'}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary-container text-on-primary-container text-label-md font-label hover:opacity-90"
                            >
                              <Icon name="download" className="w-4 h-4" />
                              <span>Abrir / Baixar Arquivo</span>
                            </a>
                          )}
                        </div>
                        <p className="font-semibold text-on-surface max-w-prose">{mat.summary}</p>
                        {(mat.content || []).map((para, idx) => (
                          <p
                            key={idx}
                            className="text-body-md text-on-surface-variant max-w-prose"
                          >
                            {para}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Videoaulas */}
            <div className="flex flex-col gap-3">
              {visibleVideos.map((vid) => {
                const isOpen = activeVideoId === vid.id;
                const isWatched = !!completedVideos[vid.id];
                return (
                  <div
                    key={vid.id}
                    className="rounded-md border border-outline-variant bg-surface-container-lowest p-5 flex flex-col gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex items-center gap-1.5 font-label text-label-sm uppercase tracking-wider text-secondary">
                          <Icon name="smart_display" className="w-4 h-4" />
                          <span>VIDEOAULA</span>
                        </span>
                        <h3 className="font-title text-title-lg text-on-surface">{vid.title}</h3>
                        <p className="text-body-sm text-on-surface-variant tabular-nums">
                          Duração: {vid.duration}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-label-md font-label shrink-0 ${
                          isWatched
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {isWatched && <Icon name="check" className="w-3.5 h-3.5" />}
                        <span>{isWatched ? 'Assistida' : 'Disponível'}</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveVideoId(isOpen ? null : vid.id)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded bg-secondary text-on-secondary text-label-md font-label hover:opacity-90 transition-colors cursor-pointer"
                      >
                        <Icon
                          name={isOpen ? 'visibility_off' : 'play_circle'}
                          className="w-4 h-4"
                        />
                        <span>{isOpen ? 'Ocultar Player' : 'Assistir Videoaula'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCompletedVideos((prev) => ({ ...prev, [vid.id]: true }))
                        }
                        className="inline-flex items-center gap-2 px-4 py-2 rounded border border-outline-variant bg-surface-container-lowest text-label-md font-label text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
                      >
                        <Icon name="task_alt" className="w-4 h-4" />
                        <span>Concluir Vídeo</span>
                      </button>
                    </div>

                    {isOpen && (
                      <div className="flex flex-col gap-2.5 pt-1">
                        <video
                          controls
                          className="w-full rounded-md bg-on-surface max-h-80"
                          src={vid.url}
                        >
                          Seu navegador não suporta reprodução de vídeo.
                        </video>
                        <p className="text-body-sm text-on-surface-variant max-w-prose">
                          {vid.description}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Trabalhos de Pesquisa atribuídos */}
            {visibleResearchTasks.length > 0 && (
              <div className="flex flex-col gap-3">
                {visibleResearchTasks.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-md border border-outline-variant bg-tertiary-container/35 p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex items-center gap-1.5 font-label text-label-sm uppercase tracking-wider text-tertiary">
                          <Icon name="biotech" className="w-4 h-4" />
                          <span>TRABALHO DE PESQUISA</span>
                        </span>
                        <h3 className="font-title text-title-lg text-on-surface">{task.title}</h3>
                        <p className="text-body-sm text-on-surface-variant max-w-prose">
                          {task.description}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-md bg-surface-container-lowest border border-outline-variant text-label-md font-label text-on-surface tabular-nums shrink-0">
                        Prazo: {task.dueDate}
                      </span>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          setWorkCourseCode(currentCourse.code);
                          setWorkTitle(task.title);
                          setStudentTab('trabalhos');
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary text-label-md font-label hover:opacity-90 transition-colors cursor-pointer"
                      >
                        <Icon name="upload_file" className="w-4 h-4" />
                        <span>Submeter Este Trabalho</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quiz sequencial com repetição e retenção da maior nota */}
          {currentQuiz && canAccessQuiz && (
            <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-warning-container text-on-warning-container text-label-md font-label tabular-nums">
                      <Icon name="quiz" className="w-3.5 h-3.5" />
                      <span>
                        Nota mínima: {currentQuiz.minScore || 70}% • Correção Manual &amp; Automática
                      </span>
                    </span>
                    <span className="text-label-sm text-on-surface-variant tabular-nums">
                      {studentCode}
                    </span>
                  </div>
                  <h2 className="font-headline text-headline-md text-on-surface mt-1">
                    {currentQuiz.title}
                  </h2>
                  <p className="text-body-sm text-on-surface-variant">
                    Resolução repetitiva permitida: o sistema atualiza e assume sempre a maior nota alcançada.
                  </p>
                </div>

                {quizOpenCourseCode !== currentCourse.code && (
                  <button
                    type="button"
                    onClick={() => startQuizForCourse(currentCourse.code)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary text-label-lg font-label hover:opacity-90 transition-colors cursor-pointer shrink-0"
                  >
                    <Icon name="play_arrow" className="w-5 h-5" />
                    <span>{bestCourseRecord ? 'Repetir Avaliação' : 'Iniciar Avaliação'}</span>
                  </button>
                )}
              </div>

              {quizJustConquered && quizJustConquered.courseCode === currentCourse.code && (
                <div className="p-4 rounded-md bg-success-container border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-success text-on-success text-label-md font-label w-fit">
                      <Icon name="check_circle" className="w-3.5 h-3.5" />
                      <span>Conquistada</span>
                    </div>
                    <p className="text-title-md font-title text-on-success-container mt-1 tabular-nums">
                      Pontuação desta tentativa: {quizJustConquered.score}% • Maior nota assumida:{' '}
                      {bestCourseRecord?.highestScore ??
                        quizJustConquered.bestScore ??
                        quizJustConquered.score}
                      %
                    </p>
                    <p className="text-body-sm text-on-success-container">
                      Você pode repetir o quiz sempre que desejar; a nota mais alta permanece registrada.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startQuizForCourse(currentCourse.code)}
                    className="px-4 py-2.5 rounded bg-surface-container-lowest border border-outline-variant text-label-md font-label text-on-surface hover:bg-surface-container-low shrink-0 cursor-pointer"
                  >
                    Resolver Novamente
                  </button>
                </div>
              )}

              {quizOpenCourseCode === currentCourse.code && activeQuestion && (
                <div className="flex flex-col gap-4 pt-2">
                  <div>
                    <div className="flex items-center justify-between text-label-md font-label text-on-surface-variant mb-2 tabular-nums">
                      <span>
                        Pergunta {currentQuestionIndex + 1} de {quizQuestions.length}
                      </span>
                      <span>
                        {Math.round(((currentQuestionIndex + 1) / quizQuestions.length) * 100)}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{
                          width: `${((currentQuestionIndex + 1) / quizQuestions.length) * 100}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="rounded-md border border-outline-variant bg-surface-container-low p-5 flex flex-col gap-4">
                    <div className="font-label text-label-sm uppercase tracking-wider text-primary tabular-nums">
                      ETAPA {currentQuestionIndex + 1} • PERGUNTA {currentQuestionIndex + 1}
                    </div>
                    <h3 className="font-title text-title-lg text-on-surface">
                      {currentQuestionIndex + 1}. {activeQuestion.question}
                    </h3>

                    <div className="flex flex-col gap-2.5">
                      {(activeQuestion.options || []).map((opt, optIdx) => {
                        const isSelected = selectedAnswers[currentQuestionIndex] === optIdx;
                        const letter = String.fromCharCode(65 + optIdx);
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [currentQuestionIndex]: optIdx,
                              }))
                            }
                            className={`w-full text-left p-4 rounded-md border transition-colors flex items-start gap-3 cursor-pointer ${
                              isSelected
                                ? 'border-primary bg-primary-container/25 text-on-surface'
                                : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container text-on-surface-variant'
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-full border flex items-center justify-center text-label-sm mt-0.5 shrink-0 ${
                                isSelected
                                  ? 'border-primary bg-primary text-on-primary'
                                  : 'border-outline text-on-surface-variant'
                              }`}
                            >
                              {isSelected && <Icon name="check" className="w-3 h-3" />}
                            </span>
                            <span className="text-body-md text-on-surface">
                              <strong>{letter})</strong> {opt}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    {currentQuestionIndex > 0 && (
                      <button
                        type="button"
                        onClick={() => setCurrentQuestionIndex((i) => Math.max(0, i - 1))}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-3 rounded border border-outline-variant bg-surface-container-lowest text-label-lg font-label text-on-surface hover:bg-surface-container-low cursor-pointer"
                      >
                        <Icon name="chevron_left" className="w-4 h-4" />
                        <span>Pergunta Anterior</span>
                      </button>
                    )}

                    {currentQuestionIndex < quizQuestions.length - 1 ? (
                      <button
                        type="button"
                        disabled={selectedAnswers[currentQuestionIndex] === undefined}
                        onClick={() => setCurrentQuestionIndex((i) => i + 1)}
                        className={`w-full inline-flex items-center justify-center gap-1.5 py-3 rounded text-label-lg font-label transition-colors cursor-pointer ${
                          selectedAnswers[currentQuestionIndex] === undefined
                            ? 'bg-surface-container-high text-on-surface-variant opacity-60 cursor-not-allowed'
                            : 'bg-secondary text-on-secondary hover:opacity-90'
                        }`}
                      >
                        <span>Concluir Pergunta {currentQuestionIndex + 1} &amp; Próxima</span>
                        <Icon name="chevron_right" className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={selectedAnswers[currentQuestionIndex] === undefined}
                        onClick={() => handleSubmitSequentialQuiz(currentCourse, currentQuiz)}
                        className={`w-full inline-flex items-center justify-center gap-2 py-3.5 rounded text-label-lg font-label transition-colors cursor-pointer ${
                          selectedAnswers[currentQuestionIndex] === undefined
                            ? 'bg-surface-container-high text-on-surface-variant opacity-60 cursor-not-allowed'
                            : 'bg-success text-on-success hover:opacity-90 shadow-sm'
                        }`}
                      >
                        <Icon name="check_circle" className="w-4 h-4" />
                        <span>Submeter</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {studentTab === 'trabalhos' && (
        <div className="flex flex-col gap-6">
          {/* Formulário de envio de trabalho */}
          <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="inline-block px-2.5 py-0.5 rounded-sm bg-secondary-container text-on-secondary-container font-label text-label-sm w-fit tabular-nums">
                {studentCode}
              </span>
              <h2 className="font-headline text-headline-lg text-on-surface mt-1">
                Submeter Trabalho
              </h2>
              <p className="text-body-sm text-on-surface-variant">
                Formatos aceitos: PDF, Word (.doc/.docx), Excel (.xls/.xlsx), PowerPoint (.ppt/.pptx) e Imagem (JPG, PNG, WEBP, GIF).
              </p>
            </div>

            <form onSubmit={handleSubmitWorkForm} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-md text-on-surface">Disciplina</label>
                <select
                  value={workCourseCode}
                  onChange={(e) => setWorkCourseCode(e.target.value)}
                  className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-md text-on-surface">
                  Título do Trabalho
                </label>
                <input
                  type="text"
                  value={workTitle}
                  onChange={(e) => setWorkTitle(e.target.value)}
                  placeholder="Ex: Relatório Final, Esquema ou Fotografia do Trabalho"
                  className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-md text-on-surface">
                  Arquivo do Trabalho (Documento ou Imagem)
                </label>
                <input
                  ref={workFileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif,.bmp,.heic,.heif,image/*"
                  onChange={handleFileChange}
                  className="w-full text-body-md text-on-surface-variant file:mr-3 file:py-2 file:px-4 file:rounded file:border-0 file:text-label-md file:font-label file:bg-primary-container file:text-on-primary-container hover:file:opacity-90 cursor-pointer"
                />
                {workFilePreview && (
                  <div className="mt-2 p-3 rounded-md border border-outline-variant bg-surface-container-low inline-block w-fit">
                    <div className="text-label-md font-label text-on-surface-variant mb-1.5">
                      Pré-visualização da Imagem:
                    </div>
                    <img
                      src={workFilePreview}
                      alt="Pré-visualização do trabalho em imagem"
                      className="max-h-48 rounded border border-outline-variant object-contain bg-surface-container-lowest"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-md text-on-surface">
                  Observações (opcional)
                </label>
                <textarea
                  rows={3}
                  value={workNotes}
                  onChange={(e) => setWorkNotes(e.target.value)}
                  placeholder="Comentários adicionais sobre o trabalho..."
                  className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>

              {workMessage && (
                <div className="p-3.5 rounded-md bg-primary-container/50 border border-outline-variant text-label-md font-label text-on-primary-container">
                  {workMessage}
                </div>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded bg-primary hover:opacity-90 text-on-primary font-label text-label-lg transition-colors cursor-pointer"
              >
                <Icon name="upload" className="w-4 h-4" />
                <span>Enviar Trabalho</span>
              </button>
            </form>
          </div>

          {/* Lista de trabalhos submetidos */}
          <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-headline-md text-on-surface tabular-nums">
                Meus Trabalhos ({submissions.length})
              </h3>
              <span className="text-label-sm text-on-surface-variant tabular-nums">
                {studentCode}
              </span>
            </div>

            {submissions.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">Nenhum trabalho enviado ainda.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-md border border-outline-variant bg-surface-container-low flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-label text-label-sm text-primary tabular-nums">
                        {sub.courseCode} • {sub.fileFormat}
                      </span>
                      <span
                        className={`px-3 py-0.5 rounded-md text-label-md font-label ${
                          sub.status === 'Avaliado'
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-warning-container text-on-warning-container'
                        }`}
                      >
                        {sub.status === 'Avaliado' ? 'Avaliado' : 'Por avaliar'}
                      </span>
                    </div>
                    <h4 className="font-title text-title-md text-on-surface">{sub.title}</h4>
                    <p className="text-body-sm text-on-surface-variant tabular-nums">
                      Arquivo: {sub.fileName} • Enviado em {sub.submittedAt}
                    </p>
                    {sub.fileFormat === 'Imagem' && sub.previewUrl && (
                      <div className="pt-1">
                        <img
                          src={sub.previewUrl}
                          alt={sub.title}
                          className="max-h-44 rounded border border-outline-variant object-contain bg-surface-container-lowest"
                        />
                      </div>
                    )}
                    {sub.status === 'Avaliado' && sub.grade ? (
                      <p className="text-label-md font-label text-success pt-1 tabular-nums">
                        A sua nota é {sub.grade}
                      </p>
                    ) : (
                      <p className="text-label-md font-label text-on-warning-container pt-1">
                        Trabalho por avaliar
                      </p>
                    )}
                    {sub.status === 'Avaliado' && sub.feedback && (
                      <p className="text-body-sm text-on-surface bg-surface-container-lowest border border-outline-variant p-3 rounded">
                        Parecer do Administrador: {sub.feedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {studentTab === 'notas' && (
        <div className="flex flex-col gap-6">
          {/* Resumo de desempenho */}
          <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-primary tabular-nums">
                  {studentCode}
                </span>
                <h2 className="font-headline text-headline-lg text-on-surface">
                  Boletim de Notas &amp; Desempenho
                </h2>
                <p className="text-body-sm text-on-surface-variant max-w-prose">
                  Nos quizzes repetitivos, o sistema assume e exibe automaticamente a maior nota alcançada por disciplina.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
              <div className="p-4 rounded-md bg-secondary-container/50 border border-outline-variant flex flex-col gap-1">
                <div className="text-label-md font-label text-on-secondary-container">
                  Disciplinas Inscritas
                </div>
                <div className="font-headline text-display-lg-mobile text-on-surface tabular-nums">
                  {courses.length}
                </div>
              </div>
              <div className="p-4 rounded-md bg-success-container/60 border border-outline-variant flex flex-col gap-1">
                <div className="text-label-md font-label text-on-success-container">
                  Quizzes Conquistados
                </div>
                <div className="font-headline text-display-lg-mobile text-on-surface tabular-nums">
                  {Object.values(highestGradesByCourse).filter(Boolean).length}
                </div>
              </div>
              <div className="p-4 rounded-md bg-tertiary-container/60 border border-outline-variant flex flex-col gap-1">
                <div className="text-label-md font-label text-on-tertiary-container">
                  Trabalhos Avaliados
                </div>
                <div className="font-headline text-display-lg-mobile text-on-surface tabular-nums">
                  {submissions.filter((s) => s.status === 'Avaliado').length} / {submissions.length}
                </div>
              </div>
            </div>
          </div>

          {/* Maiores notas assumidas nos quizzes */}
          <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
            <h3 className="font-headline text-headline-md text-on-surface">
              Maiores Notas Assumidas nos Quizzes por Disciplina
            </h3>

            <div className="flex flex-col gap-3">
              {courses.map((course) => {
                const record = highestGradesByCourse[course.code];
                return (
                  <div
                    key={course.id}
                    className="p-4 rounded-md border border-outline-variant bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-label text-label-sm text-primary tabular-nums">
                        {course.code}
                      </span>
                      <h4 className="font-title text-title-md text-on-surface">{course.title}</h4>
                      <p className="text-body-sm text-on-surface-variant tabular-nums">
                        {record
                          ? `${record.attemptsCount} tentativa(s) realizada(s) • Estado: ${record.latestStatus}`
                          : 'Nenhuma tentativa registrada ainda'}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {record ? (
                        <span className="px-3.5 py-1.5 rounded-md bg-success-container text-on-success-container text-label-md font-label tabular-nums">
                          Nota Mais Alta: {record.highestScore}%
                        </span>
                      ) : (
                        <span className="px-3.5 py-1.5 rounded-md bg-surface-container text-on-surface-variant text-label-md font-label">
                          Sem nota
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Notas de trabalhos submetidos */}
          <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
            <h3 className="font-headline text-headline-md text-on-surface">
              Notas de Trabalhos Submetidos
            </h3>
            {submissions.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">Nenhum trabalho submetido.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {submissions.map((sub) => {
                  const isGraded =
                    sub.status === 'Avaliado' && !!String(sub.grade || '').trim();
                  return (
                    <div
                      key={sub.id}
                      className="p-4 rounded-md border border-outline-variant bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex flex-col gap-0.5">
                        <div className="font-label text-label-sm text-primary tabular-nums">
                          {sub.courseCode} • {sub.fileFormat}
                        </div>
                        <div className="font-title text-title-md text-on-surface">{sub.title}</div>
                        {sub.status === 'Avaliado' && sub.feedback && (
                          <p className="text-body-sm text-on-surface-variant mt-1">
                            Parecer: {sub.feedback}
                          </p>
                        )}
                      </div>
                      <span
                        className={`px-3 py-1 rounded-md text-label-md font-label self-start sm:self-center shrink-0 tabular-nums ${
                          isGraded
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-warning-container text-on-warning-container'
                        }`}
                      >
                        {isGraded ? `A sua nota é ${sub.grade}` : 'Trabalho por avaliar'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Histórico de tentativas de quizzes */}
          <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-4">
            <h3 className="font-headline text-headline-md text-on-surface tabular-nums">
              Histórico de Tentativas de Quizzes ({quizAttempts.length})
            </h3>
            {quizAttempts.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">
                Nenhuma tentativa registrada até o momento.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {quizAttempts.map((att) => (
                  <div
                    key={att.id}
                    className="p-4 rounded-md border border-outline-variant bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-0.5">
                      <div className="font-label text-label-sm text-primary tabular-nums">
                        {att.courseCode} • {att.submittedAt}
                      </div>
                      <div className="font-title text-title-md text-on-surface">
                        {att.quizTitle}
                      </div>
                      {att.feedback && (
                        <div className="text-body-sm text-on-surface-variant mt-0.5">
                          Comentário do Professor: {att.feedback}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-3 py-1 rounded bg-success-container text-on-success-container text-label-md font-label">
                        {att.manualStatus || 'Conquistada'}
                      </span>
                      <span className="px-3 py-1 rounded bg-secondary text-on-secondary text-label-md font-label tabular-nums">
                        {getAttemptScore(att)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {studentTab === 'pauta' && (
        <StudentPautaPanel
          studentCode={studentCode}
          studentName={studentName}
          studentUsername={studentUsername}
          studentEmail={studentEmail}
          courses={courses}
          submissions={submissions}
          quizAttempts={quizAttempts}
        />
      )}
    </div>
  );
};
