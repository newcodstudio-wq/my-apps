import type {
  AppState,
  Course,
  QuizAttempt,
  QuizQuestion,
  Submission,
  UserAccount,
} from '../types';

export const STORAGE_KEY = 'academia_core_state_v2';
export const ACCOUNTS_STORAGE_KEY = 'academia_core_accounts_v1';
export const DEFAULT_VIDEO_URL = 'https://www.w3schools.com/html/mov_bbb.mp4';
const MAX_PREVIEW_DATA_URL_LENGTH = 180000;

export const DOC_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'];
export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'heic', 'heif'];
export const VIDEO_EXTENSIONS = ['mp4', 'webm', 'ogg', 'mov'];
export const IMPORT_DOC_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt'];

export const STUDENT_ACCOUNT_CODE = 'ALN-4821';

const DEFAULT_ACCOUNTS: UserAccount[] = [
  {
    id: 'builtin-admin',
    username: 'Admin',
    fullName: 'Administrador Académico',
    email: 'admin@academiacore.edu',
    password: '1234',
    role: 'admin',
    createdAt: '2026-12-01',
    isBuiltIn: true,
  },
  {
    id: 'builtin-stud',
    username: 'stud',
    fullName: 'Estudante Padrão',
    email: 'estudante@academiacore.edu',
    password: '1234',
    role: 'student',
    studentCode: STUDENT_ACCOUNT_CODE,
    createdAt: '2026-12-01',
    isBuiltIn: true,
  },
];

export const generateDisciplineCode = (existingCodes: string[] = []): string => {
  const used = new Set(existingCodes);
  let code = '';
  do {
    const num = Math.floor(1000 + Math.random() * 9000);
    code = `DISC-${num}`;
  } while (used.has(code));
  return code;
};

export const generateStudentCode = (existingCodes: string[] = []): string => {
  const used = new Set(existingCodes);
  let code = '';
  do {
    const num = Math.floor(1000 + Math.random() * 9000);
    code = `ALN-${num}`;
  } while (used.has(code));
  return code;
};

export const normalizeQuizQuestion = (
  rawQ: Partial<QuizQuestion> | Record<string, unknown> | null | undefined,
  index = 0
): QuizQuestion => {
  const source = (rawQ && typeof rawQ === 'object' ? rawQ : {}) as Record<string, unknown>;
  const rawOptions = source.options;
  const safeOptions: string[] =
    Array.isArray(rawOptions) && rawOptions.length > 0
      ? rawOptions.slice(0, 4).map((opt: unknown, optIdx: number) => {
          const txt = String(opt ?? '').trim();
          return txt || `Alternativa ${String.fromCharCode(65 + optIdx)}`;
        })
      : ['Alternativa A', 'Alternativa B', 'Alternativa C', 'Alternativa D'];

  while (safeOptions.length < 4) {
    safeOptions.push(`Alternativa ${String.fromCharCode(65 + safeOptions.length)}`);
  }

  const numericCorrect = Number(source.correctIndex);
  const validCorrect =
    Number.isInteger(numericCorrect) && numericCorrect >= 0 && numericCorrect < safeOptions.length
      ? numericCorrect
      : 0;

  const questionText = String(source.question ?? '').trim() || `Questão ${index + 1}`;

  return {
    id: source.id ? String(source.id) : `q-norm-${Date.now()}-${index}`,
    question: questionText,
    options: safeOptions,
    correctIndex: validCorrect,
  };
};

export const isItemAssignedToStudent = (
  item: { assignedTo?: string[] } | null | undefined,
  studentCode: string | undefined,
  showAllInPreview = false
): boolean => {
  if (showAllInPreview) return true;
  const assigned = Array.isArray(item?.assignedTo) ? item.assignedTo : [];
  if (assigned.length === 0) return true;
  const codeUpper = String(studentCode || '').toUpperCase().trim();
  return codeUpper ? assigned.includes(codeUpper) : false;
};

