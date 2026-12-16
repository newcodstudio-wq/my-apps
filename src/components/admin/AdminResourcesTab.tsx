import React, { useEffect, useRef, useState } from 'react';
import type { Course, QuizQuestion, UserAccount } from '../../types';
import {
  DEFAULT_VIDEO_URL,
  IMPORT_DOC_EXTENSIONS,
  VIDEO_EXTENSIONS,
  normalizeQuizQuestion,
} from '../../utils/storage';
import { Icon } from '../Icon';

export type ResourceType = 'video' | 'material' | 'quiz' | 'pesquisa';

interface AdminResourcesTabProps {
  courses: Course[];
  studentAccounts: UserAccount[];
  onAddResource: (
    targetCourseCode: string,
    updater: (course: Course) => Course
  ) => void;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

export const AdminResourcesTab: React.FC<AdminResourcesTabProps> = ({
  courses,
  studentAccounts,
  onAddResource,
  onNotify,
  onError,
}) => {
  const importInputRef = useRef<HTMLInputElement>(null);
  const [targetCourseCode, setTargetCourseCode] = useState(courses[0]?.code || 'DISC-1042');
  const [resourceType, setResourceType] = useState<ResourceType>('video');
  const [resTitle, setResTitle] = useState('');
  const [resDetail, setResDetail] = useState('');
  const [resExtra, setResExtra] = useState('');
  const [importedFileName, setImportedFileName] = useState('');
  const [importedFileDataUrl, setImportedFileDataUrl] = useState('');
  const [importedQuizQuestions, setImportedQuizQuestions] = useState<QuizQuestion[]>([]);
  const [assignToAll, setAssignToAll] = useState(true);
  const [assignStudentCode, setAssignStudentCode] = useState('');

  const [q1Text, setQ1Text] = useState('');
  const [q1OptA, setQ1OptA] = useState('');
  const [q1OptB, setQ1OptB] = useState('');
  const [q1OptC, setQ1OptC] = useState('');
  const [q1OptD, setQ1OptD] = useState('');
  const [q1Correct, setQ1Correct] = useState(0);

  useEffect(() => {
    if (courses.length === 0) return;
    if (!courses.some((c) => c.code === targetCourseCode)) {
      setTargetCourseCode(courses[0].code);
    }
  }, [courses, targetCourseCode]);

  const handleImportResourceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileName = file.name || 'recurso-importado';
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    setImportedFileName(fileName);
    setImportedQuizQuestions([]);
    setImportedFileDataUrl('');

    if (!resTitle.trim()) {
      const baseName = fileName.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
      setResTitle(baseName.charAt(0).toUpperCase() + baseName.slice(1));
    }

    if (ext === 'json') {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(String(ev.target?.result || ''));
          if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
            setResourceType('quiz');
            const normalizedQs = parsed.questions.map(
              (q: Partial<QuizQuestion> | Record<string, unknown>, idx: number) =>
                normalizeQuizQuestion(q, idx)
            );
            setImportedQuizQuestions(normalizedQs);
            const firstQ = normalizedQs[0];
            setQ1Text(firstQ.question);
            setQ1OptA(firstQ.options[0]);
            setQ1OptB(firstQ.options[1]);
            setQ1OptC(firstQ.options[2]);
            setQ1OptD(firstQ.options[3]);
            setQ1Correct(firstQ.correctIndex);
            if (parsed.title) setResTitle(String(parsed.title).trim());
            onNotify(
              `Arquivo JSON "${fileName}" importado e normalizado com ${normalizedQs.length} questão(ões) para o Quiz.`
            );
          } else {
            setResDetail(JSON.stringify(parsed, null, 2).slice(0, 600));
            onNotify(`Arquivo "${fileName}" importado com sucesso.`);
          }
        } catch {
          onError('Não foi possível ler o conteúdo JSON. Verifique o formato do arquivo.');
        }
      };
      reader.readAsText(file);
      return;
    }

    if (VIDEO_EXTENSIONS.includes(ext) || file.type.startsWith('video/')) {
      setResourceType('video');
      const blobUrl =
        typeof URL !== 'undefined' && URL.createObjectURL
          ? URL.createObjectURL(file)
          : DEFAULT_VIDEO_URL;
      setResDetail(blobUrl);
      if (!resExtra.trim()) setResExtra('15 min');
      onNotify(`Vídeo "${fileName}" importado do dispositivo e pronto para guardar.`);
      return;
    }

    if (IMPORT_DOC_EXTENSIONS.includes(ext)) {
      if (resourceType !== 'pesquisa') {
        setResourceType('material');
      }
      setResExtra(fileName);
      if (ext === 'txt') {
        const reader = new FileReader();
        reader.onload = (ev) => {
          setResDetail(String(ev.target?.result || '').slice(0, 1500));
        };
        reader.readAsText(file);
      } else {
        const reader = new FileReader();
        reader.onload = (ev) => {
          setImportedFileDataUrl(String(ev.target?.result || ''));
          if (!resDetail.trim()) {
            setResDetail(
              `Documento importado (${fileName}) disponível para leitura e consulta na disciplina.`
            );
          }
        };
        reader.readAsDataURL(file);
      }
      onNotify(`Documento "${fileName}" importado do dispositivo e pronto para guardar.`);
      return;
    }

    onNotify(`Arquivo "${fileName}" anexado ao recurso.`);
  };

  const resetManualResourceForm = () => {
    setResTitle('');
    setResDetail('');
    setResExtra('');
    setImportedFileName('');
    setImportedFileDataUrl('');
    setImportedQuizQuestions([]);
    setQ1Text('');
    setQ1OptA('');
    setQ1OptB('');
    setQ1OptC('');
    setQ1OptD('');
    setAssignStudentCode('');
    if (importInputRef.current) {
      importInputRef.current.value = '';
    }
  };

  const handleInsertManualResource = (e: React.FormEvent) => {
    e.preventDefault();
    const title = resTitle.trim();
    if (!title) return;
    if (courses.length === 0) {
      onError('Crie pelo menos uma disciplina antes de adicionar recursos.');
      return;
    }

    let assignedList: string[] = [];
    let targetLabel = 'Todos os estudantes';

    if (!assignToAll) {
      const rawCodes = (assignStudentCode || '')
        .toUpperCase()
        .split(/[\s,;]+/)
        .map((c) => c.trim())
        .filter(Boolean);

      const uniqueCodes = Array.from(new Set(rawCodes));
      if (uniqueCodes.length === 0) {
        onError(
          'Quando a tarefa não for para todos, digite pelo menos um código de aluno (ex: ALN-4821) no campo de código.'
        );
        return;
      }
      assignedList = uniqueCodes;
      targetLabel = `Alunos: ${uniqueCodes.join(', ')}`;
    }

    onError('');
    const nowTs = Date.now();

    onAddResource(targetCourseCode, (course) => {
      if (resourceType === 'video') {
        return {
          ...course,
          videos: [
            ...(course.videos || []),
            {
              id: `vid-${nowTs}`,
              title,
              duration: resExtra.trim() || '20 min',
              url: resDetail.trim() || DEFAULT_VIDEO_URL,
              description: `Videoaula adicionada manualmente (${targetLabel}).`,
              assignedTo: assignedList,
            },
          ],
        };
      }

      if (resourceType === 'material') {
        return {
          ...course,
          materials: [
            ...(course.materials || []),
            {
              id: `mat-${nowTs}`,
              title,
              fileName: resExtra.trim() || `${course.code.toLowerCase()}-apoio.pdf`,
              pages: 10,
              readMinutes: 8,
              summary:
                resDetail.trim() ||
                'Material de leitura e apoio inserido manualmente pelo administrador.',
              fileDataUrl: importedFileDataUrl || '',
              content: [
                resDetail.trim() ||
                  'Conteúdo de apoio académico disponibilizado para consulta e estudo.',
                'Consulte as referências complementares antes de realizar o quiz ou submeter o trabalho.',
              ],
              assignedTo: assignedList,
            },
          ],
        };
      }

      if (resourceType === 'pesquisa') {
        return {
          ...course,
          researchTasks: [
            ...(course.researchTasks || []),
            {
              id: `task-${nowTs}`,
              title,
              description:
                resDetail.trim() || 'Trabalho de pesquisa atribuído pelo administrador.',
              dueDate: resExtra.trim() || '2026-12-31',
              assignedTo: assignedList,
            },
          ],
        };
      }

      const primaryQuestion = normalizeQuizQuestion(
        {
          id: `q-${nowTs}`,
          question: q1Text.trim() || `Questão sobre ${title}`,
          options: [
            q1OptA.trim() || 'Alternativa A',
            q1OptB.trim() || 'Alternativa B',
            q1OptC.trim() || 'Alternativa C',
            q1OptD.trim() || 'Alternativa D',
          ],
          correctIndex: Number(q1Correct) || 0,
        },
        0
      );

      const extraNormalized =
        importedQuizQuestions.length > 1
          ? importedQuizQuestions
              .slice(1)
              .map((rawQ, idx) => normalizeQuizQuestion(rawQ, idx + 1))
          : [];

      return {
        ...course,
        quizzes: [
          ...(course.quizzes || []),
          {
            id: `quiz-${nowTs}`,
            title,
            minScore: 70,
            assignedTo: assignedList,
            questions: [primaryQuestion, ...extraNormalized],
          },
        ],
      };
    });

    resetManualResourceForm();
    onNotify(`Item "${title}" inserido em ${targetCourseCode} e atribuído a ${targetLabel}.`);
  };

  return (
    <div className="bg-surface-container-lowest rounded-lg border border-outline-variant p-6 shadow-sm max-w-2xl mx-auto w-full flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="font-headline text-headline-lg text-on-surface">
          Inserir e Atribuir Manualmente Recursos
        </h2>
        <p className="text-body-sm text-on-surface-variant leading-relaxed">
          Adicione videoaulas, materiais PDF, quizzes ou trabalhos de pesquisa e escolha se a atribuição é para todos os alunos ou apenas para códigos específicos.
        </p>
      </div>

      <div className="p-4 rounded-md border border-dashed border-primary bg-primary-container/20 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-label-md font-label text-primary">
            <Icon name="cloud_upload" className="w-4 h-4" />
            <span>Importar Recurso do Dispositivo</span>
          </span>
          {importedFileName && (
            <span className="px-2.5 py-0.5 rounded-md bg-success-container text-on-success-container text-label-md font-label">
              Importado: {importedFileName}
            </span>
          )}
        </div>
        <p className="text-body-sm text-on-surface-variant">
          Selecione um vídeo (MP4/WebM), manual/documento (PDF, Word, Excel, PowerPoint, TXT) ou ficheiro de quiz (JSON) para preencher e anexar automaticamente.
        </p>
        <input
          ref={importInputRef}
          type="file"
          accept=".mp4,.webm,.ogg,.mov,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.json,video/*"
          onChange={handleImportResourceFile}
          className="w-full text-body-sm text-on-surface-variant file:mr-3 file:py-2 file:px-4 file:rounded file:border-0 file:text-label-md file:font-label file:bg-primary file:text-on-primary hover:file:opacity-90 cursor-pointer"
        />
      </div>

      <form onSubmit={handleInsertManualResource} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="font-label text-label-md text-on-surface">Disciplina</label>
          <select
            value={targetCourseCode}
            onChange={(e) => setTargetCourseCode(e.target.value)}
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
          <label className="font-label text-label-md text-on-surface">Tipo de Recurso</label>
          <select
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value as ResourceType)}
            className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          >
            <option value="video">Videoaula</option>
            <option value="material">Material de Leitura / Apoio (PDF)</option>
            <option value="quiz">Quiz de Avaliação</option>
            <option value="pesquisa">Trabalho de Pesquisa</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="font-label text-label-md text-on-surface">
            Título do Recurso
          </label>
          <input
            type="text"
            value={resTitle}
            onChange={(e) => setResTitle(e.target.value)}
            placeholder="Ex: Aula Complementar 02"
            className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            required
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="font-label text-label-md text-on-surface">
            Destinatários da Tarefa / Recurso
          </label>
          <select
            value={assignToAll ? 'all' : 'specific'}
            onChange={(e) => {
              const isAll = e.target.value === 'all';
              setAssignToAll(isAll);
              if (isAll) setAssignStudentCode('');
            }}
            className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          >
            <option value="all">Para Todos os Alunos</option>
            <option value="specific">Apenas Códigos Específicos (ALN-XXXX)</option>
          </select>

          {!assignToAll && (
            <div className="pt-1 flex flex-col gap-1.5">
              <label className="font-label text-label-md text-on-surface">
                Códigos dos Alunos Envolvidos (ALN-XXXX)
              </label>
              <input
                type="text"
                value={assignStudentCode}
                onChange={(e) => setAssignStudentCode(e.target.value)}
                placeholder="Ex: ALN-4821, ALN-1092"
                required={!assignToAll}
                className="w-full px-4 py-2.5 rounded border border-primary bg-primary-container/15 text-body-md text-on-surface focus:outline-none focus:border-primary"
              />
              {studentAccounts.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {studentAccounts.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        if (!st.studentCode) return;
                        const existing = assignStudentCode
                          .toUpperCase()
                          .split(/[\s,;]+/)
                          .filter(Boolean);
                        if (!existing.includes(st.studentCode)) {
                          setAssignStudentCode([...existing, st.studentCode].join(', '));
                        }
                      }}
                      className="px-2 py-0.5 rounded bg-surface-container-low border border-outline-variant text-label-sm font-mono text-on-surface-variant hover:border-primary cursor-pointer"
                    >
                      + {st.studentCode} ({st.username})
                    </button>
                  ))}
                </div>
              )}
              <p className="text-body-sm text-on-surface-variant">
                Digite ou clique num código acima para adicionar vários separados por vírgula.
              </p>
            </div>
          )}
        </div>

        {resourceType !== 'quiz' ? (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-on-surface">
                {resourceType === 'video'
                  ? 'URL do Vídeo (MP4)'
                  : resourceType === 'material'
                  ? 'Resumo / Conteúdo do Manual'
                  : 'Enunciado do Trabalho de Pesquisa'}
              </label>
              <textarea
                rows={3}
                value={resDetail}
                onChange={(e) => setResDetail(e.target.value)}
                placeholder={
                  resourceType === 'video'
                    ? 'https://...'
                    : 'Descreva o conteúdo técnico ou instruções...'
                }
                className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-on-surface">
                {resourceType === 'video'
                  ? 'Duração (ex: 20 min)'
                  : resourceType === 'material'
                  ? 'Nome do Arquivo PDF (ex: guia-tema.pdf)'
                  : 'Prazo de Entrega (AAAA-MM-DD)'}
              </label>
              <input
                type="text"
                value={resExtra}
                onChange={(e) => setResExtra(e.target.value)}
                className="w-full px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>
          </>
        ) : (
          <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-label text-label-md text-on-surface">
                Questão do Novo Quiz
              </span>
              {importedQuizQuestions.length > 1 && (
                <span className="text-label-md font-label text-primary">
                  +{importedQuizQuestions.length - 1} questão(ões) extra(s) do JSON serão incluídas
                </span>
              )}
            </div>
            <input
              type="text"
              value={q1Text}
              onChange={(e) => setQ1Text(e.target.value)}
              placeholder="Enunciado da pergunta..."
              className="w-full px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface"
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={q1OptA}
                onChange={(e) => setQ1OptA(e.target.value)}
                placeholder="Opção A"
                className="px-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
                required
              />
              <input
                type="text"
                value={q1OptB}
                onChange={(e) => setQ1OptB(e.target.value)}
                placeholder="Opção B"
                className="px-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
                required
              />
              <input
                type="text"
                value={q1OptC}
                onChange={(e) => setQ1OptC(e.target.value)}
                placeholder="Opção C"
                className="px-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
                required
              />
              <input
                type="text"
                value={q1OptD}
                onChange={(e) => setQ1OptD(e.target.value)}
                placeholder="Opção D"
                className="px-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-md text-on-surface-variant">
                Alternativa Correta
              </label>
              <select
                value={q1Correct}
                onChange={(e) => setQ1Correct(Number(e.target.value))}
                className="px-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface w-fit"
              >
                <option value={0}>Opção A</option>
                <option value={1}>Opção B</option>
                <option value={2}>Opção C</option>
                <option value={3}>Opção D</option>
              </select>
            </div>
          </div>
        )}

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded bg-primary hover:opacity-90 text-on-primary font-label text-label-lg transition-colors cursor-pointer"
        >
          <Icon name="save" className="w-4 h-4" />
          <span>Guardar Recurso</span>
        </button>
      </form>
    </div>
  );
};
