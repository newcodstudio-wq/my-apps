import React, { useState } from 'react';
import type { AuthUser, UserAccount } from '../types';
import { generateStudentCode } from '../utils/storage';
import { Icon } from './Icon';

type AuthViewMode = 'login' | 'register' | 'recover';
type RecoverStep = 'identify' | 'verify' | 'done';

interface AuthPortalProps {
  accounts: UserAccount[];
  onLoginSuccess: (user: AuthUser) => void;
  onCreateAccount: (newAccount: UserAccount) => void;
  onUpdatePassword: (accountId: string, newPassword: string) => void;
}

const maskEmail = (email: string): string => {
  const parts = email.split('@');
  if (parts.length !== 2) return email;
  const [local, domain] = parts;
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(5, local.length - 2))}@${domain}`;
};

interface PasswordFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggleVisible: () => void;
  placeholder: string;
  autoComplete: string;
  toggleLabelShow: string;
  toggleLabelHide: string;
  inputClassName?: string;
  iconClassName?: string;
}

const PasswordField: React.FC<PasswordFieldProps> = ({
  id,
  value,
  onChange,
  visible,
  onToggleVisible,
  placeholder,
  autoComplete,
  toggleLabelShow,
  toggleLabelHide,
  inputClassName = 'w-full pl-11 pr-11 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors',
  iconClassName = 'w-4 h-4',
}) => (
  <div className="relative flex items-center">
    <span className="text-on-surface-variant absolute left-3.5 pointer-events-none flex items-center">
      <Icon name="lock" className="w-5 h-5" />
    </span>
    <input
      id={id}
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      autoComplete={autoComplete}
      className={inputClassName}
      required
    />
    <button
      type="button"
      onClick={onToggleVisible}
      aria-label={visible ? toggleLabelHide : toggleLabelShow}
      aria-pressed={visible}
      className="absolute right-1 p-2 flex items-center text-on-surface-variant hover:text-on-surface cursor-pointer rounded"
    >
      <Icon name={visible ? 'visibility_off' : 'visibility'} className={iconClassName} />
    </button>
  </div>
);

export const AuthPortal: React.FC<AuthPortalProps> = ({
  accounts,
  onLoginSuccess,
  onCreateAccount,
  onUpdatePassword,
}) => {
  const [mode, setMode] = useState<AuthViewMode>('login');

  // Login state
  const [showPassword, setShowPassword] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');

  // Registration state
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regError, setRegError] = useState('');
  const [createdAccount, setCreatedAccount] = useState<UserAccount | null>(null);

  // Password recovery state
  const [recoverStep, setRecoverStep] = useState<RecoverStep>('identify');
  const [recoverIdentifier, setRecoverIdentifier] = useState('');
  const [recoverAccount, setRecoverAccount] = useState<UserAccount | null>(null);
  const [generatedToken, setGeneratedToken] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmNewPasswordInput, setConfirmNewPasswordInput] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [recoverError, setRecoverError] = useState('');

  const switchMode = (nextMode: AuthViewMode) => {
    setMode(nextMode);
    setLoginError('');
    setRegError('');
    setRecoverError('');
    setCreatedAccount(null);
    if (nextMode === 'recover') {
      setRecoverStep('identify');
      setRecoverIdentifier('');
      setRecoverAccount(null);
      setGeneratedToken('');
      setTokenInput('');
      setNewPasswordInput('');
      setConfirmNewPasswordInput('');
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const u = usernameInput.trim();
    const p = passwordInput.trim();

    const matched = accounts.find(
      (acc) => acc.username.toLowerCase() === u.toLowerCase() && acc.password === p
    );

    if (matched) {
      setLoginError('');
      setUsernameInput('');
      setPasswordInput('');
      onLoginSuccess({
        role: matched.role,
        username: matched.username,
        fullName: matched.fullName,
        email: matched.email,
        studentCode: matched.studentCode,
      });
      return;
    }

    setLoginError('Credenciais inválidas. Verifique o Username e a Password.');
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    const fullName = regFullName.trim();
    const email = regEmail.trim().toLowerCase();
    const username = regUsername.trim();
    const password = regPassword.trim();
    const confirmPassword = regConfirmPassword.trim();

    if (!fullName || !email || !username || !password || !confirmPassword) {
      setRegError('Preencha todos os campos obrigatórios para criar a conta.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setRegError('Introduza um endereço de email válido para recuperação de acesso.');
      return;
    }

    if (username.length < 3 || /\s/.test(username)) {
      setRegError('O username deve ter pelo menos 3 caracteres e não conter espaços.');
      return;
    }

    if (accounts.some((a) => a.username.toLowerCase() === username.toLowerCase())) {
      setRegError('Este username já está em uso. Escolha outro identificador.');
      return;
    }

    if (accounts.some((a) => a.email.toLowerCase() === email)) {
      setRegError('Este email já está associado a uma conta existente.');
      return;
    }

    if (password.length < 4) {
      setRegError('A password deve ter pelo menos 4 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setRegError('As passwords introduzidas não coincidem.');
      return;
    }

    const existingStudentCodes = accounts
      .map((a) => a.studentCode)
      .filter((c): c is string => Boolean(c));
    const studentCode = generateStudentCode(existingStudentCodes);

    const newAcc: UserAccount = {
      id: `acc-${Date.now()}`,
      username,
      fullName,
      email,
      password,
      role: 'student',
      studentCode,
      createdAt: new Date().toISOString().slice(0, 10),
      isBuiltIn: false,
    };

    onCreateAccount(newAcc);
    setCreatedAccount(newAcc);
    setRegFullName('');
    setRegEmail('');
    setRegUsername('');
    setRegPassword('');
    setRegConfirmPassword('');
  };

  const issueRecoveryToken = (): string => {
    return String(Math.floor(100000 + Math.random() * 900000));
  };

  const handleRecoverIdentify = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoverError('');
    const query = recoverIdentifier.trim().toLowerCase();
    if (!query) {
      setRecoverError('Introduza o seu username ou email de recuperação.');
      return;
    }

    const found = accounts.find(
      (a) =>
        a.username.toLowerCase() === query ||
        a.email.toLowerCase() === query ||
        (a.studentCode && a.studentCode.toLowerCase() === query)
    );

    if (!found) {
      setRecoverError(
        'Não foi encontrada nenhuma conta com esse username, email ou código de estudante.'
      );
      return;
    }

    setRecoverAccount(found);
    setGeneratedToken(issueRecoveryToken());
    setTokenInput('');
    setNewPasswordInput('');
    setConfirmNewPasswordInput('');
    setRecoverStep('verify');
  };

  const handleRecoverReset = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoverError('');

    if (!recoverAccount) {
      setRecoverStep('identify');
      return;
    }

    if (tokenInput.trim() !== generatedToken) {
      setRecoverError('Código de verificação incorreto. Verifique os 6 dígitos apresentados.');
      return;
    }

    const nextPass = newPasswordInput.trim();
    const confirmPass = confirmNewPasswordInput.trim();

    if (nextPass.length < 4) {
      setRecoverError('A nova password deve ter pelo menos 4 caracteres.');
      return;
    }

    if (nextPass !== confirmPass) {
      setRecoverError('A confirmação da nova password não coincide.');
      return;
    }

    onUpdatePassword(recoverAccount.id, nextPass);
    setRecoverStep('done');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-gutter-md py-gutter-xl">
      <div className="w-full max-w-4xl bg-surface-container-lowest rounded-lg border border-outline-variant shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Painel esquerdo/superior idêntico à imagem de referência */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#0F2C6B] via-[#1348A8] to-[#4F3BB8] text-on-primary p-gutter-xl flex flex-col justify-center gap-6 relative overflow-hidden">
          <div className="h-1.5 w-full absolute top-0 left-0 bg-gradient-to-r from-[#1356B8] via-[#12946C] via-[#F5821F] to-[#E62E6B]" />
          <div className="flex flex-col gap-5 pt-1">
            <div className="w-28 h-28 rounded-xl bg-surface-container-lowest p-2 shadow-sm ring-2 ring-[#F5821F]/45 flex items-center justify-center overflow-hidden">
              <img
                src="/assets/aistudio/IMG-20261216-WA0001_fd5681c3.jpg"
                alt="CDPEx — Centro Digital de Preparação para Exames"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <p className="text-body-lg text-on-primary/95 max-w-prose leading-relaxed">
              Plataforma online de preparação para os exames.
            </p>
          </div>
        </div>

        {/* Painel direito/inferior: Iniciar Sessão / Criar Conta / Recuperar Senha */}
        <div className="lg:col-span-7 p-gutter-xl flex flex-col justify-center gap-6">
          {mode === 'login' && (
            <>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase tracking-wider text-primary">
                  Acesso ao Portal
                </span>
                <h2 className="font-headline text-headline-lg text-on-surface">
                  Iniciar Sessão
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  Entre com as suas credenciais de estudante ou administração.
                </p>
              </div>

              <form onSubmit={handleLogin} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="login-username"
                    className="font-label text-label-md uppercase tracking-wider text-on-surface-variant"
                  >
                    Username
                  </label>
                  <div className="relative flex items-center">
                    <span className="text-on-surface-variant absolute left-3.5 pointer-events-none flex items-center">
                      <Icon name="person" className="w-5 h-5" />
                    </span>
                    <input
                      id="login-username"
                      type="text"
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      placeholder="Introduza o seu username"
                      autoComplete="username"
                      className="w-full pl-11 pr-4 py-3 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                      required
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="login-password"
                      className="font-label text-label-md uppercase tracking-wider text-on-surface-variant"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('recover')}
                      className="font-label text-label-md text-primary hover:underline cursor-pointer"
                    >
                      Recuperar senha
                    </button>
                  </div>
                  <PasswordField
                    id="login-password"
                    value={passwordInput}
                    onChange={setPasswordInput}
                    visible={showPassword}
                    onToggleVisible={() => setShowPassword((v) => !v)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    toggleLabelShow="Mostrar password"
                    toggleLabelHide="Ocultar password"
                    inputClassName="w-full pl-11 pr-12 py-3 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                    iconClassName="w-5 h-5"
                  />
                </div>

                {loginError && (
                  <div
                    role="alert"
                    className="p-3 rounded-md bg-error-container border border-outline-variant text-label-md font-label text-on-error-container flex items-center gap-2"
                  >
                    <Icon name="error" className="w-5 h-5" />
                    <span>{loginError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded bg-primary hover:opacity-90 text-on-primary font-label text-label-lg shadow-sm transition-colors cursor-pointer mt-1"
                >
                  <span>Entrar na Plataforma</span>
                  <Icon name="arrow_forward" className="w-5 h-5" />
                </button>
              </form>

              <div className="pt-4 border-t border-outline-variant flex items-center justify-between gap-3 flex-wrap">
                <span className="text-body-sm text-on-surface-variant">
                  Ainda não possui acesso de estudante?
                </span>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-primary text-primary font-label text-label-md hover:bg-primary-container/30 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Icon name="add_circle" className="w-4 h-4" />
                  <span>Criar Conta</span>
                </button>
              </div>
            </>
          )}

          {mode === 'register' && (
            <>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm uppercase tracking-wider text-primary">
                    Novo Registo
                  </span>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    <Icon name="arrow_back" className="w-4 h-4" />
                    <span>Voltar</span>
                  </button>
                </div>
                <h2 className="font-headline text-headline-lg text-on-surface">
                  Criar Conta
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  Registe-se como estudante para aceder às disciplinas, quizzes e submissão de trabalhos.
                </p>
              </div>

              {createdAccount ? (
                <div className="flex flex-col gap-4 p-5 rounded-md bg-success-container/60 border border-outline-variant">
                  <div className="flex items-center gap-2 text-on-success-container">
                    <Icon name="check_circle" className="w-6 h-6" />
                    <h3 className="font-title text-title-lg">Conta criada com sucesso!</h3>
                  </div>
                  <p className="text-body-md text-on-success-container">
                    Bem-vindo(a), <strong>{createdAccount.fullName}</strong>. O seu identificador automático de estudante é:
                  </p>
                  <div className="p-3.5 rounded bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <div className="text-body-sm text-on-surface-variant">Username</div>
                      <div className="font-title text-title-md text-on-surface">
                        {createdAccount.username}
                      </div>
                    </div>
                    <div>
                      <div className="text-body-sm text-on-surface-variant">Código de Estudante</div>
                      <div className="font-mono text-title-md text-primary tabular-nums">
                        {createdAccount.studentCode}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onLoginSuccess({
                          role: createdAccount.role,
                          username: createdAccount.username,
                          fullName: createdAccount.fullName,
                          email: createdAccount.email,
                          studentCode: createdAccount.studentCode,
                        })
                      }
                      className="w-full inline-flex items-center justify-center gap-2 py-3 rounded bg-primary hover:opacity-90 text-on-primary font-label text-label-lg cursor-pointer"
                    >
                      <span>Aceder ao Portal</span>
                      <Icon name="arrow_forward" className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="w-full py-3 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container-low cursor-pointer"
                    >
                      Iniciar Sessão
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-3.5">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="reg-fullname"
                      className="font-label text-label-md uppercase tracking-wider text-on-surface-variant"
                    >
                      Nome Completo
                    </label>
                    <div className="relative flex items-center">
                      <span className="text-on-surface-variant absolute left-3.5 pointer-events-none flex items-center">
                        <Icon name="badge" className="w-5 h-5" />
                      </span>
                      <input
                        id="reg-fullname"
                        type="text"
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="Introduza o seu nome completo"
                        autoComplete="name"
                        className="w-full pl-11 pr-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="reg-email"
                        className="font-label text-label-md uppercase tracking-wider text-on-surface-variant"
                      >
                        Email de Recuperação
                      </label>
                      <div className="relative flex items-center">
                        <span className="text-on-surface-variant absolute left-3.5 pointer-events-none flex items-center">
                          <Icon name="mail" className="w-5 h-5" />
                        </span>
                        <input
                          id="reg-email"
                          type="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="estudante@email.com"
                          autoComplete="email"
                          className="w-full pl-11 pr-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                          required
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="reg-username"
                        className="font-label text-label-md uppercase tracking-wider text-on-surface-variant"
                      >
                        Username
                      </label>
                      <div className="relative flex items-center">
                        <span className="text-on-surface-variant absolute left-3.5 pointer-events-none flex items-center">
                          <Icon name="person" className="w-5 h-5" />
                        </span>
                        <input
                          id="reg-username"
                          type="text"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          placeholder="Ex: joao.silva"
                          autoComplete="username"
                          className="w-full pl-11 pr-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="reg-password"
                        className="font-label text-label-md uppercase tracking-wider text-on-surface-variant"
                      >
                        Password
                      </label>
                      <PasswordField
                        id="reg-password"
                        value={regPassword}
                        onChange={setRegPassword}
                        visible={showRegPassword}
                        onToggleVisible={() => setShowRegPassword((v) => !v)}
                        placeholder="Mínimo 4 caracteres"
                        autoComplete="new-password"
                        toggleLabelShow="Mostrar password"
                        toggleLabelHide="Ocultar password"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="reg-confirm-password"
                        className="font-label text-label-md uppercase tracking-wider text-on-surface-variant"
                      >
                        Confirmar Password
                      </label>
                      <PasswordField
                        id="reg-confirm-password"
                        value={regConfirmPassword}
                        onChange={setRegConfirmPassword}
                        visible={showRegConfirmPassword}
                        onToggleVisible={() => setShowRegConfirmPassword((v) => !v)}
                        placeholder="Repita a password"
                        autoComplete="new-password"
                        toggleLabelShow="Mostrar confirmação"
                        toggleLabelHide="Ocultar confirmação"
                      />
                    </div>
                  </div>

                  {regError && (
                    <div
                      role="alert"
                      className="p-3 rounded-md bg-error-container border border-outline-variant text-label-md font-label text-on-error-container flex items-center gap-2"
                    >
                      <Icon name="error" className="w-5 h-5" />
                      <span>{regError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded bg-primary hover:opacity-90 text-on-primary font-label text-label-lg shadow-sm transition-colors cursor-pointer mt-1"
                  >
                    <span>Criar Conta na Plataforma</span>
                    <Icon name="arrow_forward" className="w-5 h-5" />
                  </button>
                </form>
              )}

              <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-3 flex-wrap">
                <span className="text-body-sm text-on-surface-variant">
                  Já tem uma conta registada?
                </span>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-label text-label-md text-primary hover:underline cursor-pointer"
                >
                  Iniciar Sessão
                </button>
              </div>
            </>
          )}

          {mode === 'recover' && (
            <>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm uppercase tracking-wider text-primary">
                    Recuperação de Acesso
                  </span>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    <Icon name="arrow_back" className="w-4 h-4" />
                    <span>Voltar</span>
                  </button>
                </div>
                <h2 className="font-headline text-headline-lg text-on-surface">
                  Recuperar Senha
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  {recoverStep === 'identify' &&
                    'Introduza o seu username, email de recuperação ou código de estudante (ALN-XXXX).'}
                  {recoverStep === 'verify' &&
                    `Valide o código de segurança e defina uma nova password para ${recoverAccount?.username}.`}
                  {recoverStep === 'done' &&
                    'A sua password foi atualizada e guardada com segurança.'}
                </p>
              </div>

              {recoverStep === 'identify' && (
                <form onSubmit={handleRecoverIdentify} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="recover-identifier"
                      className="font-label text-label-md uppercase tracking-wider text-on-surface-variant"
                    >
                      Username, Email ou Código ALN
                    </label>
                    <div className="relative flex items-center">
                      <span className="text-on-surface-variant absolute left-3.5 pointer-events-none flex items-center">
                        <Icon name="person" className="w-5 h-5" />
                      </span>
                      <input
                        id="recover-identifier"
                        type="text"
                        value={recoverIdentifier}
                        onChange={(e) => setRecoverIdentifier(e.target.value)}
                        placeholder="Ex: stud, estudante@email.com ou ALN-4821"
                        className="w-full pl-11 pr-4 py-3 rounded border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        required
                      />
                    </div>
                  </div>

                  {recoverError && (
                    <div
                      role="alert"
                      className="p-3 rounded-md bg-error-container border border-outline-variant text-label-md font-label text-on-error-container flex items-center gap-2"
                    >
                      <Icon name="error" className="w-5 h-5" />
                      <span>{recoverError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded bg-primary hover:opacity-90 text-on-primary font-label text-label-lg shadow-sm transition-colors cursor-pointer"
                  >
                    <span>Verificar Conta</span>
                    <Icon name="arrow_forward" className="w-5 h-5" />
                  </button>
                </form>
              )}

              {recoverStep === 'verify' && recoverAccount && (
                <form onSubmit={handleRecoverReset} className="flex flex-col gap-4">
                  <div className="p-3.5 rounded-md bg-primary-container/35 border border-outline-variant flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-label text-label-md text-on-primary-container">
                        Conta encontrada: {recoverAccount.fullName} ({recoverAccount.username})
                      </span>
                      {recoverAccount.studentCode && (
                        <span className="font-mono text-label-sm text-primary tabular-nums">
                          {recoverAccount.studentCode}
                        </span>
                      )}
                    </div>
                    <p className="text-body-sm text-on-surface-variant">
                      Código de verificação gerado para {maskEmail(recoverAccount.email)}:{' '}
                      <strong className="font-mono text-primary tracking-widest tabular-nums">
                        {generatedToken}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="recover-token"
                        className="font-label text-label-md uppercase tracking-wider text-on-surface-variant"
                      >
                        Código de Verificação
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setGeneratedToken(issueRecoveryToken());
                          setRecoverError('');
                        }}
                        className="font-label text-label-sm text-primary hover:underline cursor-pointer"
                      >
                        Gerar novo código
                      </button>
                    </div>
                    <div className="relative flex items-center">
                      <span className="text-on-surface-variant absolute left-3.5 pointer-events-none flex items-center">
                        <Icon name="key" className="w-5 h-5" />
                      </span>
                      <input
                        id="recover-token"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={tokenInput}
                        onChange={(e) => setTokenInput(e.target.value)}
                        placeholder="Introduza os 6 dígitos"
                        className="w-full pl-11 pr-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-body-md font-mono tracking-widest text-on-surface placeholder:font-body placeholder:tracking-normal placeholder:text-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="recover-new-pass"
                        className="font-label text-label-md uppercase tracking-wider text-on-surface-variant"
                      >
                        Nova Password
                      </label>
                      <PasswordField
                        id="recover-new-pass"
                        value={newPasswordInput}
                        onChange={setNewPasswordInput}
                        visible={showNewPassword}
                        onToggleVisible={() => setShowNewPassword((v) => !v)}
                        placeholder="Mínimo 4 caracteres"
                        autoComplete="new-password"
                        toggleLabelShow="Mostrar password"
                        toggleLabelHide="Ocultar password"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="recover-confirm-pass"
                        className="font-label text-label-md uppercase tracking-wider text-on-surface-variant"
                      >
                        Confirmar Nova Password
                      </label>
                      <PasswordField
                        id="recover-confirm-pass"
                        value={confirmNewPasswordInput}
                        onChange={setConfirmNewPasswordInput}
                        visible={showConfirmNewPassword}
                        onToggleVisible={() => setShowConfirmNewPassword((v) => !v)}
                        placeholder="Repita a password"
                        autoComplete="new-password"
                        toggleLabelShow="Mostrar confirmação"
                        toggleLabelHide="Ocultar confirmação"
                      />
                    </div>
                  </div>

                  {recoverError && (
                    <div
                      role="alert"
                      className="p-3 rounded-md bg-error-container border border-outline-variant text-label-md font-label text-on-error-container flex items-center gap-2"
                    >
                      <Icon name="error" className="w-5 h-5" />
                      <span>{recoverError}</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setRecoverStep('identify');
                        setRecoverError('');
                      }}
                      className="w-full sm:w-auto px-5 py-3 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container-low cursor-pointer"
                    >
                      Alterar Conta
                    </button>
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 py-3 rounded bg-primary hover:opacity-90 text-on-primary font-label text-label-lg shadow-sm transition-colors cursor-pointer"
                    >
                      <Icon name="check_circle" className="w-5 h-5" />
                      <span>Redefinir Password</span>
                    </button>
                  </div>
                </form>
              )}

              {recoverStep === 'done' && (
                <div className="flex flex-col gap-4 p-5 rounded-md bg-success-container/60 border border-outline-variant">
                  <div className="flex items-center gap-2 text-on-success-container">
                    <Icon name="check_circle" className="w-6 h-6" />
                    <h3 className="font-title text-title-lg">Password redefinida com sucesso!</h3>
                  </div>
                  <p className="text-body-md text-on-success-container">
                    A credencial da conta <strong>{recoverAccount?.username}</strong> foi atualizada. Já pode iniciar sessão com a nova password.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const u = recoverAccount?.username || '';
                      switchMode('login');
                      setUsernameInput(u);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded bg-primary hover:opacity-90 text-on-primary font-label text-label-lg cursor-pointer"
                  >
                    <span>Ir para Iniciar Sessão</span>
                    <Icon name="arrow_forward" className="w-5 h-5" />
                  </button>
                </div>
              )}

              <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-3 flex-wrap">
                <span className="text-body-sm text-on-surface-variant">
                  Lembrou-se da password?
                </span>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-label text-label-md text-primary hover:underline cursor-pointer"
                >
                  Iniciar Sessão
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