export const matchesStudentCode = (
  recordStudentCode: string | undefined,
  targetStudentCode: string
): boolean => {
  const target = (targetStudentCode || STUDENT_ACCOUNT_CODE).toUpperCase().trim();
  const normalizedRecord = (recordStudentCode || '').toUpperCase().trim();
  if (target === STUDENT_ACCOUNT_CODE) {
    return !normalizedRecord || normalizedRecord === STUDENT_ACCOUNT_CODE;
  }
  return normalizedRecord === target;
};

export const getAttemptScore = (
  attempt: Pick<QuizAttempt, 'finalScore' | 'autoScore'>
): number => {
  return Number.isFinite(Number(attempt.finalScore))
    ? Number(attempt.finalScore)
    : Number(attempt.autoScore) || 0;
};

export interface HighestQuizRecord {
  highestScore: number;
  attemptsCount: number;
  latestStatus: string;
}

export const computeHighestQuizScoresByCourse = (
  courses: Course[],
  quizAttempts: QuizAttempt[]
): Record<string, HighestQuizRecord | null> => {
  const map: Record<string, HighestQuizRecord | null> = {};
  courses.forEach((c) => {
    const attemptsForCourse = quizAttempts.filter((a) => a.courseCode === c.code);
    if (attemptsForCourse.length > 0) {
      const best = attemptsForCourse.reduce((maxVal, item) => {
        const score = getAttemptScore(item);
        return score > maxVal ? score : maxVal;
      }, 0);
      map[c.code] = {
        highestScore: best,
        attemptsCount: attemptsForCourse.length,
        latestStatus: attemptsForCourse[0]?.manualStatus || 'Conquistada',
      };
    } else {
      map[c.code] = null;
    }
  });
  return map;
};

