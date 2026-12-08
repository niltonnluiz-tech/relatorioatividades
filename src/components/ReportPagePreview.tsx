/**
 * ReportPagePreview: Pixel-perfect browser representation of the 15-page official report.
 * Accurately mimics the exact typography, dark banners, dot matrix, bar charts, tables,
 * and institutional footer badges of the attached PDF.
 */
import React, { useState, useEffect } from 'react';
import { MonthlyReport, User, InstitutionSettings, DepartmentId, DepartmentReportData } from '../types';
import { sqlDb } from '../services/sqlDb';
import { LogoTarget } from './BrandingSettingsModal';
import { processUploadedImageFile } from '../services/imageUtils';
import { 
  BarChart3, 
  Settings2, 
  Users, 
  FileCheck, 
  Award, 
  TrendingUp,
  Camera,
  Upload,
  Image as ImageIcon,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Building,
  Lock,
  EyeOff,
  ShieldAlert
} from 'lucide-react';
import { canUserViewFinancials } from '../utils/permissions';
import { getReportPages, getReportPageCount } from '../constants/reportPages';
import { getSectorDescription, getSectorName } from '../constants/sectors';

interface Props {
  report: MonthlyReport;
  pageNumber: number; // 1 to totalPages
  currentUser?: User;
  onNavigatePage?: (page: number) => void;
  onOpenHiringModal?: () => void;
  onOpenBrandingModal?: (targetLogo?: LogoTarget) => void;
}

