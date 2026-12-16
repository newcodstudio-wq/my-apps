import React, { useEffect, useState } from 'react';
import type { Course } from '../../types';
import { DEFAULT_VIDEO_URL, generateDisciplineCode } from '../../utils/storage';
import { Icon } from '../Icon';

interface AdminCoursesTabProps {
  courses: Course[];
  onCreateCourse: (course: Course) => void;
  onUpdateCourse: (
    courseId: string,
    updates: { title: string; description: string; instructor: string }
  ) => void;
  onDeleteCourse: (course: Course) => void;
  onPreviewCourse: (courseCode: string) => void;
  onNotify: (message: string) => void;
}

export const AdminCoursesTab: React.FC<AdminCoursesTabProps> = ({
  courses,
  onCreateCourse,
  onUpdateCourse,
  onDeleteCourse,
  onPreviewCourse,
  onNotify,
}) => {
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseDesc, setNewCourseDesc] = useState('');
  const [newCourseInstructor, setNewCourseInstructor] = useState('Coordenação Académica');
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editCourseDraft, setEditCourseDraft] = useState({
    title: '',
    description: '',
    instructor: '',
  });

  useEffect(() => {
    if (editingCourseId && !courses.some((c) => c.id === editingCourseId)) {
      setEditingCourseId(null);
    }
  }, [courses, editingCourseId]);

  const handleStartEditCourse = (course: Course) => {
    setEditingCourseId(course.id);
    setEditCourseDraft({
      title: course.title || '',
      description: course.description || '',
      instructor: course.instructor || 'Coordenação Académica',
    });
  };

  const handleCancelEditCourse = () => {
    setEditingCourseId(null);
    setEditCourseDraft({ title: '', description: '', instructor: '' });
  };

  const handleSaveEditedCourse = (courseId: string) => {
    const trimmedTitle = (editCourseDraft.title || '').trim();
    if (!trimmedTitle) return;

    onUpdateCourse(courseId, {
      title: trimmedTitle,
      description: (editCourseDraft.description || '').trim(),
      instructor: (editCourseDraft.instructor || '').trim() || 'Coordenação Académica',
    });

    setEditingCourseId(null);
    setEditCourseDraft({ title: '', description: '', instructor: '' });
    onNotify(`Disciplina "${trimmedTitle}" salva com sucesso.`);
  };

  const handleCreateStandardCourse = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newCourseTitle.trim();
    if (!title) return;
    const existingCodes = courses.map((c) => c.code);
    const autoCode = generateDisciplineCode(existingCodes);
    const nowTs = Date.now();

    const newCourse: Course = {
      id: `course-${nowTs}`,
      code: autoCode,
      title,
      description:
        newCourseDesc.trim() ||
        `Disciplina estruturada no Modelo Padrão Único (${autoCode}).`,
      instructor: newCourseInstructor.trim() || 'Coordenação Académica',
      createdAt: new Date().toISOString().slice(0, 10),
      materials: [
        {
          id: `mat-${nowTs}`,
          title: `Manual Base em PDF: ${title}`,
          fileName: `${autoCode.toLowerCase()}-manual-base.pdf`,
          pages: 12,
          readMinutes: 10,
          summary: `Conteúdo fundamental e diretrizes académicas da disciplina ${title}.`,
          content: [
            `1. Fundamentos de ${title}: Conceitos essenciais e terminologia padrão.`,
            `2. Aplicação Prática: Desenvolvimento de competências técnicas e análise crítica.`,
            `3. Avaliação: Leitura obrigatória, resolução do quiz e submissão de trabalho prático.`,
          ],
          assignedTo: [],
        },
      ],
      videos: [
        {
          id: `vid-${nowTs}`,
          title: `Videoaula Inaugural: ${title}`,
          duration: '15 min',
          url: DEFAULT_VIDEO_URL,
          description: `Apresentação dos objetivos e estrutura da disciplina ${title}.`,
          assignedTo: [],
        },
      ],
      quizzes: [
        {
          id: `quiz-${nowTs}`,
          title: `Quiz Padrão — ${title}`,
          minScore: 70,
          assignedTo: [],
          questions: [
            {
              id: `q-${nowTs}-1`,
              question: `Qual é o objetivo central da disciplina "${title}"?`,
              options: [
                'Dominar os fundamentos teóricos e aplicá-los nos trabalhos',
                'Ignorar o manual técnico da disciplina',
                'Submeter arquivos fora dos formatos permitidos',
                'Concluir sem realizar as verificações',
              ],
              correctIndex: 0,
            },
            {
              id: `q-${nowTs}-2`,
              question: 'Quais formatos de arquivo são aceitos para entrega de trabalhos?',
              options: [
                'Apenas imagens BMP',
                'PDF, Word, Excel, PowerPoint e Imagem',
                'Apenas arquivos temporários',
                'Apenas vídeos sem áudio',
              ],
              correctIndex: 1,
            },
          ],
        },
      ],
      researchTasks: [],
    };

    onCreateCourse(newCourse);
    setNewCourseTitle('');
    setNewCourseDesc('');
    onNotify(`Disciplina "${title}" criada com código automático ${autoCode}.`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm h-fit flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            MODELO PADRÃO ÚNICO
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">
            Criar Nova Disciplina
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            O código único (DISC-XXXX) e a estrutura padrão (manual PDF, videoaula e quiz) são atribuídos automaticamente.
          </p>
        </div>

        <form onSubmit={handleCreateStandardCourse} className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-on-surface">
              Nome da Disciplina
            </label>
            <input
              type="text"
              value={newCourseTitle}
              onChange={(e) => setNewCourseTitle(e.target.value)}
              placeholder="Ex: Engenharia de Software Avançada"
              className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              required
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-on-surface">
              Ementa / Descrição
            </label>
            <textarea
              rows={3}
              value={newCourseDesc}
              onChange={(e) => setNewCourseDesc(e.target.value)}
              placeholder="Objetivos e tópicos principais da disciplina..."
              className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-md text-on-surface">
              Docente / Coordenação
            </label>
            <input
              type="text"
              value={newCourseInstructor}
              onChange={(e) => setNewCourseInstructor(e.target.value)}
              className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded bg-primary hover:opacity-90 text-on-primary font-label text-label-lg transition-colors cursor-pointer mt-1"
          >
            <Icon name="add" className="w-4 h-4" />
            <span>Gerar Disciplina pelo Modelo Padrão</span>
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 flex flex-col gap-4">
        {courses.length === 0 ? (
          <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 text-body-md text-on-surface-variant">
            Nenhuma disciplina registada no momento. Utilize o formulário ao lado para criar uma nova disciplina.
          </div>
        ) : (
          courses.map((course) => {
            const isEditing = editingCourseId === course.id;
            return (
              <div
                key={course.id}
                className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm flex flex-col gap-3.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-0.5 rounded-sm bg-primary-container text-on-primary-container font-label text-label-sm tabular-nums">
                      {course.code}
                    </span>
                    <span className="text-body-sm text-on-surface-variant tabular-nums">
                      {course.createdAt}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => onPreviewCourse(course.code)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-primary-container/60 text-on-primary-container text-label-md font-label hover:opacity-90 cursor-pointer"
                      >
                        <Icon name="visibility" className="w-4 h-4" />
                        <span>Pré-Visualizar</span>
                      </button>
                    )}
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSaveEditedCourse(course.id)}
                          className="px-3 py-1.5 rounded bg-success text-on-success text-label-md font-label hover:opacity-90 cursor-pointer"
                        >
                          Salvar
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelEditCourse}
                          className="px-3 py-1.5 rounded border border-outline-variant bg-surface-container-lowest text-label-md font-label text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStartEditCourse(course)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-outline-variant bg-surface-container-lowest text-label-md font-label text-on-surface hover:bg-surface-container-low cursor-pointer"
                        >
                          <Icon name="edit" className="w-4 h-4" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingCourseId === course.id) {
                              setEditingCourseId(null);
                            }
                            onDeleteCourse(course);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-error-container text-on-error-container border border-outline-variant text-label-md font-label hover:opacity-90 cursor-pointer"
                        >
                          <Icon name="delete" className="w-4 h-4" />
                          <span>Eliminar</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="flex flex-col gap-3 pt-1">
                    <div className="flex flex-col gap-1">
                      <label className="font-label text-label-md text-on-surface-variant">
                        Título da Disciplina
                      </label>
                      <input
                        type="text"
                        value={editCourseDraft.title}
                        onChange={(e) =>
                          setEditCourseDraft((prev) => ({
                            ...prev,
                            title: e.target.value,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="font-label text-label-md text-on-surface-variant">
                        Descrição
                      </label>
                      <textarea
                        rows={2}
                        value={editCourseDraft.description}
                        onChange={(e) =>
                          setEditCourseDraft((prev) => ({
                            ...prev,
                            description: e.target.value,
                          }))
                        }
                        className="w-full px-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="font-label text-label-md text-on-surface-variant">
                        Coordenação / Docente
                      </label>
                      <input
                        type="text"
                        value={editCourseDraft.instructor}
                        onChange={(e) =>
                          setEditCourseDraft((prev) => ({
                            ...prev,
                            instructor: e.target.value,
                          }))
                        }
                        className="w-full px-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    <h3 className="font-title text-title-lg text-on-surface">{course.title}</h3>
                    <p className="text-body-md text-on-surface-variant max-w-prose">
                      {course.description}
                    </p>
                  </div>
                )}

                <div className="pt-1 flex flex-wrap gap-2 text-label-md font-label text-on-surface-variant tabular-nums">
                  <span className="px-2.5 py-1 rounded bg-surface-container-low border border-outline-variant">
                    {(course.materials || []).length} PDF(s)
                  </span>
                  <span className="px-2.5 py-1 rounded bg-surface-container-low border border-outline-variant">
                    {(course.videos || []).length} Vídeo(s)
                  </span>
                  <span className="px-2.5 py-1 rounded bg-surface-container-low border border-outline-variant">
                    {(course.quizzes || []).length} Quiz(zes)
                  </span>
                  <span className="px-2.5 py-1 rounded bg-surface-container-low border border-outline-variant">
                    {(course.researchTasks || []).length} Pesquisa(s)
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