export const DEFAULT_STATE: AppState = {
  courses: [
    {
      id: 'course-1',
      code: 'DISC-1042',
      title: 'Arquitetura de Sistemas e Dados',
      description:
        'Fundamentos estruturais, modelagem relacional, fluxo de informações e boas práticas de engenharia de software.',
      instructor: 'Coordenação Académica',
      createdAt: '2026-12-01',
      materials: [
        {
          id: 'mat-1',
          title: 'Manual Técnico em PDF: Arquitetura e Fluxo de Dados',
          fileName: 'arquitetura-sistemas-dados-manual.pdf',
          pages: 16,
          readMinutes: 12,
          summary:
            'Este manual aborda a separação em camadas, padrões de persistência, integridade referencial, segurança de autenticação e estratégias de escalabilidade horizontal e vertical.',
          content: [
            '1. Introdução à Arquitetura Modular: Sistemas modernos organizam suas responsabilidades em camadas bem definidas de apresentação, regras de negócio e persistência.',
            '2. Fluxo de Dados e Integridade: Cada entidade possui um identificador único imutável que garante rastreabilidade entre módulos e evita colisões de registro.',
            '3. Boas Práticas de Submissão e Auditoria: Documentos e evidências visuais podem ser submetidos em PDF, Word, Excel, PowerPoint ou Imagem.',
          ],
          assignedTo: [],
        },
      ],
      videos: [
        {
          id: 'vid-1',
          title: 'Aula Introdutória: Arquitetura de Sistemas e Dados',
          duration: '18 min',
          url: DEFAULT_VIDEO_URL,
          description:
            'Visão geral dos componentes principais, ciclo de vida das requisições e organização de módulos académicos.',
          assignedTo: [],
        },
      ],
      quizzes: [
        {
          id: 'quiz-1',
          title: 'Quiz de Verificação — Arquitetura de Sistemas e Dados',
          minScore: 70,
          assignedTo: [],
          questions: [
            {
              id: 'q-1',
              question: 'Qual é o foco principal da disciplina "Arquitetura de Sistemas e Dados"?',
              options: [
                'Compreender os fundamentos e aplicar na prática académica',
                'Substituir a leitura e o estudo por tentativa aleatória',
                'Ignorar os critérios técnicos do manual base',
                'Encerrar o curso sem concluir as atividades',
              ],
              correctIndex: 0,
            },
            {
              id: 'q-2',
              question: 'Quais formatos são aceitos na área de submissão de trabalhos?',
              options: [
                'Apenas arquivos executáveis (.exe)',
                'PDF, Word, Excel, PowerPoint e Imagem',
                'Apenas arquivos de áudio sem legenda',
                'Apenas arquivos temporários do sistema',
              ],
              correctIndex: 1,
            },
          ],
        },
      ],
      researchTasks: [
        {
          id: 'task-1',
          title: 'Estudo de Caso: Modelagem ou Diagrama de Fluxo de Dados',
          description:
            'Elabore um relatório ou diagrama técnico descrevendo a arquitetura de um sistema modular e envie em PDF, Word, Excel, PowerPoint ou Imagem.',
          dueDate: '2026-12-30',
          assignedTo: [],
        },
      ],
    },
    {
      id: 'course-2',
      code: 'DISC-2085',
      title: 'Gestão de Projetos e Metodologias Ágeis',
      description:
        'Planeamento iterativo, controle de entregas, indicadores de qualidade e governança de equipas.',
      instructor: 'Coordenação Académica',
      createdAt: '2026-12-05',
      materials: [
        {
          id: 'mat-2',
          title: 'Guia Prático em PDF: Planeamento Iterativo e Entregas',
          fileName: 'guia-metodologias-ageis.pdf',
          pages: 14,
          readMinutes: 10,
          summary:
            'Guia completo sobre ciclos curtos de entrega, priorização de backlog, gestão de riscos e métricas de desempenho.',
          content: [
            '1. Ciclos Iterativos: Dividir entregas complexas em incrementos validáveis reduz riscos e melhora a previsibilidade.',
            '2. Papéis e Responsabilidades: A clareza na definição de critérios de aceitação assegura alinhamento entre execução e revisão.',
            '3. Documentação e Evidências: Relatórios, quadros ou capturas de planeamento podem ser anexados conforme a necessidade.',
          ],
          assignedTo: [],
        },
      ],
      videos: [
        {
          id: 'vid-2',
          title: 'Aula 01: Fundamentos de Gestão Ágil',
          duration: '22 min',
          url: DEFAULT_VIDEO_URL,
          description: 'Como estruturar cronogramas iterativos e acompanhar entregas de forma objetiva.',
          assignedTo: [],
        },
      ],
      quizzes: [
        {
          id: 'quiz-2',
          title: 'Quiz de Verificação — Gestão de Projetos',
          minScore: 70,
          assignedTo: [],
          questions: [
            {
              id: 'q-201',
              question: 'Qual é a principal vantagem do planeamento iterativo?',
              options: [
                'Eliminar qualquer tipo de revisão',
                'Permitir entregas incrementais com validação contínua',
                'Aumentar a complexidade sem controle',
                'Adiar todos os testes para o final do ano',
              ],
              correctIndex: 1,
            },
            {
              id: 'q-202',
              question: 'O que define um critério de aceitação eficaz?',
              options: [
                'Regras vagas e subjetivas',
                'Condições objetivas e verificáveis para validar uma entrega',
                'Ausência de documentação',
                'Apenas opiniões informais',
              ],
              correctIndex: 1,
            },
          ],
        },
      ],
      researchTasks: [],
    },
  ],
  submissions: [
    {
      id: 'sub-2',
      studentCode: 'ALN-4821',
      courseCode: 'DISC-2085',
      courseTitle: 'Gestão de Projetos e Metodologias Ágeis',
      title: 'Matriz de Riscos e Cronograma',
      fileName: 'cronograma-projeto-aln4821.xlsx',
      fileFormat: 'Excel',
      previewUrl: '',
      notes: 'Planilha com etapas e indicadores.',
      submittedAt: '2026-12-15 14:05',
      status: 'Submetido',
      grade: '',
      feedback: '',
    },
  ],
  quizAttempts: [],
};

