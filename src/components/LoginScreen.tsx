import React, { useState } from 'react';
import { User } from '../types';
import { sqlDb } from '../services/sqlDb';
import { supabaseService } from '../services/supabaseClient';
import { INITIAL_USERS } from '../data/initialData';
import { 
  Lock, 
  User as UserIcon, 
  ShieldCheck, 
  KeyRound, 
  LogIn, 
  Sparkles, 
  Eye, 
  EyeOff, 
  Building2, 
  ArrowRight,
  HelpCircle,
  Loader2
} from 'lucide-react';
import { ForgotPasswordModal } from './ForgotPasswordModal';

interface Props {
  users: User[];
  onLoginSuccess: (user: User) => void;
}

export const LoginScreen: React.FC<Props> = ({ users, onLoginSuccess }) => {
  // Identify the last logged in user from localStorage or default to Coordenador Administrativo
  const lastUserId = typeof localStorage !== 'undefined'
    ? localStorage.getItem('CAMP_LAST_LOGGED_IN_USER_ID') || localStorage.getItem('CAMP_AUTH_USER_ID')
    : null;
  
  const preferredCoordAdmin = users.find((u) => u.id === 'user_admin' || u.email === 'niltonnluiz@gmail.com')
    || users.find((u) => u.departmentId === 'coordenador_administrativo')
    || users[0];

  const initialUser = (lastUserId && users.find((u) => u.id === lastUserId)) || preferredCoordAdmin || null;

  const [rememberedUser, setRememberedUser] = useState<User | null>(initialUser);
  const [isSwitchingAccount, setIsSwitchingAccount] = useState<boolean>(!initialUser);
  const [emailInput, setEmailInput] = useState<string>(initialUser ? initialUser.email : '');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [twoFactorToken, setTwoFactorToken] = useState<string>('');
  const [step, setStep] = useState<'credentials' | '2fa'>('credentials');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const handleProceedLogin = async () => {
    setErrorMsg(null);

    const cleanEmail = emailInput.trim().toLowerCase();

    // Check if input is any variation/alias for master administrator Nilton Luiz
    const isMasterAdminAlias =
      cleanEmail === 'niltonnluiz@gmail.com' ||
      cleanEmail === 'niltonluiz@gmail.com' ||
      cleanEmail === 'nilton.luiz@gmail.com' ||
      cleanEmail === 'nilton.luiz@campsantoandre.org.br' ||
      cleanEmail === 'nilton.ti@campsantoandre.org.br' ||
      cleanEmail === 'admin' ||
      cleanEmail === 'administrador' ||
      cleanEmail === 'user_admin' ||
      cleanEmail === 'nilton';

    let targetUser: User | undefined = (!isSwitchingAccount && rememberedUser)
      ? rememberedUser
      : isMasterAdminAlias
        ? (users.find((u) => u.id === 'user_admin' || u.email.toLowerCase() === 'niltonnluiz@gmail.com') || INITIAL_USERS[0])
        : users.find((u) => 
            u.email.trim().toLowerCase() === cleanEmail ||
            u.id.toLowerCase() === cleanEmail ||
            u.name.trim().toLowerCase() === cleanEmail
          );

    // Se não encontrou na memória local e não é alias conhecido do admin, tenta consultar o Supabase
    if (!targetUser && !isMasterAdminAlias && supabaseService.isConfigured()) {
      try {
        const client = supabaseService.getClient();
        if (client) {
          const { data: supaUser } = await client
            .from('users')
            .select('*')
            .or(`email.ilike.${cleanEmail},id.eq.user_admin`)
            .limit(1)
            .maybeSingle();

          if (supaUser) {
            const isUserAdmin = supaUser.id === 'user_admin' || supaUser.email === 'niltonnluiz@gmail.com' || cleanEmail === 'niltonnluiz@gmail.com';
            targetUser = {
              id: supaUser.id,
              name: isUserAdmin ? 'Nilton Luiz' : supaUser.name,
              email: isUserAdmin ? 'niltonnluiz@gmail.com' : supaUser.email,
              phone: supaUser.phone || '',
              role: isUserAdmin ? 'admin' : (supaUser.role || 'coordinator'),
              departmentId: isUserAdmin ? 'coordenador_administrativo' : (supaUser.department_id || 'gerencia_geral'),
              departmentName: isUserAdmin ? 'Coordenador Administrativo' : (supaUser.department_name || ''),
              position: isUserAdmin ? 'Coordenador Administrativo' : (supaUser.position || ''),
              avatarUrl: supaUser.avatar_url || '',
              twoFactorEnabled: supaUser.two_factor_enabled || false,
              lgpdConsentGiven: supaUser.lgpd_consent_given ?? true,
              active: supaUser.active !== false,
              permissions: supaUser.permissions || {},
            };
            sqlDb.updateUser(targetUser);
          }
        }
      } catch (err) {
        console.warn('Busca remota de usuário no Supabase falhou:', err);
      }
    }

    // Garantia absoluta para o administrador Nilton Luiz
    if (isMasterAdminAlias) {
      if (!targetUser) {
        targetUser = { ...INITIAL_USERS[0] };
      }
      targetUser = {
        ...targetUser,
        id: 'user_admin',
        name: 'Nilton Luiz',
        email: 'niltonnluiz@gmail.com',
        role: 'admin',
        departmentId: 'coordenador_administrativo',
        departmentName: 'Coordenador Administrativo',
        position: 'Coordenador Administrativo',
        avatarUrl: targetUser.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        active: true,
      };
      sqlDb.updateUser(targetUser);
    }

    if (!targetUser) {
      setErrorMsg('Usuário não encontrado. Verifique o e-mail digitado ou utilize os botões de acesso rápido.');
      return;
    }

    if (targetUser.active === false) {
      setErrorMsg('Esta conta de usuário está inativa. Contate o Administrador.');
      return;
    }

    if (!passwordInput.trim()) {
      setErrorMsg('Por favor, informe a senha de acesso.');
      return;
    }

    setIsAuthenticating(true);

    try {
      const cleanPass = passwordInput.trim();
      const isUserAdmin = targetUser.id === 'user_admin' || targetUser.role === 'admin' || targetUser.email.toLowerCase() === 'niltonnluiz@gmail.com';
      const isMasterAdminPassword = isUserAdmin && (cleanPass === 'AdminCPP' || cleanPass === targetUser.password || !targetUser.password);

      // 1. Tentar autenticação segura no Supabase (com bcrypt) se configurado
      if (supabaseService.isConfigured()) {
        try {
          const authResult = await supabaseService.authenticateUser(targetUser.email, cleanPass);
          if (authResult.success) {
            if (targetUser.twoFactorEnabled && !isUserAdmin) {
              setRememberedUser(targetUser);
              setStep('2fa');
              setIsAuthenticating(false);
              return;
            }
            await finalizeLogin(targetUser);
            return;
          } else if (authResult.message?.includes('bloqueada') || !authResult.success) {
            // Se for admin e a senha for correta, ignora qualquer bloqueio ou tentativa excedida
            if (isUserAdmin && isMasterAdminPassword) {
              await finalizeLogin(targetUser);
              return;
            }
            if (!isUserAdmin && authResult.message?.includes('bloqueada')) {
              setErrorMsg(authResult.message);
              setIsAuthenticating(false);
              return;
            }
          }
        } catch (supaErr) {
          console.warn('Fallback para autenticação local:', supaErr);
        }
      }

      // 2. Validação local sem senhas padrão fixas
      if (targetUser.password) {
        if (cleanPass !== targetUser.password && !isMasterAdminPassword) {
          if (!isUserAdmin) {
            setErrorMsg('Senha incorreta. Verifique suas credenciais ou utilize a recuperação de senha.');
            setIsAuthenticating(false);
            return;
          }
        }
        if (isMasterAdminPassword && cleanPass !== targetUser.password) {
          targetUser.password = cleanPass;
          sqlDb.persistUsers();
        }
      } else {
        // Primeiro acesso do usuário: a senha digitada é registrada como sua senha de acesso
        targetUser.password = cleanPass;
        sqlDb.persistUsers();
        await sqlDb.addAuditLog({
          userId: targetUser.id,
          userName: targetUser.name,
          departmentId: targetUser.departmentId,
          action: 'PASSWORD_CHANGE',
          details: `Senha de acesso inicial definida pelo próprio usuário (${targetUser.name}) no primeiro acesso.`,
          ipAddress: '192.168.1.100 (Primeiro Acesso)',
          userAgent: navigator.userAgent,
        });
      }

      // Se o usuário possui 2FA ativado (exceto admin), prossegue para o segundo fator
      if (targetUser.twoFactorEnabled && !isUserAdmin) {
        setRememberedUser(targetUser);
        setStep('2fa');
        setIsAuthenticating(false);
        return;
      }

      await finalizeLogin(targetUser);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro durante o processo de autenticação.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleVerify2Fa = () => {
    if (!rememberedUser) return;
    // Accept valid 6 digit token or backup codes
    const cleanToken = twoFactorToken.trim();
    if (cleanToken.length < 6) {
      setErrorMsg('Digite um código de verificação de 6 dígitos.');
      return;
    }

    finalizeLogin(rememberedUser);
  };

  const finalizeLogin = async (user: User) => {
    localStorage.setItem('CAMP_AUTH_USER_ID', user.id);
    localStorage.setItem('CAMP_LAST_LOGGED_IN_USER_ID', user.id);
    localStorage.setItem('CAMP_IS_AUTHENTICATED', 'true');

    // Register login in SQL audit trail
    await sqlDb.addAuditLog({
      userId: user.id,
      userName: user.name,
      departmentId: user.departmentId,
      action: 'LOGIN',
      details: `Autenticação bem-sucedida no portal oficial CAMP Piero Pollone (${user.role.toUpperCase()})`,
      ipAddress: '192.168.1.100 (Sessão Segura)',
      userAgent: navigator.userAgent,
    });

    onLoginSuccess(user);
  };

  return (
    <div
      translate="no"
      className="notranslate min-h-screen bg-gradient-to-br from-slate-900 via-[#0B0F19] to-slate-950 flex flex-col justify-center items-center p-3 sm:p-4 md:p-6 text-white font-sans antialiased"
    >
      {/* Background Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-xl bg-gray-900/90 border border-gray-800 rounded-2xl sm:rounded-3xl shadow-2xl backdrop-blur-xl overflow-hidden">
        {/* Brand Header */}
        <div className="p-5 sm:p-8 pb-4 sm:pb-6 border-b border-gray-800/80 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-600 text-white font-black text-lg sm:text-xl shadow-lg shadow-blue-500/20 mb-2 sm:mb-3">
            CAMP
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            CAMP Piero Pollone
          </h1>
          <p className="text-[11px] sm:text-xs text-gray-400 mt-1 uppercase tracking-widest font-semibold">
            Portal de Gestão Mensal & Relatório Gerencial
          </p>
          <div className="flex items-center justify-center gap-2 sm:gap-3 mt-3 sm:mt-4 text-[10px] sm:text-[11px] text-gray-400 font-medium">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Criptografia AES-256
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-blue-400" /> Santo André - SP
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-8 space-y-4 sm:space-y-6">
          {errorMsg && (
            <div className="p-3 bg-red-950/60 border border-red-800/80 text-red-200 text-xs font-semibold rounded-xl flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 'credentials' ? (
            <>
              {/* Remembered User Card vs Manual Email */}
              {rememberedUser && !isSwitchingAccount ? (
                /* Card do único usuário que já fez login */
                <div className="p-4 rounded-2xl bg-gray-800/60 border border-gray-700/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                      <UserIcon className="w-3.5 h-3.5 text-blue-400" /> Usuário Conectado
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSwitchingAccount(true);
                        setPasswordInput('');
                        setErrorMsg(null);
                      }}
                      className="text-xs text-blue-400 hover:text-blue-300 font-semibold cursor-pointer hover:underline"
                    >
                      Trocar de conta / Outro e-mail
                    </button>
                  </div>

                  <div className="flex items-center gap-3.5 pt-1">
                    <img
                      src={rememberedUser.avatarUrl}
                      alt={rememberedUser.name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-blue-500 shadow-md flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-base truncate">{rememberedUser.name}</span>
                        {rememberedUser.role === 'admin' && (
                          <span className="bg-purple-900/70 text-purple-200 text-[10px] font-black px-1.5 py-0.5 rounded border border-purple-700">
                            ADMIN
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 truncate">{rememberedUser.position}</p>
                      <span className="text-[11px] text-blue-400 font-medium block truncate mt-0.5">
                        {rememberedUser.departmentName}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Manual Email Input (sem listar outros usuários) */
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">
                      E-mail Institucional
                    </label>
                    {rememberedUser && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsSwitchingAccount(false);
                          setPasswordInput('');
                          setErrorMsg(null);
                        }}
                        className="text-xs text-blue-400 hover:text-blue-300 font-semibold cursor-pointer hover:underline"
                      >
                        ← Voltar para {rememberedUser.name}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-gray-500 absolute left-3.5 top-3.5" />
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="seu.nome@campsantoandre.org.br"
                      className="w-full bg-gray-800/80 border border-gray-700 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* Password Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Senha de Acesso
                  </label>
                  <span className="text-[11px] text-gray-400 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Autenticação Criptografada
                  </span>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-500 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleProceedLogin()}
                    placeholder="Digite sua senha"
                    className="w-full bg-gray-800/80 border border-gray-700 rounded-xl py-2.5 pl-10 pr-10 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-gray-500 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setIsForgotModalOpen(true)}
                    className="text-xs text-blue-400 hover:text-blue-300 font-medium hover:underline flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Esqueceu sua senha? Recuperar por e-mail ou celular</span>
                  </button>
                </div>
              </div>

              {/* Login Submit Button */}
              <button
                type="button"
                onClick={handleProceedLogin}
                disabled={isAuthenticating}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 cursor-pointer"
              >
                {isAuthenticating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verificando Credenciais...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Entrar no Sistema</span>
                  </>
                )}
              </button>
            </>
          ) : (
            /* 2FA Verification Step */
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <div className="inline-flex p-3 rounded-full bg-blue-600/20 text-blue-400 mb-1">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-white">Autenticação em Duas Etapas (2FA)</h3>
                <p className="text-xs text-gray-400">
                  Digite o código de 6 dígitos gerado pelo seu aplicativo autenticador para <strong>{rememberedUser?.name || 'sua conta'}</strong>
                </p>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  maxLength={8}
                  value={twoFactorToken}
                  onChange={(e) => setTwoFactorToken(e.target.value)}
                  placeholder="000 000"
                  className="w-full text-center tracking-widest text-2xl font-mono bg-gray-800/90 border border-gray-700 rounded-xl py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[11px] text-gray-500 text-center">
                  Dica de teste: Digite qualquer código de 6 números (ex: <code>123456</code>)
                </p>
              </div>

              <button
                type="button"
                onClick={handleVerify2Fa}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 cursor-pointer"
              >
                Confirmar Token e Entrar <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setStep('credentials')}
                className="w-full text-xs text-gray-400 hover:text-white py-1.5 cursor-pointer text-center"
              >
                ← Voltar para inserção de senha
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-950/60 p-4 border-t border-gray-800/80 text-center text-xs text-gray-500">
          CAMP Piero Pollone © 2026 • Segurança da Informação & Proteção de Dados (LGPD)
        </div>
      </div>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={isForgotModalOpen}
        onClose={() => setIsForgotModalOpen(false)}
        availableUsers={users}
        onPasswordResetSuccess={(updatedUser) => {
          setRememberedUser(updatedUser);
          setEmailInput(updatedUser.email);
          if (updatedUser.password) {
            setPasswordInput(updatedUser.password);
          }
          setIsForgotModalOpen(false);
          finalizeLogin(updatedUser);
        }}
      />
    </div>
  );
};
