export interface MaterialItem {
  id: string;
  title: string;
  fileName: string;
  pages?: number;
  readMinutes?: number;
  summary: string;
  content: string[];
  fileDataUrl?: string;
  assignedTo: string[];
}

export interface VideoItem {
  id: string;
  title: string;
  duration: string;
  url: string;
  description: string;
  assignedTo: string[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface QuizItem {
  id: string;
  title: string;
  minScore: number;
  assignedTo: string[];
  questions: QuizQuestion[];
}

export interface ResearchTask {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  assignedTo: string[];
}

export interface Course {
  id: string;
  code: string;
  title: string;
  description: string;
  instructor: string;
  createdAt: string;
  materials: MaterialItem[];
  videos: VideoItem[];
  quizzes: QuizItem[];
  researchTasks: ResearchTask[];
}

export interface Submission {
  id: string;
  studentCode: string;
  courseCode: string;
  courseTitle: string;
  title: string;
  fileName: string;
  fileFormat: string;
  previewUrl: string;
  notes: string;
  submittedAt: string;
  status: string;
  grade: string;
  feedback: string;
}

export interface QuizAttempt {
  id: string;
  studentCode: string;
  courseCode: string;
  courseTitle: string;
  quizId: string;
  quizTitle: string;
  autoScore: number;
  manualScore: number | null;
  finalScore: number;
  manualStatus: string;
  feedback: string;
  answers: Record<number, number>;
  submittedAt: string;
}

export interface AppState {
  courses: Course[];
  submissions: Submission[];
  quizAttempts: QuizAttempt[];
}

export interface UserAccount {
  id: string;
  username: string;
  fullName: string;
  email: string;
  password: string;
  role: 'admin' | 'student';
  studentCode?: string;
  createdAt: string;
  isBuiltIn?: boolean;
}

export interface AuthUser {
  role: 'admin' | 'student';
  username: string;
  fullName?: string;
  email?: string;
  studentCode?: string;
}