const normalizeCourseRecord = (raw: unknown, idx: number): Course | null => {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Partial<Course>;
  const code = String(c.code || '').trim();
  const title = String(c.title || '').trim();
  if (!code || !title) return null;

  return {
    id: String(c.id || `course-norm-${idx}`),
    code,
    title,
    description: String(c.description || ''),
    instructor: String(c.instructor || 'Coordenação Académica'),
    createdAt: String(c.createdAt || new Date().toISOString().slice(0, 10)),
    materials: Array.isArray(c.materials) ? c.materials : [],
    videos: Array.isArray(c.videos) ? c.videos : [],
    quizzes: Array.isArray(c.quizzes) ? c.quizzes : [],
    researchTasks: Array.isArray(c.researchTasks) ? c.researchTasks : [],
  };
};

const normalizeSubmissionRecord = (raw: unknown): Submission | null => {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<Submission>;
  if (!s.id || s.id === 'sub-1') return null;
  return {
    id: String(s.id),
    studentCode: String(s.studentCode || STUDENT_ACCOUNT_CODE).toUpperCase().trim(),
    courseCode: String(s.courseCode || ''),
    courseTitle: String(s.courseTitle || ''),
    title: String(s.title || 'Trabalho'),
    fileName: String(s.fileName || ''),
    fileFormat: String(s.fileFormat || 'PDF'),
    previewUrl: String(s.previewUrl || ''),
    notes: String(s.notes || ''),
    submittedAt: String(s.submittedAt || ''),
    status: String(s.status || 'Submetido'),
    grade: String(s.grade || ''),
    feedback: String(s.feedback || ''),
  };
};

const normalizeQuizAttemptRecord = (raw: unknown): QuizAttempt | null => {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Partial<QuizAttempt>;
  if (!a.id) return null;
  return {
    id: String(a.id),
    studentCode: String(a.studentCode || STUDENT_ACCOUNT_CODE).toUpperCase().trim(),
    courseCode: String(a.courseCode || ''),
    courseTitle: String(a.courseTitle || ''),
    quizId: String(a.quizId || ''),
    quizTitle: String(a.quizTitle || 'Quiz'),
    autoScore: Number(a.autoScore) || 0,
    manualScore: a.manualScore === null || a.manualScore === undefined ? null : Number(a.manualScore),
    finalScore: Number.isFinite(Number(a.finalScore)) ? Number(a.finalScore) : Number(a.autoScore) || 0,
    manualStatus: String(a.manualStatus || 'Conquistada'),
    feedback: String(a.feedback || ''),
    answers: a.answers && typeof a.answers === 'object' ? a.answers : {},
    submittedAt: String(a.submittedAt || ''),
  };
};