export const ReportPagePreview: React.FC<Props> = ({ 
  report, 
  pageNumber, 
  currentUser,
  onNavigatePage,
  onOpenHiringModal,
  onOpenBrandingModal
}) => {
  const [institutionSettings, setInstitutionSettings] = useState<InstitutionSettings>(() => sqlDb.getInstitutionSettings());
  const [uploadToast, setUploadToast] = useState<string | null>(null);

  // Re-sync institutionSettings whenever modal or storage updates
  useEffect(() => {
    setInstitutionSettings(sqlDb.getInstitutionSettings());
  }, [report, pageNumber]);

  const handleDirectLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: LogoTarget) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Por favor, selecione um arquivo de imagem válido (PNG, JPG, SVG, WebP).');
      return;
    }

    try {
      const base64 = await processUploadedImageFile(file);
      const updates: Partial<InstitutionSettings> = {};
      let label = '';
      if (target === 'camp') {
        updates.logoUrl = base64;
        label = 'Logotipo CAMP Santo André';
      } else if (target === 'rotary') {
        updates.rotaryLogoUrl = base64;
        label = 'Logotipo Rotary Club';
      } else if (target === 'abtrf') {
        updates.abtrfLogoUrl = base64;
        label = 'Selo ABTRF Empresa Cidadã';
      } else if (target === 'ong') {
        updates.ongVerificadaLogoUrl = base64;
        label = 'Selo ONG Verificada';
      } else if (target === 'transparencia') {
        updates.transparenciaLogoUrl = base64;
        label = 'Selo Transparência';
      } else if (target === 'coverBanner') {
        updates.coverBannerLogoUrl = base64;
        label = 'Banner de Capa';
      }

      const activeUser = currentUser || sqlDb.getUsers()[0];
      const updated = await sqlDb.updateInstitutionSettings(updates, activeUser);
      setInstitutionSettings(updated);
      setUploadToast(`${label} atualizado sem distorção!`);
      setTimeout(() => setUploadToast(null), 3500);
    } catch (err: any) {
      alert(`Erro ao processar imagem: ${err.message}`);
    }
  };

  // Page header present on report pages
  const renderHeader = (title?: string, description?: string) => (
    <div className="relative mb-4 sm:mb-6">
      <div className="flex items-center justify-between gap-3">
        {/* Black month tag + institution logo */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <div className="bg-[#0B0F19] text-white px-2.5 sm:px-3 py-1 rounded text-[11px] sm:text-xs font-bold tracking-wider">
            {report.monthName.toUpperCase()} DE {report.year}
          </div>
          {institutionSettings.logoUrl && (
            <img
              src={institutionSettings.logoUrl}
              alt="Logo CAMP"
              className="h-5 sm:h-6 max-w-[80px] sm:max-w-[90px] object-contain"
            />
          )}
        </div>

        {/* Dot matrix pattern */}
        <div className="grid grid-cols-6 gap-1 sm:gap-1.5 opacity-90 shrink-0">
          {Array.from({ length: 24 }).map((_, i) => (
            <div key={i} className="w-1 sm:w-1.5 h-1 sm:h-1.5 rounded-full bg-[#0B0F19]" />
          ))}
        </div>
      </div>

      {title && (
        <div className="mt-3 sm:mt-4 border-b-2 border-[#0B0F19] pb-2 inline-block max-w-full">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-[#0B0F19] tracking-tight break-words">{title}</h2>
          {description && (
            <p className="text-xs sm:text-sm text-gray-600 mt-1 italic font-medium">{description}</p>
          )}
        </div>
      )}
    </div>
  );

  // Coordinator Contact Card
  const renderCoordinator = (
    name: string,
    title: string,
    phone: string,
    email: string,
    avatarUrl?: string
  ) => {
    // Resolve fallback avatar if not provided
    let resolvedAvatar = avatarUrl && avatarUrl.trim().length > 0 ? avatarUrl : '';
    if (!resolvedAvatar) {
      const allUsers = sqlDb.getUsers();
      const matched = allUsers.find(
        (u) =>
          (u.name && name && u.name.toLowerCase() === name.toLowerCase()) ||
          (u.email && email && u.email.toLowerCase() === email.toLowerCase()) ||
          (u.position && title && u.position.toLowerCase() === title.toLowerCase())
      );
      if (matched?.avatarUrl) {
        resolvedAvatar = matched.avatarUrl;
      }
    }

    return (
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 sm:gap-5 my-4 sm:my-6 p-3.5 sm:p-4 rounded-xl bg-gray-50 border border-gray-100">
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-gray-200 bg-gray-200 flex-shrink-0 shadow-sm flex items-center justify-center text-gray-600 font-bold text-lg sm:text-xl relative">
          <span className="select-none">{name.split(' ').map((n) => n[0]).slice(0, 2).join('')}</span>
          {resolvedAvatar ? (
            <img
              src={resolvedAvatar}
              alt={name}
              className="absolute inset-0 w-full h-full object-cover"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg sm:text-xl font-bold text-[#0B0F19] leading-snug break-words">{name}</h3>
          <p className="text-xs sm:text-sm font-semibold text-gray-600 mb-1.5">{title}</p>
          <div className="space-y-0.5 text-xs">
            <p className="flex items-center gap-2 font-medium text-gray-800">
              <span className="font-bold">Tel:</span> {phone}
            </p>
            <p className="flex items-center gap-2 font-medium text-blue-700 break-all">
              <span className="font-bold text-gray-800">Email:</span> {email}
            </p>
          </div>
        </div>
      </div>
    );
  };

  // Helper to render bullet activities with formatted date badge if present
  const renderBulletActivity = (act: string, idx: number) => {
    const match = act.match(/^\[(\d{2}\/\d{2}(?:\/\d{4})?)\]\s*(.*)/);
    if (match) {
      const dateStr = match[1];
      const content = match[2];
      return (
        <div key={idx} className="flex items-start gap-2.5 text-xs md:text-sm text-gray-800">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0B0F19] mt-2 flex-shrink-0" />
          <span className="leading-relaxed font-medium">
            <span className="inline-flex items-center text-[10px] font-mono font-bold text-blue-800 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded mr-1.5">
              📅 {dateStr}
            </span>
            {content}
          </span>
        </div>
      );
    }
    return (
      <div key={idx} className="flex items-start gap-2.5 text-xs md:text-sm text-gray-800">
        <span className="w-1.5 h-1.5 rounded-full bg-[#0B0F19] mt-2 flex-shrink-0" />
        <span className="leading-relaxed font-medium">{act}</span>
      </div>
    );
  };

  // PAGE 1: CAPA OFICIAL
  const renderCapa = () => (
          <div className="flex flex-col h-full justify-between">
            {/* Upload Notification Toast */}
            {uploadToast && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900 text-xs font-bold flex items-center justify-between shadow-sm animate-in fade-in">
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  {uploadToast}
                </span>
                <span className="text-[10px] text-emerald-700">Persistido no Banco de Dados</span>
              </div>
            )}

            {/* Top dark block */}
            <div className="bg-[#0B0F19] text-white p-5 sm:p-8 rounded-t-xl -m-4 sm:-m-6 md:-m-10 mb-6 sm:mb-8 relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="text-xl sm:text-2xl font-bold">{report.monthName}</div>
                <div className="text-lg sm:text-xl font-bold opacity-90">{report.year}</div>
                <div className="w-16 h-1 bg-white my-3 sm:my-4" />
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-black leading-tight tracking-wider mt-2">
                  RELATÓRIO
                  <br />
                  GERENCIAL
                </h1>
              </div>

              {/* Cover Logo Display with direct upload */}
              <div className="relative group self-center sm:self-auto p-2 bg-white/10 rounded-2xl border border-white/20">
                {institutionSettings.logoUrl ? (
                  <img
                    src={institutionSettings.logoUrl}
                    alt="Logo CAMP"
                    className="w-24 h-24 object-contain"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-xl bg-white/10 flex flex-col items-center justify-center font-black text-xl text-white">
                    <span>CAMP</span>
                    <span className="text-[10px] font-normal opacity-70">Oficial</span>
                  </div>
                )}
                <label
                  title="Fazer upload de nova imagem para o logotipo da capa"
                  className="absolute inset-0 bg-black/75 text-white rounded-2xl opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity cursor-pointer p-2 text-center"
                >
                  <Camera className="w-5 h-5 mb-1 text-blue-400" />
                  <span className="text-[10px] font-bold leading-tight">Trocar Logo (Upload)</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleDirectLogoUpload(e, 'camp')}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Institution Name & Info */}
            <div className="px-2 my-auto">
              <h2 className="text-2xl md:text-3xl font-black text-[#0B0F19] mb-4">
                {report.institution}
              </h2>
              <div className="w-full h-0.5 bg-gray-200 mb-8" />

              <div className="space-y-4 text-sm md:text-base font-semibold text-gray-800">
                <div className="flex items-center gap-3">
                  <span className="w-6 text-center text-lg">🌐</span>
                  <span>{report.website}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-6 text-center text-lg">📞</span>
                  <span>{report.phone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-6 text-center text-lg">📍</span>
                  <span>{report.address}</span>
                </div>
              </div>
            </div>

            {/* Institutional stamps / badges with full upload capability */}
            <div className="pt-8 border-t border-gray-200 mt-8">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  Selos & Logotipos Oficiais (Passe o mouse ou clique para fazer upload de cada imagem):
                </span>
                {onOpenBrandingModal && (
                  <button
                    type="button"
                    onClick={() => onOpenBrandingModal()}
                    className="text-[11px] text-blue-700 hover:text-blue-900 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" /> Gerenciar Todos os Logotipos
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-center justify-items-center text-center">
                {/* 1. CAMP Logo */}
                <div className="group relative p-2 border border-gray-200 hover:border-blue-400 rounded-lg w-full flex flex-col items-center justify-center bg-white min-h-[78px] transition-all">
                  {institutionSettings.logoUrl ? (
                    <img src={institutionSettings.logoUrl} alt="CAMP" className="max-h-8 max-w-[85px] object-contain mb-1" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-cyan-700 text-white flex items-center justify-center text-xs font-black mb-1">
                      CAMP
                    </div>
                  )}
                  <span className="text-[9px] font-bold text-cyan-900 leading-tight">CAMP SANTO ANDRÉ</span>

                  <label
                    title="Fazer upload de nova imagem do Logo CAMP"
                    className="absolute inset-0 bg-blue-900/85 text-white rounded-lg opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity cursor-pointer p-1"
                  >
                    <Camera className="w-4 h-4 mb-0.5" />
                    <span className="text-[9px] font-bold">Upload Logo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDirectLogoUpload(e, 'camp')}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* 2. Rotary Logo */}
                <div className="group relative p-2 border border-gray-200 hover:border-blue-400 rounded-lg w-full flex flex-col items-center justify-center bg-white min-h-[78px] transition-all">
                  {institutionSettings.rotaryLogoUrl ? (
                    <img src={institutionSettings.rotaryLogoUrl} alt="Rotary" className="max-h-8 max-w-[85px] object-contain mb-1" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-blue-700 text-white flex items-center justify-center text-xs font-bold mb-1">
                      ⚙️
                    </div>
                  )}
                  <span className="text-[9px] font-bold text-blue-900 leading-tight">Rotary Club Santo André</span>

                  <label
                    title="Fazer upload de nova imagem do Rotary"
                    className="absolute inset-0 bg-blue-900/85 text-white rounded-lg opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity cursor-pointer p-1"
                  >
                    <Camera className="w-4 h-4 mb-0.5" />
                    <span className="text-[9px] font-bold">Upload Logo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDirectLogoUpload(e, 'rotary')}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* 3. ABTRF Empresa Cidadã */}
                <div className="group relative p-2 rounded-lg w-full flex flex-col items-center justify-center bg-blue-950 text-white min-h-[78px] overflow-hidden transition-all border border-blue-900 hover:border-blue-400">
                  {institutionSettings.abtrfLogoUrl ? (
                    <img src={institutionSettings.abtrfLogoUrl} alt="ABTRF" className="max-h-12 max-w-[95px] object-contain" />
                  ) : (
                    <div className="text-[8px] font-bold leading-tight text-center">
                      <span>SELO DE RESPONSABILIDADE</span>
                      <span className="text-yellow-400 font-extrabold text-[9px] block">EMPRESA CIDADÃ</span>
                      <span>ABTRF 2025-26</span>
                    </div>
                  )}

                  <label
                    title="Fazer upload de nova imagem do Selo ABTRF"
                    className="absolute inset-0 bg-blue-900/85 text-white rounded-lg opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity cursor-pointer p-1"
                  >
                    <Camera className="w-4 h-4 mb-0.5" />
                    <span className="text-[9px] font-bold">Upload Selo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDirectLogoUpload(e, 'abtrf')}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* 4. ONG Verificada */}
                <div className="group relative p-2 border-2 border-emerald-500 bg-emerald-50 rounded-lg w-full flex flex-col items-center justify-center text-emerald-800 font-bold text-[9px] leading-tight min-h-[78px] overflow-hidden transition-all hover:border-emerald-600">
                  {institutionSettings.ongVerificadaLogoUrl ? (
                    <img src={institutionSettings.ongVerificadaLogoUrl} alt="ONG Verificada" className="max-h-12 max-w-[95px] object-contain" />
                  ) : (
                    <>
                      <span>✓ CERTIFICADORA</span>
                      <span className="font-black text-[10px]">ONG VERIFICADA</span>
                    </>
                  )}

                  <label
                    title="Fazer upload de nova imagem do Selo ONG Verificada"
                    className="absolute inset-0 bg-emerald-900/85 text-white rounded-lg opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity cursor-pointer p-1"
                  >
                    <Camera className="w-4 h-4 mb-0.5" />
                    <span className="text-[9px] font-bold">Upload Selo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDirectLogoUpload(e, 'ong')}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* 5. Transparência */}
                <div className="group relative p-2 border-2 border-teal-500 bg-teal-50 rounded-lg w-full flex flex-col items-center justify-center text-teal-900 font-bold text-[9px] leading-tight col-span-2 sm:col-span-1 min-h-[78px] overflow-hidden transition-all hover:border-teal-600">
                  {institutionSettings.transparenciaLogoUrl ? (
                    <img src={institutionSettings.transparenciaLogoUrl} alt="Transparência" className="max-h-12 max-w-[95px] object-contain" />
                  ) : (
                    <>
                      <span>SELO OFICIAL</span>
                      <span className="font-black text-[10px]">TRANSPARÊNCIA</span>
                    </>
                  )}

                  <label
                    title="Fazer upload de nova imagem do Selo Transparência"
                    className="absolute inset-0 bg-teal-900/85 text-white rounded-lg opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity cursor-pointer p-1"
                  >
                    <Camera className="w-4 h-4 mb-0.5" />
                    <span className="text-[9px] font-bold">Upload Selo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDirectLogoUpload(e, 'transparencia')}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
  );

  // PAGE 2: CONTRATADOS & GRÁFICOS
  const renderContratados = () => {
    const hiringConfig = report.hiringDashboard || {
          displayMode: '2_previous_and_current' as const,
          previousMonth2: {
            monthName: 'Maio 2026',
            aprendizesContratados: report.hiringHistory?.maio?.aprendizes || 667,
            contratosEmProcesso: 42,
            estagiarios: report.hiringHistory?.maio?.estagiarios || 52,
          },
          previousMonth1: {
            monthName: 'Junho 2026',
            aprendizesContratados: report.hiringHistory?.junho?.aprendizes || 649,
            contratosEmProcesso: 38,
            estagiarios: report.hiringHistory?.junho?.estagiarios || 58,
          },
          currentMonth: {
            monthName: report.fullTitle || 'Julho de 2026',
            aprendizesContratados: report.hiringHistory?.julho?.aprendizes || 629,
            contratosEmProcesso: 45,
            estagiarios: report.hiringHistory?.julho?.estagiarios || 51,
          },
        };

        const isTwoPrev = hiringConfig.displayMode === '2_previous_and_current';
        const displayedMonths = isTwoPrev
          ? [
              { data: hiringConfig.previousMonth2, label: 'Mês Anterior 2', isCur: false },
              { data: hiringConfig.previousMonth1, label: 'Mês Anterior 1', isCur: false },
              { data: hiringConfig.currentMonth, label: 'Mês Atual', isCur: true },
            ]
          : [
              { data: hiringConfig.previousMonth1, label: 'Mês Anterior', isCur: false },
              { data: hiringConfig.currentMonth, label: 'Mês Atual', isCur: true },
            ];

        // Max scale calculation
        const maxVal = Math.max(
          700,
          hiringConfig.currentMonth?.aprendizesContratados || 0,
          hiringConfig.previousMonth1?.aprendizesContratados || 0,
          hiringConfig.previousMonth2?.aprendizesContratados || 0
        );

        return (
          <div>
            {renderHeader()}
            
            {/* Header + Action */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 border-b border-gray-200 pb-4">
              <div>
                <h3 className="text-xl md:text-2xl font-black text-gray-900 tracking-tight">
                  Contratados e em processo de contratação
                </h3>
                <p className="text-xs text-gray-500 mt-0.5 font-medium">
                  {isTwoPrev
                    ? 'Exibindo comparativo de 2 meses anteriores e o mês atual'
                    : 'Exibindo comparativo de 1 mês anterior e o mês atual'}
                </p>
              </div>

              {onOpenHiringModal && (
                <button
                  onClick={onOpenHiringModal}
                  className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white border border-blue-200 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
                >
                  <Settings2 className="w-3.5 h-3.5" /> Cadastrar / Ajustar Dados
                </button>
              )}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center justify-center gap-6 mb-6 text-xs font-bold text-gray-700 bg-gray-50 p-2.5 rounded-xl border border-gray-200">
              <div className="flex items-center gap-2">
                <div className="w-3.5 h-3.5 rounded bg-[#0B0F19]" />
                <span>Aprendizes Contratados</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3.5 h-3.5 rounded bg-blue-600" />
                <span>Contratos em Processo</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3.5 h-3.5 rounded bg-slate-600" />
                <span>Estagiários</span>
              </div>
            </div>

            {/* Comparative Cards Grid */}
            <div className={`grid grid-cols-1 ${isTwoPrev ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-6 mb-8`}>
              {displayedMonths.map((m, idx) => {
                const aprHeight = Math.max(12, Math.round(((m.data.aprendizesContratados || 0) / maxVal) * 160));
                const procHeight = Math.max(12, Math.round(((m.data.contratosEmProcesso || 0) / maxVal) * 160));
                const estHeight = Math.max(12, Math.round(((m.data.estagiarios || 0) / maxVal) * 160));

                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border transition-all p-5 flex flex-col justify-between ${
                      m.isCur
                        ? 'border-2 border-[#0B0F19] bg-white shadow-md ring-4 ring-blue-50'
                        : 'border-gray-200 bg-gray-50/70 hover:bg-white hover:shadow-sm'
                    }`}
                  >
                    <div>
                      {/* Card Header */}
                      <div className="flex items-center justify-between border-b border-gray-200 pb-3 mb-4">
                        <div>
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                            {m.label}
                          </span>
                          <h4 className={`font-black text-lg ${m.isCur ? 'text-[#0B0F19]' : 'text-gray-800'}`}>
                            {m.data.monthName}
                          </h4>
                        </div>
                        {m.isCur && (
                          <span className="bg-[#0B0F19] text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                            Ativo
                          </span>
                        )}
                      </div>

                      {/* Chart Bars */}
                      <div className="h-48 flex items-end justify-around border-b border-gray-300 pb-2 relative px-2">
                        {/* Bar 1: Aprendizes */}
                        <div className="flex flex-col items-center flex-1 max-w-[50px]">
                          <span className="text-[11px] font-black text-gray-900 mb-1">
                            {m.data.aprendizesContratados}
                          </span>
                          <div
                            style={{ height: `${aprHeight}px` }}
                            className="bg-[#0B0F19] text-white w-full rounded-t-md flex items-center justify-center font-black text-xs shadow-xs"
                          />
                          <span className="text-[10px] text-gray-600 font-bold mt-2 text-center leading-tight">
                            Aprendizes
                          </span>
                        </div>

                        {/* Bar 2: Em Processo */}
                        <div className="flex flex-col items-center flex-1 max-w-[50px]">
                          <span className="text-[11px] font-black text-blue-700 mb-1">
                            {m.data.contratosEmProcesso}
                          </span>
                          <div
                            style={{ height: `${procHeight}px` }}
                            className="bg-blue-600 text-white w-full rounded-t-md flex items-center justify-center font-bold text-xs shadow-xs"
                          />
                          <span className="text-[10px] text-blue-800 font-bold mt-2 text-center leading-tight">
                            Em Processo
                          </span>
                        </div>

                        {/* Bar 3: Estagiários */}
                        <div className="flex flex-col items-center flex-1 max-w-[50px]">
                          <span className="text-[11px] font-black text-slate-700 mb-1">
                            {m.data.estagiarios}
                          </span>
                          <div
                            style={{ height: `${estHeight}px` }}
                            className="bg-slate-600 text-white w-full rounded-t-md flex items-center justify-center font-bold text-xs shadow-xs"
                          />
                          <span className="text-[10px] text-slate-700 font-bold mt-2 text-center leading-tight">
                            Estagiários
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Consolidated Comparison Table */}
            <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-xs bg-white">
              <div className="bg-[#0B0F19] text-white px-4 py-2.5 flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-400" /> Demonstrativo Consolidado de Contratações
                </span>
                <span className="text-[11px] text-gray-300">
                  Valores oficiais apurados
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-100 text-gray-700 font-bold border-b border-gray-200">
                      <th className="p-3">Categoria de Contrato</th>
                      {displayedMonths.map((m, idx) => (
                        <th key={idx} className={`p-3 text-center ${m.isCur ? 'bg-blue-50 text-blue-950 font-black' : ''}`}>
                          {m.data.monthName} {m.isCur ? '(Atual)' : ''}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 text-gray-800">
                    <tr className="hover:bg-gray-50/80">
                      <td className="p-3 font-bold flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded bg-[#0B0F19]" />
                        Aprendizes Contratados
                      </td>
                      {displayedMonths.map((m, idx) => (
                        <td key={idx} className={`p-3 text-center font-bold text-sm ${m.isCur ? 'bg-blue-50/50 text-[#0B0F19]' : ''}`}>
                          {m.data.aprendizesContratados}
                        </td>
                      ))}
                    </tr>
                    <tr className="hover:bg-gray-50/80">
                      <td className="p-3 font-bold flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded bg-blue-600" />
                        Contratos em Processo
                      </td>
                      {displayedMonths.map((m, idx) => (
                        <td key={idx} className={`p-3 text-center font-bold text-sm ${m.isCur ? 'bg-blue-50/50 text-blue-700' : ''}`}>
                          {m.data.contratosEmProcesso}
                        </td>
                      ))}
                    </tr>
                    <tr className="hover:bg-gray-50/80">
                      <td className="p-3 font-bold flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded bg-slate-600" />
                        Estagiários
                      </td>
                      {displayedMonths.map((m, idx) => (
                        <td key={idx} className={`p-3 text-center font-bold text-sm ${m.isCur ? 'bg-blue-50/50 text-slate-700' : ''}`}>
                          {m.data.estagiarios}
                        </td>
                      ))}
                    </tr>
                    <tr className="bg-gray-50 font-black text-gray-900 border-t-2 border-gray-300">
                      <td className="p-3">TOTAL GERAL DE JOVENS ATENDIDOS</td>
                      {displayedMonths.map((m, idx) => {
                        const tot = (m.data.aprendizesContratados || 0) + (m.data.contratosEmProcesso || 0) + (m.data.estagiarios || 0);
                        return (
                          <td key={idx} className={`p-3 text-center font-black text-sm ${m.isCur ? 'bg-blue-100 text-blue-900' : ''}`}>
                            {tot}
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
  };

  // PAGE: GESTÃO DE PESSOAS | RH
  const renderRh = () => {
    const rh = report.departments.rh;
    if (!rh) return renderDepartmentPage('rh', 'Gestão de Pessoas | RH');
    const hasMetrics = rh.metrics && rh.metrics.length > 0;
    const hasSubMetrics = (rh.subMetrics?.[0]?.items || []).length > 0;
    const hasBullets = rh.bulletActivities && rh.bulletActivities.length > 0;

    return (
      <div>
        {renderHeader('Gestão de Pessoas | RH', getSectorDescription('rh'))}
        {renderCoordinator(
          rh.coordinatorName,
          rh.coordinatorTitle,
          rh.coordinatorPhone,
          rh.coordinatorEmail,
          rh.coordinatorAvatar
        )}

        {/* Tópicos & Atividades Realizadas no Início */}
        {hasBullets && (
          <div className="mb-6">
            <h3 className="text-base sm:text-lg font-bold text-[#0B0F19] mb-3 flex items-center gap-2">
              <span>Atividades & Ações Realizadas</span>
              <span className="bg-blue-100 text-blue-900 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {rh.bulletActivities!.length}
              </span>
            </h3>
            <div className="space-y-2.5 pl-2">
              {rh.bulletActivities!.map((act, idx) => renderBulletActivity(act, idx))}
            </div>
          </div>
        )}

            {/* Table 1: Indicador / Quantidade */}
            {hasMetrics && (
              <div className="border border-gray-300 rounded-lg overflow-x-auto mb-6">
                <table className="w-full text-xs md:text-sm min-w-[280px]">
                  <thead>
                    <tr className="bg-[#0B0F19] text-white">
                      <th className="p-2.5 text-left font-bold">Indicador</th>
                      <th className="p-2.5 text-center font-bold w-28">Quantidade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {rh.metrics.map((m) => (
                      <tr key={m.id} className="hover:bg-gray-50">
                        <td className="p-2 font-medium text-gray-900">{m.label}</td>
                        <td className="p-2 text-center font-bold text-gray-800">{m.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Table 2: Despesas */}
            {hasSubMetrics && (
              <div className="border border-gray-300 rounded-lg overflow-x-auto">
                <div className="bg-[#0B0F19] text-white px-3 py-1.5 flex items-center justify-between text-xs font-semibold">
                  <span>Despesas (Colaboradores e Aprendizes)</span>
                  <span className="bg-emerald-600/40 text-emerald-200 text-[10px] px-2 py-0.5 rounded flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Criptografado E2EE
                  </span>
                </div>
                <table className="w-full text-xs md:text-sm">
                  <thead>
                    <tr className="bg-gray-100 text-gray-800 border-b border-gray-300">
                      <th className="p-2.5 text-left font-bold">Despesas</th>
                      <th className="p-2.5 text-right font-bold w-44">Valor R$</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {(rh.subMetrics?.[0]?.items || []).map((m) => {
                      const hasFinancePerm = canUserViewFinancials(currentUser);
                      return (
                        <tr key={m.id} className="hover:bg-gray-50">
                          <td className="p-2 font-medium text-gray-900">{m.label}</td>
                          <td className="p-2 text-right font-mono font-bold text-gray-900">
                            {hasFinancePerm ? (
                              m.value
                            ) : (
                              <span className="inline-flex items-center gap-1 text-gray-500 font-sans text-xs bg-gray-100 px-2 py-0.5 rounded">
                                <Lock className="w-3 h-3 text-amber-600" />
                                <span>•••••• (Sigilo)</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {!hasBullets && !hasMetrics && !hasSubMetrics && (
              <div className="p-6 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-center text-gray-500 text-xs">
                Nenhum lançamento registrado para este departamento neste mês.
              </div>
            )}
          </div>
        );
  };

  // PAGE: FINANCEIRO
  const renderFinanceiro = () => {
    const fin = report.departments.financeiro;
    if (!fin) return renderDepartmentPage('financeiro', 'Financeiro');
    const hasFinancialAccess = canUserViewFinancials(currentUser);
    const hasMetrics = fin.metrics && fin.metrics.length > 0;
    const hasBullets = fin.bulletActivities && fin.bulletActivities.length > 0;

    return (
      <div>
        {renderHeader('Financeiro', getSectorDescription('financeiro'))}
        {renderCoordinator(
          fin.coordinatorName,
          fin.coordinatorTitle,
          fin.coordinatorPhone,
          fin.coordinatorEmail,
          fin.coordinatorAvatar
        )}

        {/* Tópicos & Atividades Realizadas no Início */}
        {hasBullets && (
          <div className="mb-6">
            <h3 className="text-base sm:text-lg font-bold text-[#0B0F19] mb-3 flex items-center gap-2">
              <span>Atividades & Ações Realizadas</span>
              <span className="bg-blue-100 text-blue-900 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {fin.bulletActivities!.length}
              </span>
            </h3>
            <div className="space-y-2.5 pl-2">
              {fin.bulletActivities!.map((act, idx) => renderBulletActivity(act, idx))}
            </div>
          </div>
        )}

            {/* Aviso de Sigilo Financeiro se usuário não tiver permissão */}
            {!hasFinancialAccess && hasMetrics && (
              <div className="mb-5 bg-amber-50 border border-amber-300 rounded-xl p-4 flex items-start gap-3 shadow-xs">
                <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wide flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-600" /> Dados e Valores Financeiros Confidenciais
                  </h4>
                  <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                    Os demonstrativos de receitas, despesas, faturamento e inadimplência deste relatório são restritos à Diretoria Executiva e usuários expressamente autorizados pelo Administrador. Os valores numéricos foram ocultados para o seu perfil.
                  </p>
                </div>
              </div>
            )}

            {hasMetrics && (
              <div className="border border-gray-300 rounded-lg overflow-x-auto mb-6">
                <div className="bg-[#0B0F19] text-white px-3 py-1.5 flex items-center justify-between text-xs font-semibold min-w-[320px]">
                  <span className="flex items-center gap-1.5">
                    Registros Financeiros Oficiais
                    {!hasFinancialAccess && (
                      <span className="bg-amber-500/30 text-amber-200 text-[10px] px-2 py-0.2 rounded font-normal">
                        Acesso Restrito
                      </span>
                    )}
                  </span>
                  <span className="bg-emerald-600/40 text-emerald-200 text-[10px] px-2 py-0.5 rounded flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Criptografia AES-256-GCM
                  </span>
                </div>
                <table className="w-full text-xs md:text-sm">
                  <thead>
                    <tr className="bg-gray-100 text-gray-800 border-b border-gray-300">
                      <th className="p-3 text-left font-bold">Categoria</th>
                      <th className="p-3 text-right font-bold w-52">Valor R$</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {fin.metrics.map((m) => (
                      <tr key={m.id} className="hover:bg-gray-50">
                        <td className="p-3 font-medium text-gray-900">{m.label}</td>
                        <td className="p-3 text-right font-mono font-bold text-gray-900">
                          {hasFinancialAccess ? (
                            m.value
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs text-gray-500 font-sans bg-gray-100 px-2.5 py-1 rounded-md">
                              <Lock className="w-3.5 h-3.5 text-amber-600" />
                              <span>•••••••• (Confidencial)</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {fin.customNotes && (
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                <p className="font-bold text-gray-900">
                  {hasFinancialAccess
                    ? fin.customNotes
                    : 'Inadimplência e notas financeiras: Dados confidenciais reservados.'}
                </p>
              </div>
            )}

            {!hasBullets && !hasMetrics && !fin.customNotes && (
              <div className="p-6 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-center text-gray-500 text-xs">
                Nenhum lançamento registrado para este departamento neste mês.
              </div>
            )}
          </div>
        );
  };

  // PAGE: GERÊNCIA DE PROJETOS
  const renderProjetos = () => {
    const proj = report.departments.projetos;
    if (!proj) return renderDepartmentPage('projetos', 'Gerência de Projetos');
    const hasBullets = proj.bulletActivities && proj.bulletActivities.length > 0;
    const sec0 = proj.subBulletSections?.[0]?.items || [];
    const sec1 = proj.subBulletSections?.[1]?.items || [];

    return (
      <div>
        {renderHeader('Gerência de Projetos', getSectorDescription('projetos'))}
        {renderCoordinator(
          proj.coordinatorName,
          proj.coordinatorTitle,
          proj.coordinatorPhone,
          proj.coordinatorEmail,
          proj.coordinatorAvatar
        )}

        {/* Tópicos & Atividades Realizadas no Início */}
        {hasBullets && (
          <div className="mb-6">
            <h3 className="text-base sm:text-lg font-bold text-[#0B0F19] mb-3 flex items-center gap-2">
              <span>Atividades & Ações Realizadas</span>
              <span className="bg-blue-100 text-blue-900 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {proj.bulletActivities!.length}
              </span>
            </h3>
            <div className="space-y-2.5 pl-2">
              {proj.bulletActivities!.map((act, idx) => renderBulletActivity(act, idx))}
            </div>
          </div>
        )}

        {(sec0.length > 0 || sec1.length > 0) && (
          <div className="mt-6 space-y-6">
            {sec0.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-[#0B0F19] mb-3">
                  {proj.subBulletSections?.[0]?.title || 'Legislação / Certificações'}
                </h3>
                <div className="space-y-2 pl-2">
                  {sec0.map((item, idx) => renderBulletActivity(item, idx))}
                </div>
              </div>
            )}

            {sec1.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-[#0B0F19] mb-3">
                  {proj.subBulletSections?.[1]?.title || 'Estágio'}
                </h3>
                <div className="space-y-2 pl-2">
                  {sec1.map((item, idx) => renderBulletActivity(item, idx))}
                </div>
              </div>
            )}
          </div>
        )}

        {!hasBullets && sec0.length === 0 && sec1.length === 0 && (!proj.metrics || proj.metrics.length === 0) && (
          <div className="p-6 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-center text-gray-500 text-xs mt-4">
            Nenhum lançamento registrado para este departamento neste mês.
          </div>
        )}
      </div>
    );
  };

  // PAGE: PRESIDENTE
  const renderPresidencia = () => {
    const pres = report.departments.presidencia;
    if (!pres) return renderDepartmentPage('presidencia', 'Presidente');
    const hasBullets = pres.bulletActivities && pres.bulletActivities.length > 0;
    const sec0 = pres.subBulletSections?.[0]?.items || [];
    const sec1 = pres.subBulletSections?.[1]?.items || [];

    return (
      <div>
        {renderHeader('Presidente', getSectorDescription('presidencia'))}
        {renderCoordinator(
          pres.coordinatorName,
          pres.coordinatorTitle,
          pres.coordinatorPhone,
          pres.coordinatorEmail,
          pres.coordinatorAvatar
        )}

        {/* Tópicos & Atividades Realizadas no Início */}
        {hasBullets && (
          <div className="mb-6">
            <h3 className="text-base sm:text-lg font-bold text-[#0B0F19] mb-3 flex items-center gap-2">
              <span>Atividades & Ações Realizadas</span>
              <span className="bg-blue-100 text-blue-900 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {pres.bulletActivities!.length}
              </span>
            </h3>
            <div className="space-y-2.5 pl-2">
              {pres.bulletActivities!.map((act, idx) => renderBulletActivity(act, idx))}
            </div>
          </div>
        )}

        {(sec0.length > 0 || sec1.length > 0 || pres.customNotes) && (
          <div className="mt-6 space-y-6">
            {sec0.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-[#0B0F19] mb-3">
                  {pres.subBulletSections?.[0]?.title || 'Implantações realizadas'}
                </h3>
                <div className="space-y-2.5 pl-2">
                  {sec0.map((item, idx) => renderBulletActivity(item, idx))}
                </div>
              </div>
            )}

            {sec1.length > 0 && (
              <div>
                <h3 className="text-lg font-bold text-[#0B0F19] mb-3">
                  {pres.subBulletSections?.[1]?.title || 'Próximas implantações'}
                </h3>
                <div className="space-y-2.5 pl-2">
                  {sec1.map((item, idx) => renderBulletActivity(item, idx))}
                </div>
              </div>
            )}

            {pres.customNotes && (
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg text-center mt-6">
                <p className="font-bold text-sm text-gray-900">
                  {pres.customNotes}
                </p>
              </div>
            )}
          </div>
        )}

        {!hasBullets && sec0.length === 0 && sec1.length === 0 && !pres.customNotes && (!pres.metrics || pres.metrics.length === 0) && (
          <div className="p-6 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-center text-gray-500 text-xs mt-4">
            Nenhum lançamento registrado para este departamento neste mês.
          </div>
        )}
      </div>
    );
  };

  // Renderizador dinâmico de departamentos para todos os setores cadastrados no sistema
  const renderDepartmentPage = (deptId: DepartmentId, pageTitle?: string) => {
    let dept = report.departments[deptId];
    if (!dept) {
      if (deptId === 'pedagogico') dept = (report.departments as any).ensino;
      else if (deptId === 'psicologia' || deptId === 'social') dept = (report.departments as any).psicologia_social;
    }

    const safeDept: DepartmentReportData = dept || {
      departmentId: deptId,
      coordinatorName: 'Coordenação Setorial',
      coordinatorTitle: getSectorName(deptId),
      coordinatorPhone: '(11) 2842-2470',
      coordinatorEmail: `${deptId}@campsantoandre.org.br`,
      coordinatorAvatar: '',
      lastModified: '',
      modifiedBy: '',
      status: 'rascunho',
      metrics: [],
      bulletActivities: [],
    };

    const sectorDesc = getSectorDescription(deptId);
    const title = pageTitle || getSectorName(deptId);

    return (
      <div>
        {renderHeader(title, sectorDesc)}
        {renderCoordinator(
          safeDept.coordinatorName,
          safeDept.coordinatorTitle,
          safeDept.coordinatorPhone,
          safeDept.coordinatorEmail,
          safeDept.coordinatorAvatar
        )}

        <div className="mt-6 space-y-6">
          {/* 1. TÓPICOS & ATIVIDADES REALIZADAS NO INÍCIO */}
          {safeDept.bulletActivities && safeDept.bulletActivities.length > 0 && (
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#0B0F19] mb-3 flex items-center gap-2">
                <span>Atividades & Ações Realizadas</span>
                <span className="bg-blue-100 text-blue-900 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {safeDept.bulletActivities.length}
                </span>
              </h3>
              <div className="space-y-2.5 pl-2">
                {safeDept.bulletActivities.map((act, idx) => renderBulletActivity(act, idx))}
              </div>
            </div>
          )}

          {/* Sub-Bullet Sections se houver */}
          {safeDept.subBulletSections && safeDept.subBulletSections.length > 0 && (
            <div className="space-y-5">
              {safeDept.subBulletSections.map((sec, sIdx) => (
                <div key={sIdx}>
                  <h3 className="text-base sm:text-lg font-bold text-[#0B0F19] mb-3">{sec.title}</h3>
                  <div className="space-y-2 pl-2">
                    {(sec.items || []).map((item, idx) => renderBulletActivity(item, idx))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 2. INDICADORES & QUANTITATIVOS (TABELA) */}
          {safeDept.metrics && safeDept.metrics.length > 0 && (
            <div className="border border-gray-300 rounded-lg overflow-x-auto">
              <table className="w-full text-xs md:text-sm min-w-[280px]">
                <thead>
                  <tr className="bg-[#0B0F19] text-white">
                    <th className="p-2.5 text-left font-bold">Indicador / Descrição</th>
                    <th className="p-2.5 text-center font-bold w-36">Quantidade / Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {safeDept.metrics.map((m) => (
                    <tr key={m.id} className="hover:bg-gray-50">
                      <td className="p-2 px-3 font-medium text-gray-900">
                        {m.label}
                        {m.date && (
                          <span className="text-[10px] text-gray-500 font-mono ml-2 font-normal">
                            ({m.date.split('-').reverse().slice(0, 2).join('/')})
                          </span>
                        )}
                      </td>
                      <td className="p-2 text-center font-bold text-gray-900 w-36">
                        {m.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Sub-métricas se houver */}
          {safeDept.subMetrics && safeDept.subMetrics.length > 0 && (
            <div className="space-y-4">
              {safeDept.subMetrics.map((sm, smIdx) => (
                <div key={smIdx} className="border border-gray-300 rounded-lg overflow-x-auto">
                  <div className="bg-[#0B0F19] text-white px-3 py-1.5 font-bold text-xs">
                    {sm.title}
                  </div>
                  <table className="w-full text-xs md:text-sm">
                    <tbody className="divide-y divide-gray-200">
                      {(sm.items || []).map((m) => (
                        <tr key={m.id} className="hover:bg-gray-50">
                          <td className="p-2 px-3 font-medium text-gray-900">{m.label}</td>
                          <td className="p-2 text-center font-bold text-gray-900 w-36">{m.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}

          {/* Slogan / Custom Notes */}
          {safeDept.customNotes && (
            <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg text-center mt-4">
              <p className="font-bold text-sm text-gray-800">{safeDept.customNotes}</p>
            </div>
          )}

          {/* Estado sem dados cadastrados */}
          {(!safeDept.bulletActivities || safeDept.bulletActivities.length === 0) &&
            (!safeDept.metrics || safeDept.metrics.length === 0) &&
            (!safeDept.subBulletSections || safeDept.subBulletSections.length === 0) && (
              <div className="p-6 bg-gray-50 border border-dashed border-gray-300 rounded-xl text-center text-gray-500 text-xs">
                Nenhum lançamento adicional registrado para este departamento neste mês.
              </div>
            )}
        </div>
      </div>
    );
  };

  const renderContent = () => {
    const reportPages = getReportPages(report);
    const pageConfig = reportPages.find((p) => p.pageNumber === pageNumber) || reportPages[pageNumber - 1];

    if (!pageConfig) {
      return (
        <div className="text-center py-12 text-gray-500">
          <p className="font-bold text-base">Página {pageNumber} não encontrada</p>
          <p className="text-xs mt-1">Este relatório possui {reportPages.length} páginas configuradas.</p>
        </div>
      );
    }

    if (pageConfig.id === 'capa' || pageNumber === 1) {
      return renderCapa();
    }

    if (pageConfig.id === 'contratados' || pageNumber === 2) {
      return renderContratados();
    }

    const deptId = pageConfig.departmentId;
    if (!deptId) {
      return <div>Página {pageNumber}</div>;
    }

    if (deptId === 'rh') {
      return renderRh();
    }
    if (deptId === 'financeiro') {
      return renderFinanceiro();
    }
    if (deptId === 'projetos') {
      return renderProjetos();
    }
    if (deptId === 'presidencia') {
      return renderPresidencia();
    }

    return renderDepartmentPage(deptId, pageConfig.title);
  };

  const totalPages = getReportPageCount(report);

  return (
    <div
      id={`report-page-${pageNumber}`}
      className="bg-white rounded-xl shadow-md border border-gray-200 p-4 sm:p-6 md:p-10 max-w-4xl w-full mx-auto min-h-[700px] sm:min-h-[820px] flex flex-col justify-between select-text"
      style={{ backgroundColor: '#ffffff', isolation: 'isolate' }}
    >
      <div style={{ backgroundColor: '#ffffff' }}>{renderContent()}</div>

      {/* Page Footer Navigation / Counter */}
      <div className="mt-6 sm:mt-8 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
        <span className="font-semibold text-gray-700 truncate mr-2">CAMP Piero Pollone - Santo André</span>
        <span className="font-mono bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-bold shrink-0">
          Pág. {pageNumber} de {totalPages}
        </span>
      </div>
    </div>
  );
};