const sanitizeStateForStorage = (data: AppState): AppState => {
  try {
    const cleanCourses = (data?.courses || []).map((c) => ({
      ...c,
      materials: (c.materials || []).map((m) => ({
        ...m,
        fileDataUrl:
          m.fileDataUrl && m.fileDataUrl.length < MAX_PREVIEW_DATA_URL_LENGTH
            ? m.fileDataUrl
            : '',
      })),
      videos: (c.videos || []).map((v) => ({
        ...v,
        url: v.url && v.url.startsWith('blob:') ? DEFAULT_VIDEO_URL : v.url,
      })),
    }));

    const cleanSubmissions = (data?.submissions || []).map((s) => ({
      ...s,
      previewUrl:
        s.previewUrl && s.previewUrl.length < MAX_PREVIEW_DATA_URL_LENGTH
          ? s.previewUrl
          : '',
    }));

    return {
      courses: cleanCourses,
      submissions: cleanSubmissions,
      quizAttempts: Array.isArray(data?.quizAttempts) ? data.quizAttempts : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
};

export const normalizeRestoredState = (raw: unknown): AppState => {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Formato de estado inválido.');
  }
  const parsed = raw as Record<string, unknown>;
  if (!Array.isArray(parsed.courses)) {
    throw new Error('Estrutura de disciplinas inválida.');
  }

  const normalizedCourses = parsed.courses
    .map((c, idx) => normalizeCourseRecord(c, idx))
    .filter((c): c is Course => c !== null);

  const normalizedSubmissions = Array.isArray(parsed.submissions)
    ? parsed.submissions
        .map(normalizeSubmissionRecord)
        .filter((s): s is Submission => s !== null)
    : [];

  const normalizedAttempts = Array.isArray(parsed.quizAttempts)
    ? parsed.quizAttempts
        .map(normalizeQuizAttemptRecord)
        .filter((a): a is QuizAttempt => a !== null)
    : [];

  return sanitizeStateForStorage({
    courses: normalizedCourses,
    submissions: normalizedSubmissions,
    quizAttempts: normalizedAttempts,
  });
};

export const safeLoadState = (): AppState => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_STATE;

    const courses = Array.isArray(parsed.courses)
      ? parsed.courses
          .map((c, idx) => normalizeCourseRecord(c, idx))
          .filter((c): c is Course => c !== null)
      : DEFAULT_STATE.courses;

    const submissions = Array.isArray(parsed.submissions)
      ? parsed.submissions
          .map(normalizeSubmissionRecord)
          .filter((s): s is Submission => s !== null)
      : DEFAULT_STATE.submissions;

    const quizAttempts = Array.isArray(parsed.quizAttempts)
      ? parsed.quizAttempts
          .map(normalizeQuizAttemptRecord)
          .filter((a): a is QuizAttempt => a !== null)
      : [];

    return { courses, submissions, quizAttempts };
  } catch {
    return DEFAULT_STATE;
  }
};

export const safeSaveState = (data: AppState): void => {
  try {
    const sanitized = sanitizeStateForStorage(data);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    try {
      const minimal: AppState = {
        courses: data?.courses || DEFAULT_STATE.courses,
        submissions: (data?.submissions || []).map((s) => ({ ...s, previewUrl: '' })),
        quizAttempts: data?.quizAttempts || [],
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(minimal));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
};

export const safeLoadAccounts = (): UserAccount[] => {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return DEFAULT_ACCOUNTS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_ACCOUNTS;

    const merged = [...DEFAULT_ACCOUNTS];
    parsed.forEach((acc: unknown) => {
      if (!acc || typeof acc !== 'object') return;
      const candidate = acc as Partial<UserAccount>;
      if (!candidate.username || !candidate.password) return;
      const idx = merged.findIndex(
        (m) => m.username.toLowerCase() === candidate.username!.toLowerCase()
      );
      if (idx >= 0) {
        merged[idx] = {
          ...merged[idx],
          ...candidate,
          role: merged[idx].role,
          isBuiltIn: merged[idx].isBuiltIn,
        };
      } else if (candidate.id && candidate.fullName && candidate.email) {
        merged.push({
          id: String(candidate.id),
          username: String(candidate.username),
          fullName: String(candidate.fullName),
          email: String(candidate.email),
          password: String(candidate.password),
          role: candidate.role === 'admin' ? 'admin' : 'student',
          studentCode: candidate.studentCode ? String(candidate.studentCode) : undefined,
          createdAt: String(candidate.createdAt || ''),
          isBuiltIn: false,
        });
      }
    });
    return merged;
  } catch {
    return DEFAULT_ACCOUNTS;
  }
};

export const safeSaveAccounts = (accounts: UserAccount[]): void => {
  try {
    window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors gracefully
  }
};
