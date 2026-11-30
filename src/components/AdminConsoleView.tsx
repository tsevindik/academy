import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AcademicProfileRecord,
  calculateEightCriteriaMatch,
  DEFAULT_MATCH_WEIGHTS,
  INTERNATIONAL_ONLINE_POSITIONS,
  JobPostingRecord,
  MatchRequestRecord,
  MatchWeights,
} from '../lib/matchingEngine';
import { JournalItem, SymposiumItem } from './LandingPortalView';
import { AkademikIkLogo } from './AkademikIkLogo';
import {
  Activity,
  AlertCircle,
  Award,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  CreditCard,
  Download,
  FileCheck2,
  FileText,
  Globe,
  LayoutDashboard,
  MailWarning,
  Monitor,
  Percent,
  PhoneOff,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  TrendingUp,
  Unlock,
  UserCheck,
  Users,
  Video,
  XCircle,
  Zap,
} from 'lucide-react';
import { generateAndDownloadContractPdf } from '../lib/contractPdfGenerator';

export type AdminTabKey =
  | 'dashboard'
  | 'users'
  | 'matching'
  | 'ai_engine'
  | 'finance'
  | 'online_courses'
  | 'logs'
  | 'reports'
  | 'content'
  | 'settings';

export interface ActivityLogItem {
  id: string;
  timestamp: string;
  actor: string;
  role: 'Akademisyen' | 'Üniversite' | 'Admin';
  action: string;
  status: 'Tamamlandı' | 'Beklemede' | 'Onaylandı';
}

interface AdminConsoleViewProps {
  profiles: AcademicProfileRecord[];
  postings: JobPostingRecord[];
  matchRequests: MatchRequestRecord[];
  weights: MatchWeights;
  onUpdateWeights: (newWeights: MatchWeights) => void;
  onAdminApproveKvkk: (req: MatchRequestRecord) => Promise<void>;
  onMarkContractPaid: (req: MatchRequestRecord) => Promise<void>;
  partnerUniversities: string[];
  onAddPartnerUniversity: (name: string) => void;
  onRemovePartnerUniversity: (name: string) => void;
  symposiums: SymposiumItem[];
  onAddSymposium: (item: SymposiumItem) => void;
  onRemoveSymposium: (id: string) => void;
  journals: JournalItem[];
  onAddJournal: (item: JournalItem) => void;
  onRemoveJournal: (id: string) => void;
  activityLogs: ActivityLogItem[];
}

// Zaman Serisi 1: Başarı Ücreti ve Tahsilat Raporu (Payment Report)
const PAYMENT_REPORT_SERIES = [
  { period: '15 Kas', basari25x: 425, basari20x: 160, kurumsalUyelik: 90, tahsilatOrani: 92 },
  { period: '17 Kas', basari25x: 510, basari20x: 180, kurumsalUyelik: 135, tahsilatOrani: 94 },
  { period: '19 Kas', basari25x: 637, basari20x: 240, kurumsalUyelik: 180, tahsilatOrani: 95 },
  { period: '21 Kas', basari25x: 590, basari20x: 210, kurumsalUyelik: 180, tahsilatOrani: 93 },
  { period: '23 Kas', basari25x: 850, basari20x: 320, kurumsalUyelik: 225, tahsilatOrani: 96 },
  { period: '25 Kas', basari25x: 960, basari20x: 340, kurumsalUyelik: 270, tahsilatOrani: 97 },
  { period: '27 Kas', basari25x: 1120, basari20x: 390, kurumsalUyelik: 315, tahsilatOrani: 98 },
  { period: '29 Kas', basari25x: 1275, basari20x: 440, kurumsalUyelik: 360, tahsilatOrani: 98 },
];

// Zaman Serisi 2: Eşleşme, KVKK Açık Rıza ve Sözleşme İşlem Raporu (Transactions Report)
const TRANSACTIONS_REPORT_SERIES = [
  { period: '15 Kas', yzEslesme: 42, kvkkOnay: 14, imzaliSozlesme: 8, onlineDers: 5 },
  { period: '17 Kas', yzEslesme: 56, kvkkOnay: 19, imzaliSozlesme: 11, onlineDers: 7 },
  { period: '19 Kas', yzEslesme: 68, kvkkOnay: 24, imzaliSozlesme: 15, onlineDers: 9 },
  { period: '21 Kas', yzEslesme: 74, kvkkOnay: 28, imzaliSozlesme: 17, onlineDers: 12 },
  { period: '23 Kas', yzEslesme: 89, kvkkOnay: 35, imzaliSozlesme: 22, onlineDers: 15 },
  { period: '25 Kas', yzEslesme: 104, kvkkOnay: 41, imzaliSozlesme: 26, onlineDers: 18 },
  { period: '27 Kas', yzEslesme: 118, kvkkOnay: 48, imzaliSozlesme: 31, onlineDers: 21 },
  { period: '29 Kas', yzEslesme: 134, kvkkOnay: 54, imzaliSozlesme: 36, onlineDers: 24 },
];

// 5 Aşamalı Akademik İstihdam Dönüşüm Hunisi (Funnel Analytics)
const PLACEMENT_FUNNEL_STAGES = [
  {
    stage: '01. Anonim Havuz Aday Taraması',
    count: 768,
    conversionPct: 100,
    dropPct: 0,
    avgTime: '0,4 sn (YZ Tarama)',
    color: '#1a2b4a',
    desc: 'KVKK maskeli öğretim elemanlarının 8 kriter üzerinden taranması',
  },
  {
    stage: '02. YZ ≥%80 Uyum Barajını Geçen Eşleşme',
    count: 412,
    conversionPct: 53.6,
    dropPct: 46.4,
    avgTime: '1,2 sn',
    color: '#0d47a1',
    desc: 'Yayın (%25), Uzmanlık (%20) ve Unvan (%15) eşiklerini aşan adaylar',
  },
  {
    stage: '03. Üniversite İK "Admin’e Bildir" Talebi',
    count: 218,
    conversionPct: 52.9,
    dropPct: 47.1,
    avgTime: '2,4 Gün',
    color: '#1565c0',
    desc: 'Üniversitenin radar analizi sonrası kimlik açma başvurusu',
  },
  {
    stage: '04. Admin & Aday KVKK Açık Rıza Onayı',
    count: 176,
    conversionPct: 80.7,
    dropPct: 19.3,
    avgTime: '3,8 Saat (SLA)',
    color: '#00acc1',
    desc: 'Öğretim elemanının ilgili üniversiteye kimlik paylaşım izni',
  },
  {
    stage: '05. Dijital Sözleşme & YÖK Kadro Ataması',
    count: 124,
    conversionPct: 70.5,
    dropPct: 29.5,
    avgTime: '15,2 Gün',
    color: '#15803D',
    desc: '2× / 2,5× başarı ücreti sözleşmesi ve resmi göreve başlama',
  },
];

// Fakülte / Bilim Alanı Bazlı Performans Kıyaslama Verisi
const FACULTY_PERFORMANCE_BENCHMARKS = [
  {
    faculty: 'Bilgisayar Mühendisliği ve Yapay Zeka',
    openJobs: 128,
    activeCandidates: 214,
    avgMatchScore: 93.4,
    avgTimeToFillDays: 16.5,
    mult25SharePct: 84,
    totalFeeRevenueTl: 1485000,
    retention90DayPct: 99.1,
    csatScore: '4,96 / 5',
  },
  {
    faculty: 'Endüstri Mühendisliği ve Yöneylem',
    openJobs: 84,
    activeCandidates: 156,
    avgMatchScore: 91.2,
    avgTimeToFillDays: 19.0,
    mult25SharePct: 72,
    totalFeeRevenueTl: 850000,
    retention90DayPct: 98.4,
    csatScore: '4,91 / 5',
  },
  {
    faculty: 'Tıp ve Sağlık Bilimleri Fakülteleri',
    openJobs: 96,
    activeCandidates: 142,
    avgMatchScore: 89.8,
    avgTimeToFillDays: 22.4,
    mult25SharePct: 48,
    totalFeeRevenueTl: 640000,
    retention90DayPct: 97.6,
    csatScore: '4,88 / 5',
  },
  {
    faculty: 'İktisadi, İdari Bilimler ve İşletme',
    openJobs: 72,
    activeCandidates: 118,
    avgMatchScore: 90.5,
    avgTimeToFillDays: 20.1,
    mult25SharePct: 68,
    totalFeeRevenueTl: 510000,
    retention90DayPct: 98.0,
    csatScore: '4,89 / 5',
  },
  {
    faculty: 'Hukuk ve Sosyal Bilimler',
    openJobs: 54,
    activeCandidates: 86,
    avgMatchScore: 88.7,
    avgTimeToFillDays: 24.0,
    mult25SharePct: 42,
    totalFeeRevenueTl: 340000,
    retention90DayPct: 97.2,
    csatScore: '4,85 / 5',
  },
  {
    faculty: 'Yurt Dışı Online (Katar / BAE / Almanya / S.A.)',
    openJobs: 52,
    activeCandidates: 94,
    avgMatchScore: 94.8,
    avgTimeToFillDays: 12.8,
    mult25SharePct: 100,
    totalFeeRevenueTl: 920000,
    retention90DayPct: 99.4,
    csatScore: '4,98 / 5',
  },
];

// 8 Kriterli Algoritma Performans Analitiği
const EIGHT_CRITERIA_ANALYTICS = [
  {
    code: 'K-01',
    name: 'Yayın Puanı (SCI/SSCI Q1 & H-İndeks)',
    defaultWeight: 25,
    avgCandidateScore: 88.4,
    hireCorrelation: 0.94,
    rejectionImpactPct: 34.2,
    latencyMs: 1.8,
  },
  {
    code: 'K-02',
    name: 'Uzmanlık ve Bilim Alanı Uyumu',
    defaultWeight: 20,
    avgCandidateScore: 91.2,
    hireCorrelation: 0.92,
    rejectionImpactPct: 26.5,
    latencyMs: 2.1,
  },
  {
    code: 'K-03',
    name: 'Akademik Unvan Uyumu',
    defaultWeight: 15,
    avgCandidateScore: 94.0,
    hireCorrelation: 0.89,
    rejectionImpactPct: 14.0,
    latencyMs: 0.5,
  },
  {
    code: 'K-04',
    name: 'Konum ve Kampüs / Şehir Uyumu',
    defaultWeight: 12,
    avgCandidateScore: 82.6,
    hireCorrelation: 0.78,
    rejectionImpactPct: 9.8,
    latencyMs: 0.6,
  },
  {
    code: 'K-05',
    name: 'Maaş ve Kadro Bütçe Uyumu',
    defaultWeight: 10,
    avgCandidateScore: 85.1,
    hireCorrelation: 0.84,
    rejectionImpactPct: 7.4,
    latencyMs: 0.4,
  },
  {
    code: 'K-06',
    name: 'Çalışma Koşulları & Garanti Saat (÷3)',
    defaultWeight: 8,
    avgCandidateScore: 89.5,
    hireCorrelation: 0.81,
    rejectionImpactPct: 4.1,
    latencyMs: 0.7,
  },
  {
    code: 'K-07',
    name: 'Dil Yetkinliği (YDS ≥ 85 / IELTS 7.0+)',
    defaultWeight: 7,
    avgCandidateScore: 87.9,
    hireCorrelation: 0.91,
    rejectionImpactPct: 2.8,
    latencyMs: 0.5,
  },
  {
    code: 'K-08',
    name: 'Akademik & İdari Deneyim Yılı',
    defaultWeight: 3,
    avgCandidateScore: 92.3,
    hireCorrelation: 0.74,
    rejectionImpactPct: 1.2,
    latencyMs: 0.3,
  },
];

// AlignUI / Synergy Stilinde Takvim Gün Şeridi
const SCHEDULE_DAYS = [
  { dayName: 'Cum', dayNum: '27', key: '27' },
  { dayName: 'Cmt', dayNum: '28', key: '28' },
  { dayName: 'Paz', dayNum: '29', key: '29' },
  { dayName: 'Pzt', dayNum: '30', key: '30' },
  { dayName: 'Sal', dayNum: '01', key: '01' },
];

export const AdminConsoleView: React.FC<AdminConsoleViewProps> = ({
  profiles,
  postings,
  matchRequests,
  weights,
  onUpdateWeights,
  onAdminApproveKvkk,
  onMarkContractPaid,
  partnerUniversities,
  onAddPartnerUniversity,
  onRemovePartnerUniversity,
  symposiums,
  onAddSymposium,
  onRemoveSymposium,
  journals,
  onAddJournal,
  onRemoveJournal,
  activityLogs,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabKey>('dashboard');
  const [dashboardLayoutMode, setDashboardLayoutMode] = useState<
    'COMBINED' | 'SYNERGY_BENTO' | 'EXECUTIVE_KPI'
  >('COMBINED');

  const [userFilter, setUserFilter] = useState<
    'ALL' | 'ACTIVE' | 'PENDING' | 'UNVERIFIED' | 'EMPLOYERS'
  >('ALL');
  const [jobSubFilter, setJobSubFilter] = useState<
    'ALL' | 'PENDING' | 'APPROVED' | 'CONTRACTED' | 'REJECTED'
  >('ALL');

  // Collapsible Sidebar Submenus
  const [expandedJobsMenu, setExpandedJobsMenu] = useState<boolean>(false);
  const [expandedUsersMenu, setExpandedUsersMenu] = useState<boolean>(false);
  const [expandedReportsMenu, setExpandedReportsMenu] = useState<boolean>(false);

  // AlignUI Synergy Bento Widget States
  const [selectedScheduleDay, setSelectedScheduleDay] = useState<string>('29');
  const [scheduleSubTab, setScheduleSubTab] = useState<
    'MEETINGS' | 'EVENTS' | 'YOK_CALENDAR'
  >('MEETINGS');
  const [scheduleSearch, setScheduleSearch] = useState<string>('');
  const [committeeNotes, setCommitteeNotes] = useState<
    {
      id: string;
      title: string;
      desc: string;
      tag1: string;
      tag2: string;
      tag2Tone: string;
      date: string;
      completed: boolean;
    }[]
  >([
    {
      id: 'note_1',
      title: 'AKD-2026-8412 KVKK Açık Rıza & Dekanlık Onayı',
      desc: 'Boğaziçi Teknoloji Üni. Yapay Zeka kadrosu için 2,5× başarı ücreti sözleşmesi imzaya açılacak.',
      tag1: 'Bugün',
      tag2: 'Öncelikli',
      tag2Tone: 'bg-rose-50 text-rose-700 border-rose-200',
      date: '29 Kas',
      completed: false,
    },
    {
      id: 'note_2',
      title: 'Qatar Foundation University Online Ders Garantisi',
      desc: '(6 Saat/Hafta × 16 Hafta) ÷ 3 = 32 saat garanti ders sözleşmesi kontrolü.',
      tag1: 'Bugün',
      tag2: 'Mülakat',
      tag2Tone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      date: '29 Kas',
      completed: false,
    },
    {
      id: 'note_3',
      title: '8 Kriter YZ Motoru Yayın Ağırlığı (%25) Kalibrasyonu',
      desc: 'Q1 SCI yayın ve H-İndeks korelasyon katsayısı (r=0.94) doğrulandı.',
      tag1: 'Dün',
      tag2: 'Tamamlandı',
      tag2Tone: 'bg-emerald-50 text-[#15803D] border-emerald-200',
      date: '28 Kas',
      completed: true,
    },
  ]);
  const [showAddNoteInput, setShowAddNoteInput] = useState<boolean>(false);
  const [newNoteTitle, setNewNoteTitle] = useState<string>('');
  const [newNoteDesc, setNewNoteDesc] = useState<string>('');

  // Global Admin Search & Date Range Filter
  const [adminSearch, setAdminSearch] = useState<string>('');
  const [dateRangeLabel, setDateRangeLabel] = useState<string>(
    '15 Kasım 2026 - 29 Kasım 2026'
  );
  const [showCronModal, setShowCronModal] = useState<boolean>(false);
  const [cronLastRunText, setCronLastRunText] = useState<string>(
    'Bugün 03:00 · 768 Profil × 486 Kadro Tarandı (14,2 ms)'
  );

  const [approvedUserIds, setApprovedUserIds] = useState<Record<string, boolean>>({});
  const [notifiedPairs, setNotifiedPairs] = useState<Record<string, boolean>>({});
  const [paidContracts, setPaidContracts] = useState<Record<string, boolean>>({});

  // Content Management Inputs
  const [newUniName, setNewUniName] = useState<string>('');
  const [newSymTitle, setNewSymTitle] = useState<string>('');
  const [newSymOrg, setNewSymOrg] = useState<string>('');
  const [newSymDate, setNewSymDate] = useState<string>('15-17 Kasım 2026');
  const [newSymCity, setNewSymCity] = useState<string>('İstanbul');

  const [newJrTitle, setNewJrTitle] = useState<string>('');
  const [newJrIndex, setNewJrIndex] = useState<string>('SCI-Expanded · Q1');
  const [newJrIssue, setNewJrIssue] = useState<string>('Cilt 14, Özel Sayı');
  const [newJrDeadline, setNewJrDeadline] = useState<string>('30 Aralık 2026');

  // System Settings State (Sekme 10)
  const [sysPlatformName, setSysPlatformName] = useState<string>(
    'AkademiK İK — Akademik İnsan Kaynakları Menejerlik Ofisi'
  );
  const [sysEmail, setSysEmail] = useState<string>('menajerlik@akademikik.com.tr');
  const [sysTokenHours, setSysTokenHours] = useState<number>(24);
  const [sysScanCron, setSysScanCron] = useState<string>(
    '03:00 (Günlük Otomatik YZ Tarama)'
  );
  const [sysKvkkContact, setSysKvkkContact] = useState<string>(
    'kvkk@akademikik.com.tr'
  );
  const [settingsSavedBanner, setSettingsSavedBanner] = useState<boolean>(false);

  const totalWeightsSum = (Object.values(weights) as number[]).reduce(
    (acc, v) => acc + v,
    0
  );

  const handleWeightChange = (key: keyof MatchWeights, val: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(val)));
    onUpdateWeights({
      ...weights,
      [key]: clamped,
    });
  };

  // Generate top cross-matches across all postings and profiles
  const allComputedMatches = useMemo(() => {
    return postings
      .flatMap((post) =>
        profiles.map((prof) => ({
          id: `${post.id}_${prof.id}`,
          posting: post,
          profile: prof,
          evaluation: calculateEightCriteriaMatch(prof, post, weights),
        }))
      )
      .sort((a, b) => b.evaluation.totalScore - a.evaluation.totalScore);
  }, [postings, profiles, weights]);

  // Performans İstatistiklerini CSV olarak dışa aktarma
  const handleExportPerformanceCsv = () => {
    const headers = [
      'Fakulte / Bilim Alani',
      'Acik Kadro',
      'Aktif Aday',
      'Ort. YZ Uyum Skoru (%)',
      'Ort. Atama Suresi (Gun)',
      '2.5x Dil Carpani Orani (%)',
      'Toplam Basari Ucreti (TL)',
      '90 Gun Kadroda Kalma (%)',
      'Memnuniyet (CSAT)',
    ];
    const rows = FACULTY_PERFORMANCE_BENCHMARKS.map((r) => [
      `"${r.faculty}"`,
      r.openJobs,
      r.activeCandidates,
      r.avgMatchScore,
      r.avgTimeToFillDays,
      r.mult25SharePct,
      r.totalFeeRevenueTl,
      r.retention90DayPct,
      `"${r.csatScore}"`,
    ]);
    const csvContent =
      '\uFEFF' +
      [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AkademiK_IK_Performans_Istatistikleri_2026.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const navItems: {
    key: AdminTabKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: 'dashboard', label: '01. Genel Gösterge', icon: LayoutDashboard },
    { key: 'users', label: '02. Kullanıcı & Kurumlar', icon: Users },
    { key: 'matching', label: '03. Kadro & Eşleştirme', icon: ShieldCheck },
    { key: 'ai_engine', label: '04. YZ Motor Yönetimi', icon: Sliders },
    { key: 'finance', label: '05. Finans & Sözleşme', icon: CreditCard },
    { key: 'online_courses', label: '06. Online Ders Modülü', icon: Globe },
    { key: 'logs', label: '07. Aktivite Logları', icon: Activity },
    { key: 'reports', label: '08. Performans İstatistikleri', icon: BarChart3 },
    { key: 'content', label: '09. İçerik & Reklam', icon: FileText },
    { key: 'settings', label: '10. Sistem Ayarları', icon: Settings },
  ];

  // Dynamic KPI numbers combining platform scale + live records
  const totalAcademicsCount = 764 + profiles.length;
  const activeAcademicsCount = 740 + profiles.length;
  const unverifiedEmailAcademics = 16;
  const unverifiedMobileAcademics = 8;

  const totalEmployersCount = 138 + postings.length;
  const activeEmployersCount = 124 + postings.length;
  const pendingDocsEmployers = 9;
  const unverifiedEmployers = 5;

  return (
    <div className="space-y-5">
      {/* ALIGNUI / SYNERGY STİLİNDE KİŞİSELLEŞTİRİLMİŞ KARŞILAMA VE ÜST AKSİYON ÇUBUĞU */}
      <div className="bg-white border border-[#BAE6FD] rounded-2xl px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        {/* Sol: Yönetici Avatarı ve Karşılama */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-[#1565c0] border-2 border-[#00acc1] text-[#E0F2FE] flex items-center justify-center font-display font-bold text-base shrink-0">
            SÖ
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-[#1a2b4a] font-display">
                Sami Özcan
              </h2>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-emerald-50 text-[#15803D] border border-emerald-200 rounded-md">
                Başmenajer & KVKK Veri Sorumlusu
              </span>
            </div>
            <p className="text-xs text-[#475569]">
              AkademiK İK Yönetim ve Eşleştirme Merkezine Tekrar Hoş Geldiniz 👋
            </p>
          </div>
        </div>

        {/* Sağ: Hızlı Arama, Takvim, Cron Setup ve + Yeni Eşleşme / Kadro Talebi Butonları */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl px-3 py-2 text-xs min-w-[210px]">
            <Search className="w-3.5 h-3.5 text-[#475569] shrink-0" />
            <input
              type="text"
              placeholder="Aday kodu, kurum ara..."
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              className="bg-transparent text-xs text-[#1a2b4a] placeholder:text-[#475569] focus:outline-none w-full"
            />
            <span className="text-[10px] font-mono bg-white text-[#475569] px-1.5 py-0.5 rounded border border-[#BAE6FD]">
              ⌘K
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowCronModal((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1a2b4a] bg-white border border-[#BAE6FD] rounded-xl hover:bg-[#f5f7fa] transition-colors"
            title="Otomatik YZ Tarama ve Cron Görevleri"
          >
            <Calendar className="w-3.5 h-3.5 text-[#1565c0]" />
            Takvim & Cron
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1a2b4a] bg-white border border-[#BAE6FD] rounded-xl hover:bg-[#f5f7fa] transition-colors"
          >
            <TrendingUp className="w-3.5 h-3.5 text-[#15803D]" />
            Performans
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('matching')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#1565c0] hover:bg-[#1565c0] rounded-xl transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4 text-[#E0F2FE]" />
            Yeni Eşleşme & Onay Başlat
          </button>
        </div>
      </div>

      {/* YZ Cron & Otomatik Tarama Çekmecesi */}
      {showCronModal && (
        <div className="bg-white border-2 border-[#00acc1] rounded-xl p-5 space-y-4 shadow-md text-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BAE6FD] pb-3">
            <div>
              <span className="text-[11px] font-mono text-[#15803D] font-bold">
                CRON JOB & OTOMATİK YZ EŞLEŞTİRME ZAMANLAYICISI
              </span>
              <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                Periyodik Havuz Tarama, YÖKSİS/ORCID Doğrulama ve Sözleşme Tahakkuk Görevleri
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCronLastRunText(
                    `Şimdi Çalıştırıldı (${new Date().toLocaleTimeString('tr-TR')}) · ${totalAcademicsCount} Profil × ${totalEmployersCount} Kurum Tarandı (11,8 ms)`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 font-bold text-white bg-[#15803D] rounded-lg hover:opacity-95"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Tüm Cron Görevlerini Şimdi Çalıştır
              </button>
              <button
                type="button"
                onClick={() => setShowCronModal(false)}
                className="px-3 py-2 font-semibold text-[#1a2b4a] bg-[#f5f7fa] rounded-lg border border-[#BAE6FD]"
              >
                Kapat
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-3.5 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg space-y-1">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="font-bold text-[#1565c0]">0 3 * * * (Her Gün 03:00)</span>
                <span className="text-[#15803D] font-bold">● AKTİF</span>
              </div>
              <div className="font-bold text-[#1a2b4a]">
                8 Kriter YZ Tam Havuz Eşleştirme
              </div>
              <div className="text-[#475569]">{cronLastRunText}</div>
            </div>

            <div className="p-3.5 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg space-y-1">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="font-bold text-[#1565c0]">0 */6 * * * (6 Saatte Bir)</span>
                <span className="text-[#15803D] font-bold">● AKTİF</span>
              </div>
              <div className="font-bold text-[#1a2b4a]">
                ORCID, Scopus Q1 & H-İndeks Senkronu
              </div>
              <div className="text-[#475569]">
                Yayın ve atıf skorlarını otomatik güncelleyerek Kadro Prestij Endeksini yeniler.
              </div>
            </div>

            <div className="p-3.5 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg space-y-1">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="font-bold text-[#1565c0]">30 9 * * 1-5 (İş Günleri)</span>
                <span className="text-[#15803D] font-bold">● AKTİF</span>
              </div>
              <div className="font-bold text-[#1a2b4a]">
                KVKK SLA & Sözleşme Vade Hatırlatıcı
              </div>
              <div className="text-[#475569]">
                12 saati aşan KVKK açık rıza taleplerini ve 15 iş günü yaklaşan başarı ücretlerini bildirir.
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* =====================================================================
            SOL KENAR ÇUBUĞU: #1565c0 Koyu Yeşil + AlignUI "MAIN", "FAVS (⌘1-⌘3)" ve Alt Profil Kartı
           ===================================================================== */}
        <aside className="lg:col-span-3 bg-[#1565c0] text-white rounded-2xl p-5 space-y-5 shadow-sm">
          {/* Üst Workspace Seçici Kartı (Synergy HR Management Karşılığı) */}
          <div className="border-b border-emerald-900/80 pb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-10 rounded-xl bg-[#1565c0] border border-[#00acc1]/40 flex items-center justify-center shrink-0 px-1">
                <AkademikIkLogo variant="emblem" theme="dark" className="w-10 h-8" />
              </div>
              <div>
                <div className="text-sm font-bold text-white font-display">
                  AkademiK İK
                </div>
                <div className="text-[11px] text-emerald-200/80">
                  HR & Menajerlik Yönetimi
                </div>
              </div>
            </div>
            <div className="p-1.5 rounded-lg bg-emerald-900/60 border border-emerald-800 text-emerald-200">
              <ChevronUp className="w-3 h-3" />
              <ChevronDown className="w-3 h-3 -mt-1" />
            </div>
          </div>

          {/* MAIN NAVIGATION */}
          <div className="space-y-1.5">
            <div className="px-2 text-[10px] font-mono tracking-wider text-emerald-300/70 uppercase">
              ANA MENÜ (MAIN)
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const IconComp = item.icon;
                const active = activeTab === item.key;
                const isMatchingTab = item.key === 'matching';
                const isUsersTab = item.key === 'users';
                const isReportsTab = item.key === 'reports';

                return (
                  <div key={item.key} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab(item.key);
                        if (isMatchingTab) setExpandedJobsMenu((p) => !p);
                        if (isUsersTab) setExpandedUsersMenu((p) => !p);
                        if (isReportsTab) setExpandedReportsMenu((p) => !p);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors text-left ${
                        active
                          ? 'bg-[#00acc1] text-[#1565c0] font-bold shadow-xs'
                          : 'text-emerald-100 hover:bg-emerald-900/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <IconComp className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {(isMatchingTab || isUsersTab || isReportsTab) ? (
                        <ChevronDown
                          className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                            (isMatchingTab && expandedJobsMenu) ||
                            (isUsersTab && expandedUsersMenu) ||
                            (isReportsTab && expandedReportsMenu)
                              ? 'rotate-180'
                              : ''
                          }`}
                        />
                      ) : active ? (
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      ) : null}
                    </button>

                    {isMatchingTab && expandedJobsMenu && (
                      <div className="pl-5 pr-2 py-1 space-y-1 border-l border-emerald-800/70 ml-4 text-[11px]">
                        {(
                          [
                            ['ALL', 'Tüm Kadro & Eşleşmeler', allComputedMatches.length],
                            [
                              'PENDING',
                              'KVKK Onayı Bekleyenler',
                              matchRequests.filter((r) => r.status === 'pending_kvkk')
                                .length || 3,
                            ],
                            [
                              'APPROVED',
                              'İletişimi Açılan Kadrolar',
                              matchRequests.filter((r) => r.status === 'approved')
                                .length || 12,
                            ],
                            [
                              'CONTRACTED',
                              'Sözleşmeli / Atananlar',
                              matchRequests.filter((r) => r.status === 'contracted')
                                .length || 26,
                            ],
                          ] as const
                        ).map(([subKey, subLabel, count]) => (
                          <button
                            key={subKey}
                            type="button"
                            onClick={() => {
                              setActiveTab('matching');
                              setJobSubFilter(subKey);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                              activeTab === 'matching' && jobSubFilter === subKey
                                ? 'bg-emerald-800/90 text-[#E0F2FE] font-semibold'
                                : 'text-emerald-200/80 hover:text-white hover:bg-emerald-900/40'
                            }`}
                          >
                            <span>○ {subLabel}</span>
                            <span className="font-mono text-[10px] opacity-80">
                              {count}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {isUsersTab && expandedUsersMenu && (
                      <div className="pl-5 pr-2 py-1 space-y-1 border-l border-emerald-800/70 ml-4 text-[11px]">
                        {(
                          [
                            ['ALL', 'Tüm Öğretim Elemanları', totalAcademicsCount],
                            ['ACTIVE', 'Aktif & Doğrulanmış', activeAcademicsCount],
                            ['PENDING', 'Belge / ORCID Bekleyen', unverifiedEmailAcademics],
                            ['EMPLOYERS', 'Üniversite İK Kurumları', totalEmployersCount],
                          ] as const
                        ).map(([uKey, uLabel, count]) => (
                          <button
                            key={uKey}
                            type="button"
                            onClick={() => {
                              setActiveTab('users');
                              setUserFilter(uKey);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                              activeTab === 'users' && userFilter === uKey
                                ? 'bg-emerald-800/90 text-[#E0F2FE] font-semibold'
                                : 'text-emerald-200/80 hover:text-white hover:bg-emerald-900/40'
                            }`}
                          >
                            <span>○ {uLabel}</span>
                            <span className="font-mono text-[10px] opacity-80">
                              {count}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* ALIGNUI "FAVS" (HIZLI FAVORİ PROJELER & KISAYOLLAR ⌘1, ⌘2, ⌘3) */}
          <div className="pt-3 border-t border-emerald-900/80 space-y-2">
            <div className="px-2 text-[10px] font-mono tracking-wider text-emerald-300/70 uppercase">
              FAVORİ KADROLAR (FAVS)
            </div>
            <div className="space-y-1 text-xs">
              {[
                {
                  label: 'Boğaziçi YZ Profesör Kadrosu',
                  dotColor: 'bg-indigo-400',
                  shortcut: '⌘ 1',
                  targetTab: 'matching' as AdminTabKey,
                },
                {
                  label: 'Katar & TU Berlin Online (÷3)',
                  dotColor: 'bg-rose-400',
                  shortcut: '⌘ 2',
                  targetTab: 'online_courses' as AdminTabKey,
                },
                {
                  label: '2,5× Dil Şartlı Sözleşmeler',
                  dotColor: 'bg-[#15803D]',
                  shortcut: '⌘ 3',
                  targetTab: 'finance' as AdminTabKey,
                },
              ].map((fav) => (
                <button
                  key={fav.label}
                  type="button"
                  onClick={() => setActiveTab(fav.targetTab)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-emerald-100 hover:bg-emerald-900/50 transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${fav.dotColor}`}
                    />
                    <span className="truncate">{fav.label}</span>
                  </div>
                  <span className="text-[10px] font-mono bg-emerald-950/90 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-800 shrink-0">
                    {fav.shortcut}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* ALIGNUI ALT DOĞRULANMIŞ YÖNETİCİ PROFİL KARTI */}
          <div className="pt-4 border-t border-emerald-900/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-emerald-800 border border-[#00acc1] flex items-center justify-center text-xs font-bold text-[#E0F2FE] shrink-0">
                SÖ
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-xs font-bold text-white truncate">
                  <span>Sami Özcan</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                </div>
                <div className="text-[11px] text-emerald-300/80 truncate">
                  samiozcan33@gmail.com
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-emerald-300/70 shrink-0" />
          </div>
        </aside>

        {/* Admin Content Area (9 Columns) */}
        <div className="lg:col-span-9 space-y-6">
          {/* =====================================================================
              SEKME 1: GENEL GÖSTERGE (Synergy Modern Bento HR + Kurumsal KPI Görünümü)
             ===================================================================== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Görünüm Modu Seçici Şerit */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#BAE6FD] rounded-xl px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-[#475569]">
                  <Sparkles className="w-4 h-4 text-[#00acc1]" />
                  <span className="font-semibold text-[#1a2b4a]">
                    Gösterge Paneli Tasarım Modu:
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['COMBINED', 'Birleşik Tam Görünüm (Synergy Bento + KPI)'],
                      ['SYNERGY_BENTO', 'Synergy Modern İK Bento Görünümü'],
                      ['EXECUTIVE_KPI', 'Kurumsal KPI & Grafik Görünümü'],
                    ] as const
                  ).map(([modeKey, modeLabel]) => (
                    <button
                      key={modeKey}
                      type="button"
                      onClick={() => setDashboardLayoutMode(modeKey)}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                        dashboardLayoutMode === modeKey
                          ? 'bg-[#1565c0] text-[#E0F2FE]'
                          : 'bg-[#f5f7fa] text-[#1a2b4a] hover:bg-[#BAE6FD]'
                      }`}
                    >
                      {modeLabel}
                    </button>
                  ))}
                </div>
              </div>

              {/* =================================================================
                  BÖLÜM A: ALIGNUI / SYNERGY 3 SÜTUNLU MODERN İK BENTO GRID
                 ================================================================= */}
              {(dashboardLayoutMode === 'COMBINED' ||
                dashboardLayoutMode === 'SYNERGY_BENTO') && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                  {/* SOL + ORTA 8 SÜTUN (2x2 Bento Kartları: Gauge, Aktif Proje, Durum Takipçisi, Komite Notları) */}
                  <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* KART 1: GARANTİ SAAT & KVKK KOTASI (Synergy "Time Off" Semi-Circle Gauge Karşılığı) */}
                    <div className="bg-white border border-[#BAE6FD] rounded-2xl p-5 space-y-4 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#475569]" />
                          <h3 className="text-sm font-bold text-[#1a2b4a] font-display">
                            Garanti Saat & KVKK Onay Kotası
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('online_courses')}
                          className="px-2.5 py-1 text-[11px] font-semibold text-[#1a2b4a] bg-white border border-[#BAE6FD] rounded-lg hover:bg-[#f5f7fa]"
                        >
                          Tümünü Gör
                        </button>
                      </div>

                      {/* Yarım Daire (Semi-Circle) SVG Gauge Grafiği */}
                      <div className="flex flex-col items-center justify-center pt-2 pb-1">
                        <div className="relative w-52 h-28 flex items-end justify-center">
                          <svg
                            viewBox="0 0 200 110"
                            className="w-full h-full overflow-visible"
                          >
                            {/* Arka Plan Gri Yay */}
                            <path
                              d="M 20 95 A 80 80 0 0 1 180 95"
                              fill="none"
                              stroke="#F1EFEA"
                              strokeWidth="18"
                              strokeLinecap="round"
                            />
                            {/* Aktif Doluluk Yayı (%80 = 16 / 20) */}
                            <path
                              d="M 20 95 A 80 80 0 0 1 180 95"
                              fill="none"
                              stroke="#1565c0"
                              strokeWidth="18"
                              strokeLinecap="round"
                              strokeDasharray="251.3"
                              strokeDashoffset={251.3 * (1 - 16 / 20)}
                            />
                          </svg>
                          <div className="absolute bottom-1 text-center">
                            <div className="text-3xl font-bold font-mono tabular-nums text-[#1a2b4a]">
                              16
                            </div>
                            <div className="text-[10px] font-mono tracking-wider text-[#475569] uppercase">
                              20 SAAT HEDEF (÷3 GARANTİ)
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Alt 3 Durum Satırı (Pending, Confirmed, Rejected) */}
                      <div className="divide-y divide-[#BAE6FD] text-xs pt-1">
                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span className="text-[#1a2b4a] truncate">
                              29 Kas 2026{' '}
                              <span className="text-[#475569]">
                                (AKD-2026-8412 · KVKK)
                              </span>
                            </span>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-50 text-amber-700 rounded-md shrink-0">
                            Beklemede
                          </span>
                        </div>

                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                            <span className="text-[#1a2b4a] truncate">
                              28 Kas 2026{' '}
                              <span className="text-[#475569]">
                                (AKD-2026-5190 · 2,5× İmza)
                              </span>
                            </span>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-50 text-[#15803D] rounded-md shrink-0">
                            Onaylandı
                          </span>
                        </div>

                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            <span className="text-[#1a2b4a] truncate">
                              25 Kas 2026{' '}
                              <span className="text-[#475569]">
                                (AKD-2026-1904 · Bütçe)
                              </span>
                            </span>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-700 rounded-md shrink-0">
                            Reddedildi
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* KART 2: AKTİF AKADEMİK KADRO PROJESİ (Synergy "Current Project" Karşılığı) */}
                    <div className="bg-white border border-[#BAE6FD] rounded-2xl p-5 space-y-3.5 shadow-2xs text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Zap className="w-4 h-4 text-[#00acc1]" />
                          <h3 className="text-sm font-bold text-[#1a2b4a] font-display">
                            Aktif Kadro Eşleştirme Projesi
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('matching')}
                          className="px-2.5 py-1 text-[11px] font-semibold text-[#1a2b4a] bg-white border border-[#BAE6FD] rounded-lg hover:bg-[#f5f7fa]"
                        >
                          Tümünü Gör
                        </button>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] text-[#475569]">
                          Proje & Kurum Adı
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-[#1565c0] text-[#E0F2FE] inline-flex items-center justify-center font-bold text-[10px]">
                            BÜ
                          </span>
                          <span className="font-bold text-[#1a2b4a] text-sm">
                            Boğaziçi & Katar 2026 Güz Kadrosu
                          </span>
                          <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-50 text-amber-700 rounded-md">
                            ● Devam Ediyor
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="space-y-1">
                          <div className="text-[11px] text-[#475569]">
                            İK Başmenajeri
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-[#1565c0] text-[#E0F2FE] flex items-center justify-center font-bold text-[10px]">
                              SÖ
                            </span>
                            <span className="font-semibold text-[#1a2b4a]">
                              Sami Özcan
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="text-[11px] text-[#475569]">
                            Dekanlık Temsilcisi
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-[#1565c0] text-white flex items-center justify-center font-bold text-[10px]">
                              SK
                            </span>
                            <span className="font-semibold text-[#1a2b4a]">
                              Prof. Dr. Selim K.
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] text-[#475569]">
                          Kısa Liste Aday Havuzu (Team)
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2">
                            {[
                              ['AY', 'bg-[#1565c0] text-[#E0F2FE]'],
                              ['SK', 'bg-[#1565c0] text-white'],
                              ['ZK', 'bg-[#00acc1] text-white'],
                              ['MD', 'bg-[#15803D] text-white'],
                            ].map(([init, cls]) => (
                              <span
                                key={init}
                                className={`w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-bold ${cls}`}
                              >
                                {init}
                              </span>
                            ))}
                          </div>
                          <span className="text-[11px] text-[#475569] font-medium">
                            +8 Öğretim Elemanı (%88+ Uyum)
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] text-[#475569]">
                          Atama Takvimi (Timeline)
                        </div>
                        <div className="flex items-center gap-2 text-[#1a2b4a] font-mono">
                          <Calendar className="w-3.5 h-3.5 text-[#475569]" />
                          <span>15/11/2026 · 30/12/2026</span>
                        </div>
                      </div>

                      <div className="space-y-1 pt-0.5">
                        <div className="text-[11px] text-[#475569]">
                          Kapsam & Başarı Ücreti Kuralı
                        </div>
                        <p className="text-[#0d47a1] truncate">
                          8 kriterli YZ radar analizi, YDS 85+ için 2,5× başarı ücreti ve ÷3 garanti saat.
                        </p>
                      </div>
                    </div>

                    {/* KART 3: KADRO & ADAY DURUM TAKİPÇİSİ (Synergy "Status Tracker" Karşılığı) */}
                    <div className="bg-white border border-[#BAE6FD] rounded-2xl p-5 space-y-4 shadow-2xs text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Monitor className="w-4 h-4 text-[#475569]" />
                          <h3 className="text-sm font-bold text-[#1a2b4a] font-display">
                            Aday & Havuz Durum Takipçisi
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('users')}
                          className="px-2.5 py-1 text-[11px] font-semibold text-[#1a2b4a] bg-white border border-[#BAE6FD] rounded-lg hover:bg-[#f5f7fa]"
                        >
                          Tümünü Gör
                        </button>
                      </div>

                      {/* Gizlilik Kilidi Aktif / Havuzdan Çekilen (Absent) */}
                      <div className="space-y-2">
                        <div className="text-[11px] text-[#475569] font-medium">
                          Gizlilik Kilidi / Yedek Atama (Absent)
                        </div>
                        <div className="flex items-center justify-between gap-2 p-2.5 bg-[#f5f7fa] rounded-xl border border-[#BAE6FD]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-slate-300 text-[#1a2b4a] flex items-center justify-center font-bold text-[11px] shrink-0">
                              MK
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-[#1a2b4a] truncate">
                                AKD-2026-3310 (Prof. Dr.)
                              </div>
                              <div className="text-[11px] text-[#475569] truncate">
                                Yedek Aday: AKD-2026-8412
                              </div>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-200 text-slate-700 rounded-md shrink-0">
                            ● Havuzda Gizli
                          </span>
                        </div>
                      </div>

                      {/* Aktif Mülakat & Değerlendirmede Olanlar (Away / In Process) */}
                      <div className="space-y-2.5">
                        <div className="text-[11px] text-[#475569] font-medium">
                          Canlı Değerlendirme & İmza Aşamasında (Active)
                        </div>
                        {[
                          {
                            initials: 'AY',
                            code: 'AKD-2026-8412 · Doç. Dr.',
                            uni: 'Boğaziçi Teknoloji Üni. (%94 Uyum)',
                            timeBadge: '25dk',
                            bg: 'bg-[#1565c0] text-[#E0F2FE]',
                          },
                          {
                            initials: 'SK',
                            code: 'AKD-2026-5190 · Prof. Dr.',
                            uni: 'Başkent İnovasyon Üni. (₺212.500)',
                            timeBadge: '12dk',
                            bg: 'bg-[#1565c0] text-white',
                          },
                          {
                            initials: 'ZK',
                            code: 'AKD-2026-7741 · Dr. Öğr. Üyesi',
                            uni: 'Qatar Foundation Uni. ($4.200/ay)',
                            timeBadge: '8dk',
                            bg: 'bg-[#00acc1] text-white',
                          },
                        ].map((row) => (
                          <div
                            key={row.code}
                            className="flex items-center justify-between gap-2 py-1"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${row.bg}`}
                              >
                                {row.initials}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-[#1a2b4a] truncate">
                                  {row.code}
                                </div>
                                <div className="text-[11px] text-[#475569] truncate">
                                  {row.uni}
                                </div>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-md shrink-0">
                              ● {row.timeBadge}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* KART 4: İK KOMİTE & MENAJERLİK NOTLARI (Synergy "Notes" + "+ Add Note" Karşılığı) */}
                    <div className="bg-white border border-[#BAE6FD] rounded-2xl p-5 space-y-3.5 shadow-2xs text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-[#475569]" />
                          <h3 className="text-sm font-bold text-[#1a2b4a] font-display">
                            Menajerlik & Komite Notları
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAddNoteInput((p) => !p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#1a2b4a] bg-white border border-[#BAE6FD] rounded-lg hover:bg-[#f5f7fa]"
                        >
                          <Plus className="w-3 h-3" />
                          Not Ekle
                        </button>
                      </div>

                      {showAddNoteInput && (
                        <div className="p-3 bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl space-y-2">
                          <input
                            type="text"
                            placeholder="Not başlığı (Örn: AKD-2026-8412 Sözleşme Onayı)..."
                            value={newNoteTitle}
                            onChange={(e) => setNewNoteTitle(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white border border-[#BAE6FD] rounded-lg text-xs"
                          />
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Kısa açıklama..."
                              value={newNoteDesc}
                              onChange={(e) => setNewNoteDesc(e.target.value)}
                              className="flex-1 px-2.5 py-1.5 bg-white border border-[#BAE6FD] rounded-lg text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!newNoteTitle.trim()) return;
                                setCommitteeNotes((prev) => [
                                  {
                                    id: `note_${Date.now()}`,
                                    title: newNoteTitle.trim(),
                                    desc:
                                      newNoteDesc.trim() ||
                                      'Admin Eşleştirme Merkezi aksiyon notu.',
                                    tag1: 'Bugün',
                                    tag2: 'Yeni Not',
                                    tag2Tone:
                                      'bg-amber-50 text-amber-700 border-amber-200',
                                    date: '29 Kas',
                                    completed: false,
                                  },
                                  ...prev,
                                ]);
                                setNewNoteTitle('');
                                setNewNoteDesc('');
                                setShowAddNoteInput(false);
                              }}
                              className="px-3 py-1.5 font-bold text-white bg-[#1565c0] rounded-lg"
                            >
                              Kaydet
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="divide-y divide-[#BAE6FD]">
                        {committeeNotes.map((note) => (
                          <div
                            key={note.id}
                            className="py-2.5 flex items-start gap-2.5"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setCommitteeNotes((prev) =>
                                  prev.map((n) =>
                                    n.id === note.id
                                      ? { ...n, completed: !n.completed }
                                      : n
                                  )
                                )
                              }
                              className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                note.completed
                                  ? 'bg-[#15803D] border-[#15803D] text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {note.completed && (
                                <CheckCircle2 className="w-3 h-3" />
                              )}
                            </button>
                            <div className="flex-1 min-w-0 space-y-1">
                              <div
                                className={`font-bold text-[#1a2b4a] truncate ${
                                  note.completed
                                    ? 'line-through text-[#475569]'
                                    : ''
                                }`}
                              >
                                {note.title}
                              </div>
                              <p className="text-[11px] text-[#475569] line-clamp-1">
                                {note.desc}
                              </p>
                              <div className="flex items-center justify-between pt-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="px-2 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-600 rounded-md">
                                    {note.tag1}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 text-[10px] font-semibold rounded-md border ${note.tag2Tone}`}
                                  >
                                    {note.tag2}
                                  </span>
                                </div>
                                <span className="text-[10px] font-mono text-[#475569]">
                                  {note.date}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* SAĞ 4 SÜTUN: MÜLAKAT & KOMİTE TAKVİMİ (Synergy "Schedule" Tam Boy Sağ Panel Karşılığı) */}
                  <div className="xl:col-span-4 bg-white border border-[#BAE6FD] rounded-2xl p-5 space-y-4 shadow-2xs text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#475569]" />
                        <h3 className="text-sm font-bold text-[#1a2b4a] font-display">
                          Mülakat & Komite Takvimi
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('content')}
                        className="px-2.5 py-1 text-[11px] font-semibold text-[#1a2b4a] bg-white border border-[#BAE6FD] rounded-lg hover:bg-[#f5f7fa]"
                      >
                        Tümünü Gör
                      </button>
                    </div>

                    {/* Ay Seçici Başlık (< Kasım 2026 >) */}
                    <div className="flex items-center justify-between bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl px-3 py-2">
                      <button
                        type="button"
                        className="p-1 text-[#475569] hover:text-[#1a2b4a]"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="font-bold text-[#1a2b4a]">
                        Kasım 2026
                      </span>
                      <button
                        type="button"
                        className="p-1 text-[#475569] hover:text-[#1a2b4a]"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    {/* 5 Günlük Yatay Tarih Şeridi (Cum 27 - Cmt 28 - Paz 29 - Pzt 30 - Sal 01) */}
                    <div className="grid grid-cols-5 gap-1.5">
                      {SCHEDULE_DAYS.map((d) => {
                        const isSelected = selectedScheduleDay === d.key;
                        return (
                          <button
                            key={d.key}
                            type="button"
                            onClick={() => setSelectedScheduleDay(d.key)}
                            className={`py-2.5 rounded-xl flex flex-col items-center justify-center transition-colors ${
                              isSelected
                                ? 'bg-[#1565c0] text-[#E0F2FE] font-bold shadow-xs'
                                : 'bg-[#f5f7fa] text-[#1a2b4a] hover:bg-[#BAE6FD]'
                            }`}
                          >
                            <span
                              className={`text-[10px] ${
                                isSelected
                                  ? 'text-emerald-200'
                                  : 'text-[#475569]'
                              }`}
                            >
                              {d.dayName}
                            </span>
                            <span className="text-sm font-mono font-bold mt-0.5">
                              {d.dayNum}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Takvim İçi Arama */}
                    <div className="flex items-center gap-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl px-3 py-2">
                      <Search className="w-3.5 h-3.5 text-[#475569]" />
                      <input
                        type="text"
                        placeholder="Mülakat veya sempozyum ara..."
                        value={scheduleSearch}
                        onChange={(e) => setScheduleSearch(e.target.value)}
                        className="bg-transparent text-xs text-[#1a2b4a] focus:outline-none w-full"
                      />
                    </div>

                    {/* 3 Alt Sekme: Mülakatlar (Meetings), Sempozyumlar (Events), YÖK Takvimi */}
                    <div className="grid grid-cols-3 gap-1 p-1 bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl text-[11px]">
                      {(
                        [
                          ['MEETINGS', 'Mülakatlar'],
                          ['EVENTS', 'Sempozyum'],
                          ['YOK_CALENDAR', 'YÖK Takvim'],
                        ] as const
                      ).map(([tk, tl]) => (
                        <button
                          key={tk}
                          type="button"
                          onClick={() => setScheduleSubTab(tk)}
                          className={`py-1.5 rounded-lg font-semibold transition-colors ${
                            scheduleSubTab === tk
                              ? 'bg-white text-[#1a2b4a] shadow-2xs'
                              : 'text-[#475569] hover:text-[#1a2b4a]'
                          }`}
                        >
                          {tl}
                        </button>
                      ))}
                    </div>

                    {/* Mülakat / Etkinlik Kartları Listesi */}
                    <div className="space-y-3">
                      {scheduleSubTab === 'MEETINGS' &&
                        [
                          {
                            title: 'AKD-2026-8412 Dekanlık Komite Mülakatı',
                            time: '09:00 - 09:45 (TSİ)',
                            platform: 'Google Meet Üzerinden',
                            badge: 'Yapay Zeka Kadrosu',
                            badgeCls: 'bg-amber-50 text-amber-700',
                            avatars: ['SÖ', 'AY', 'SK'],
                          },
                          {
                            title: 'Qatar Foundation Uni. Online Ders İmza',
                            time: '11:30 - 12:15 (TSİ)',
                            platform: 'Zoom Kurumsal Oda',
                            badge: 'Yurt Dışı Online (÷3)',
                            badgeCls: 'bg-indigo-50 text-indigo-700',
                            avatars: ['SÖ', 'ZK', 'QF'],
                          },
                          {
                            title: 'Başkent Üni. 2,5× Başarı Ücreti Onayı',
                            time: '14:30 - 15:15 (TSİ)',
                            platform: 'AkademiK İK Dijital Oda',
                            badge: '2,5× Sözleşme',
                            badgeCls: 'bg-emerald-50 text-[#15803D]',
                            avatars: ['SÖ', 'SK', 'BÜ'],
                          },
                        ]
                          .filter(
                            (m) =>
                              !scheduleSearch.trim() ||
                              m.title
                                .toLowerCase()
                                .includes(scheduleSearch.toLowerCase())
                          )
                          .map((m) => (
                            <div
                              key={m.title}
                              className="p-3.5 bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl space-y-2.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-bold text-[#1a2b4a]">
                                    {m.title}
                                  </div>
                                  <div className="text-[11px] font-mono text-[#475569] mt-0.5">
                                    {m.time} · {selectedScheduleDay} Kasım 2026
                                  </div>
                                </div>
                                <ChevronUp className="w-4 h-4 text-[#475569] shrink-0" />
                              </div>

                              <div className="flex items-center justify-between">
                                <div className="flex -space-x-1.5">
                                  {m.avatars.map((av) => (
                                    <span
                                      key={av}
                                      className="w-6 h-6 rounded-full bg-[#1565c0] text-[#E0F2FE] border-2 border-white flex items-center justify-center text-[9px] font-bold"
                                    >
                                      {av}
                                    </span>
                                  ))}
                                  <span className="w-6 h-6 rounded-full bg-white text-[#1a2b4a] border border-[#BAE6FD] flex items-center justify-center text-[9px] font-bold">
                                    +2
                                  </span>
                                </div>
                                <span
                                  className={`px-2 py-0.5 text-[10px] font-semibold rounded-md ${m.badgeCls}`}
                                >
                                  {m.badge}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 text-[11px] text-[#475569]">
                                <Video className="w-3.5 h-3.5 text-[#15803D]" />
                                <span>{m.platform}</span>
                              </div>
                            </div>
                          ))}

                      {scheduleSubTab === 'EVENTS' &&
                        symposiums.map((s) => (
                          <div
                            key={s.id}
                            className="p-3.5 bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl space-y-1.5"
                          >
                            <div className="font-bold text-[#1a2b4a]">
                              {s.title}
                            </div>
                            <div className="text-[11px] text-[#475569]">
                              {s.organizer}
                            </div>
                            <div className="flex items-center justify-between pt-1 font-mono text-[11px]">
                              <span className="text-[#1565c0] font-bold">
                                {s.date}
                              </span>
                              <span className="px-2 py-0.5 bg-amber-50 text-amber-800 rounded">
                                {s.city}
                              </span>
                            </div>
                          </div>
                        ))}

                      {scheduleSubTab === 'YOK_CALENDAR' &&
                        [
                          [
                            'ÜAK 2026 Güz Doçentlik Başvuru Dönemi',
                            '20-30 Kasım 2026',
                            'YÖKSİS & ÜAK',
                          ],
                          [
                            'Vakıf Üniversiteleri 2027 Bahar Kadro Planlaması',
                            '01-15 Aralık 2026',
                            'YÖK Kadro Dairesi',
                          ],
                          [
                            'TÜBİTAK 1001 & Horizon Europe Çağrı Kapanışı',
                            '22 Aralık 2026',
                            'ARDEB',
                          ],
                        ].map(([t, d, org]) => (
                          <div
                            key={t}
                            className="p-3.5 bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl space-y-1"
                          >
                            <div className="font-bold text-[#1a2b4a]">{t}</div>
                            <div className="flex items-center justify-between text-[11px] font-mono text-[#475569]">
                              <span>{d}</span>
                              <span className="text-[#15803D] font-bold">
                                {org}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}

              {/* =================================================================
                  BÖLÜM B: KURUMSAL KPI KARTLARI, 2×2 ÖZETLER VE ZAMAN SERİSİ GRAFİKLERİ
                 ================================================================= */}
              {(dashboardLayoutMode === 'COMBINED' ||
                dashboardLayoutMode === 'EXECUTIVE_KPI') && (
                <div className="space-y-6">
                  {/* SATIR 1: ÖĞRETİM ELEMANI (USERS) 4'LÜ ÇERÇEVELİ KARTLAR */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('users');
                        setUserFilter('ALL');
                      }}
                      className="bg-white border-2 border-indigo-500/80 rounded-xl p-4 flex items-center justify-between text-left hover:shadow-md transition-all group"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                          <Users className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-xs font-medium text-[#475569]">
                            Toplam Öğretim Elemanı
                          </div>
                          <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a] mt-0.5">
                            {totalAcademicsCount}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#475569] group-hover:translate-x-0.5 transition-transform" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('users');
                        setUserFilter('ACTIVE');
                      }}
                      className="bg-white border-2 border-[#15803D]/80 rounded-xl p-4 flex items-center justify-between text-left hover:shadow-md transition-all group"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0">
                          <UserCheck className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-xs font-medium text-[#475569]">
                            Aktif & Doğrulanmış Aday
                          </div>
                          <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a] mt-0.5">
                            {activeAcademicsCount}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#475569] group-hover:translate-x-0.5 transition-transform" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('users');
                        setUserFilter('PENDING');
                      }}
                      className="bg-white border-2 border-rose-400/80 rounded-xl p-4 flex items-center justify-between text-left hover:shadow-md transition-all group"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                          <MailWarning className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-xs font-medium text-[#475569]">
                            YÖKSİS / Belge Bekleyen
                          </div>
                          <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a] mt-0.5">
                            {unverifiedEmailAcademics}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#475569] group-hover:translate-x-0.5 transition-transform" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('users');
                        setUserFilter('UNVERIFIED');
                      }}
                      className="bg-white border-2 border-amber-400/90 rounded-xl p-4 flex items-center justify-between text-left hover:shadow-md transition-all group"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                          <PhoneOff className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-xs font-medium text-[#475569]">
                            ORCID / Mobil Eksik Aday
                          </div>
                          <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a] mt-0.5">
                            {unverifiedMobileAcademics}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#475569] group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>

                  {/* SATIR 2: İŞVEREN ÜNİVERSİTE (EMPLOYERS) 4'LÜ DOLGULU KONTRAST KARTLAR */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('users');
                        setUserFilter('EMPLOYERS');
                      }}
                      className="bg-[#1E1B8B] text-white rounded-xl overflow-hidden flex items-stretch justify-between text-left shadow-sm hover:opacity-95 transition-opacity"
                    >
                      <div className="p-4 flex flex-col justify-center">
                        <div className="text-xs font-medium text-indigo-100">
                          Toplam Üniversite & Enstitü
                        </div>
                        <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                          {totalEmployersCount}
                        </div>
                      </div>
                      <div className="w-16 bg-indigo-600/80 flex items-center justify-center shrink-0">
                        <Building2 className="w-6 h-6 text-white" />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('users');
                        setUserFilter('EMPLOYERS');
                      }}
                      className="bg-[#15803D] text-white rounded-xl overflow-hidden flex items-stretch justify-between text-left shadow-sm hover:opacity-95 transition-opacity"
                    >
                      <div className="p-4 flex flex-col justify-center">
                        <div className="text-xs font-medium text-emerald-100">
                          Aktif Kurumsal Üniversite
                        </div>
                        <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                          {activeEmployersCount}
                        </div>
                      </div>
                      <div className="w-16 bg-[#15803D] flex items-center justify-center shrink-0">
                        <UserCheck className="w-6 h-6 text-white" />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('finance')}
                      className="bg-[#991B1B] text-white rounded-xl overflow-hidden flex items-stretch justify-between text-left shadow-sm hover:opacity-95 transition-opacity"
                    >
                      <div className="p-4 flex flex-col justify-center">
                        <div className="text-xs font-medium text-rose-100">
                          Sözleşme Onayı Bekleyen Kurum
                        </div>
                        <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                          {pendingDocsEmployers}
                        </div>
                      </div>
                      <div className="w-16 bg-red-600 flex items-center justify-center shrink-0">
                        <MailWarning className="w-6 h-6 text-white" />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('users')}
                      className="bg-[#9A3412] text-white rounded-xl overflow-hidden flex items-stretch justify-between text-left shadow-sm hover:opacity-95 transition-opacity"
                    >
                      <div className="p-4 flex flex-col justify-center">
                        <div className="text-xs font-medium text-amber-100">
                          Yetki Belgesi Eksik Kurum
                        </div>
                        <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                          {unverifiedEmployers}
                        </div>
                      </div>
                      <div className="w-16 bg-orange-600 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-6 h-6 text-white" />
                      </div>
                    </button>
                  </div>

                  {/* SATIR 3: PAYMENTS VE JOBS 2×2 PANELLERİ */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4 shadow-xs">
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                          Başarı Ücreti & Tahsilatlar (Payments)
                        </h3>
                        <span className="text-[11px] font-mono text-[#475569]">
                          2× ve 2,5× Brüt Maaş
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-4">
                        <div className="space-y-4 sm:pr-3 sm:border-r border-[#BAE6FD]">
                          <button
                            type="button"
                            onClick={() => setActiveTab('finance')}
                            className="w-full flex items-center justify-between py-2 text-left group"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0">
                                <CreditCard className="w-5 h-5" />
                              </div>
                              <div>
                                <div className="text-base font-bold font-mono tabular-nums text-[#1a2b4a]">
                                  ₺3.485.000
                                </div>
                                <div className="text-xs text-[#475569]">
                                  Toplam Tahsilat (Başarı Ücreti)
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#475569] group-hover:translate-x-0.5 transition-transform" />
                          </button>

                          <div className="border-t border-[#BAE6FD]" />

                          <button
                            type="button"
                            onClick={() => setActiveTab('finance')}
                            className="w-full flex items-center justify-between py-2 text-left group"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                                <XCircle className="w-5 h-5" />
                              </div>
                              <div>
                                <div className="text-base font-bold font-mono tabular-nums text-[#1a2b4a]">
                                  2 Kadro
                                </div>
                                <div className="text-xs text-[#475569]">
                                  90 Gün Garantisi Yedek Atama
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#475569] group-hover:translate-x-0.5 transition-transform" />
                          </button>
                        </div>

                        <div className="space-y-4 pt-4 sm:pt-0 sm:pl-1">
                          <button
                            type="button"
                            onClick={() => setActiveTab('finance')}
                            className="w-full flex items-center justify-between py-2 text-left group"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                                <Clock className="w-5 h-5" />
                              </div>
                              <div>
                                <div className="text-base font-bold font-mono tabular-nums text-[#1a2b4a]">
                                  14 (₺1.190.000)
                                </div>
                                <div className="text-xs text-[#475569]">
                                  Vadesi Bekleyen Sözleşmeler
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#475569] group-hover:translate-x-0.5 transition-transform" />
                          </button>

                          <div className="border-t border-[#BAE6FD]" />

                          <button
                            type="button"
                            onClick={() => setActiveTab('finance')}
                            className="w-full flex items-center justify-between py-2 text-left group"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                <Percent className="w-5 h-5" />
                              </div>
                              <div>
                                <div className="text-base font-bold font-mono tabular-nums text-[#1a2b4a]">
                                  ₺1.260.000
                                </div>
                                <div className="text-xs text-[#475569]">
                                  Yıllık Üyelik (₺18K / ₺45K)
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#475569] group-hover:translate-x-0.5 transition-transform" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4 shadow-xs">
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                          Akademik Kadro & Online İlanlar (Jobs)
                        </h3>
                        <span className="text-[11px] font-mono text-[#475569]">
                          Tam Zamanlı & Yurt Dışı Online (÷3)
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-4">
                        <div className="space-y-4 sm:pr-3 sm:border-r border-[#BAE6FD]">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('matching');
                              setJobSubFilter('ALL');
                            }}
                            className="w-full flex items-center justify-between py-2 text-left group"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                <Briefcase className="w-5 h-5" />
                              </div>
                              <div>
                                <div className="text-base font-bold font-mono tabular-nums text-[#1a2b4a]">
                                  486
                                </div>
                                <div className="text-xs text-[#475569]">
                                  Toplam Kadro & Ders İlanı
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#475569] group-hover:translate-x-0.5 transition-transform" />
                          </button>

                          <div className="border-t border-[#BAE6FD]" />

                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('matching');
                              setJobSubFilter('PENDING');
                            }}
                            className="w-full flex items-center justify-between py-2 text-left group"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                                <Clock className="w-5 h-5" />
                              </div>
                              <div>
                                <div className="text-base font-bold font-mono tabular-nums text-[#1a2b4a]">
                                  48
                                </div>
                                <div className="text-xs text-[#475569]">
                                  KVKK Onayı Bekleyen Eşleşme
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#475569] group-hover:translate-x-0.5 transition-transform" />
                          </button>
                        </div>

                        <div className="space-y-4 pt-4 sm:pt-0 sm:pl-1">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('matching');
                              setJobSubFilter('APPROVED');
                            }}
                            className="w-full flex items-center justify-between py-2 text-left group"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0">
                                <FileCheck2 className="w-5 h-5" />
                              </div>
                              <div>
                                <div className="text-base font-bold font-mono tabular-nums text-[#1a2b4a]">
                                  412
                                </div>
                                <div className="text-xs text-[#475569]">
                                  Onaylı & Aktif Kadro İlanı
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#475569] group-hover:translate-x-0.5 transition-transform" />
                          </button>

                          <div className="border-t border-[#BAE6FD]" />

                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('matching');
                              setJobSubFilter('CONTRACTED');
                            }}
                            className="w-full flex items-center justify-between py-2 text-left group"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                                <Award className="w-5 h-5" />
                              </div>
                              <div>
                                <div className="text-base font-bold font-mono tabular-nums text-[#1a2b4a]">
                                  124
                                </div>
                                <div className="text-xs text-[#475569]">
                                  Sözleşmeli / Ataması Biten
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#475569] group-hover:translate-x-0.5 transition-transform" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SATIR 4: YAN YANA ÇİFT ZAMAN SERİSİ GRAFİĞİ */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                            Başarı Ücreti Gelir Raporu (Payment Report)
                          </h3>
                          <p className="text-xs text-[#475569]">
                            2,5× Dil Şartlı, 2× Standart ve Kurumsal Üyelik (Bin ₺)
                          </p>
                        </div>
                        <span className="px-2.5 py-1 text-[11px] font-mono bg-[#f5f7fa] border border-[#BAE6FD] rounded-md text-[#1a2b4a]">
                          {dateRangeLabel}
                        </span>
                      </div>

                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={PAYMENT_REPORT_SERIES}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#BAE6FD" />
                            <XAxis
                              dataKey="period"
                              tick={{ fontSize: 11, fill: '#1a2b4a' }}
                            />
                            <YAxis
                              tick={{ fontSize: 11, fill: '#475569' }}
                              unit="K ₺"
                            />
                            <Tooltip />
                            <Legend wrapperStyle={{ fontSize: '11px' }} />
                            <Area
                              type="monotone"
                              dataKey="basari25x"
                              name="2,5× Dil Şartlı Başarı Ücreti (Bin ₺)"
                              stroke="#1a2b4a"
                              fill="#1a2b4a"
                              fillOpacity={0.2}
                              strokeWidth={2}
                            />
                            <Area
                              type="monotone"
                              dataKey="basari20x"
                              name="2× Standart Başarı Ücreti (Bin ₺)"
                              stroke="#00acc1"
                              fill="#00acc1"
                              fillOpacity={0.25}
                              strokeWidth={2}
                            />
                            <Area
                              type="monotone"
                              dataKey="kurumsalUyelik"
                              name="Üniversite Yıllık Üyelik (Bin ₺)"
                              stroke="#15803D"
                              fill="#15803D"
                              fillOpacity={0.2}
                              strokeWidth={2}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                            Eşleşme ve Sözleşme Raporu (Transactions Report)
                          </h3>
                          <p className="text-xs text-[#475569]">
                            YZ Eşleşmesi, KVKK Kimlik Açma ve İmzalı Sözleşme Akışı
                          </p>
                        </div>
                        <span className="px-2.5 py-1 text-[11px] font-mono bg-[#f5f7fa] border border-[#BAE6FD] rounded-md text-[#1a2b4a]">
                          {dateRangeLabel}
                        </span>
                      </div>

                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={TRANSACTIONS_REPORT_SERIES}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#BAE6FD" />
                            <XAxis
                              dataKey="period"
                              tick={{ fontSize: 11, fill: '#1a2b4a' }}
                            />
                            <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                            <Tooltip />
                            <Legend wrapperStyle={{ fontSize: '11px' }} />
                            <Line
                              type="monotone"
                              dataKey="yzEslesme"
                              name="YZ ≥%80 Uyumlu Aday"
                              stroke="#1a2b4a"
                              strokeWidth={2.5}
                              dot={{ r: 3 }}
                            />
                            <Line
                              type="monotone"
                              dataKey="kvkkOnay"
                              name="KVKK Kimlik Açma Onayı"
                              stroke="#00acc1"
                              strokeWidth={2.5}
                              dot={{ r: 3 }}
                            />
                            <Line
                              type="monotone"
                              dataKey="imzaliSozlesme"
                              name="İmzalanan Dijital Sözleşme"
                              stroke="#15803D"
                              strokeWidth={2.5}
                              dot={{ r: 3 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SATIR 5: PROFESYONEL PERFORMANS İSTATİSTİKLERİ ÖZET ŞERİDİ */}
              <div className="bg-[#1565c0] text-white rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#00acc1]/40 pb-4">
                  <div>
                    <div className="text-xs font-mono text-[#E0F2FE]">
                      EXECUTIVE ANALYTICS · AKADEMİK İK PERFORMANS İSTATİSTİKLERİ
                    </div>
                    <h3 className="text-lg font-bold text-white font-display mt-0.5">
                      Platform SLA, Atama Hızı (Time-to-Fill) ve 8 Kriter Algoritma Verimliliği
                    </h3>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleExportPerformanceCsv}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1a2b4a] bg-[#E0F2FE] rounded-lg hover:bg-[#00acc1]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Performans Raporu İndir (.CSV)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('reports')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-lg hover:opacity-95"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      Tam Performans Merkezini Aç
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-mono tabular-nums">
                  <div className="p-3.5 bg-[#0d47a1] rounded-xl border border-slate-700/70 space-y-1">
                    <div className="text-[11px] text-slate-300">Ort. Atama Süresi</div>
                    <div className="text-xl font-bold text-[#E0F2FE]">18,4 Gün</div>
                    <div className="text-[10px] text-[#15803D]">Sektör Ort: 68 Gün</div>
                  </div>
                  <div className="p-3.5 bg-[#0d47a1] rounded-xl border border-slate-700/70 space-y-1">
                    <div className="text-[11px] text-slate-300">YZ Precision@3</div>
                    <div className="text-xl font-bold text-white">%94,2</div>
                    <div className="text-[10px] text-[#15803D]">+4,2 Puan Hedef Üstü</div>
                  </div>
                  <div className="p-3.5 bg-[#0d47a1] rounded-xl border border-slate-700/70 space-y-1">
                    <div className="text-[11px] text-slate-300">KVKK SLA Süresi</div>
                    <div className="text-xl font-bold text-white">3,8 Saat</div>
                    <div className="text-[10px] text-[#E0F2FE]">SLA Limiti: &lt;12 Sa</div>
                  </div>
                  <div className="p-3.5 bg-[#0d47a1] rounded-xl border border-slate-700/70 space-y-1">
                    <div className="text-[11px] text-slate-300">Sözleşme Dönüşümü</div>
                    <div className="text-xl font-bold text-[#15803D]">%70,5</div>
                    <div className="text-[10px] text-slate-300">176 Onay → 124 İmza</div>
                  </div>
                  <div className="p-3.5 bg-[#0d47a1] rounded-xl border border-slate-700/70 space-y-1">
                    <div className="text-[11px] text-slate-300">90 Gün Kalıcılık</div>
                    <div className="text-xl font-bold text-white">%98,4</div>
                    <div className="text-[10px] text-[#15803D]">İŞKUR Garantili</div>
                  </div>
                  <div className="p-3.5 bg-[#0d47a1] rounded-xl border border-slate-700/70 space-y-1">
                    <div className="text-[11px] text-slate-300">2,5× Çarpan Payı</div>
                    <div className="text-xl font-bold text-[#E0F2FE]">%68,0</div>
                    <div className="text-[10px] text-slate-300">YDS ≥ 85 / IELTS 7+</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              SEKME 2: KULLANICI & KURUM YÖNETİMİ
             ===================================================================== */}
          {activeTab === 'users' && (
            <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BAE6FD] pb-4">
                <div>
                  <span className="text-xs text-[#475569]">
                    Akademisyen ve Üniversite Hesapları
                  </span>
                  <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                    Kullanıcı Yönetimi ve Doçentlik / Kurum Doğrulama
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#f5f7fa] rounded-lg border border-[#BAE6FD]">
                  {(
                    [
                      ['ALL', 'Tüm Adaylar'],
                      ['ACTIVE', 'Aktif / Doğrulanmış'],
                      ['PENDING', 'Belge Bekleyen'],
                      ['UNVERIFIED', 'ORCID / Mobil Eksik'],
                      ['EMPLOYERS', 'Üniversiteler (İşveren)'],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setUserFilter(k)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                        userFilter === k
                          ? 'bg-[#1565c0] text-white'
                          : 'text-[#1a2b4a]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {userFilter === 'EMPLOYERS' ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#BAE6FD] bg-[#f5f7fa] text-[#475569]">
                        <th className="py-3 px-4 font-semibold">Üniversite / Kurum Adı</th>
                        <th className="py-3 px-4 font-semibold">Fakülte / Bölüm</th>
                        <th className="py-3 px-4 font-semibold">Şehir & Çalışma Modeli</th>
                        <th className="py-3 px-4 font-semibold text-right">Kadro Bütçesi</th>
                        <th className="py-3 px-4 font-semibold">Üyelik Paketi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#BAE6FD]">
                      {postings.map((post, idx) => (
                        <tr key={post.id} className="hover:bg-[#f5f7fa]/60">
                          <td className="py-3 px-4 font-bold text-[#1a2b4a]">
                            {post.universityName}
                          </td>
                          <td className="py-3 px-4">{post.department}</td>
                          <td className="py-3 px-4">
                            {post.city} · {post.workMode}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                            ₺{post.monthlyBudgetTl.toLocaleString('tr-TR')} / ay
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 text-[#15803D]">
                              {idx % 2 === 0
                                ? 'Kurumsal (₺45.000/yıl)'
                                : 'Üniversite Standart (₺18.000/yıl)'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#BAE6FD] bg-[#f5f7fa] text-[#475569]">
                        <th className="py-3 px-4 font-semibold">Anonim Kod / Kurum</th>
                        <th className="py-3 px-4 font-semibold">Rol & Unvan</th>
                        <th className="py-3 px-4 font-semibold">Bilim Alanı</th>
                        <th className="py-3 px-4 font-semibold">YDS / H-İndeks</th>
                        <th className="py-3 px-4 font-semibold">Durum</th>
                        <th className="py-3 px-4 font-semibold text-right">İşlem</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#BAE6FD]">
                      {profiles
                        .filter((p, idx) => {
                          if (
                            adminSearch.trim() &&
                            !p.anonymousCode
                              .toLowerCase()
                              .includes(adminSearch.toLowerCase()) &&
                            !p.field
                              .toLowerCase()
                              .includes(adminSearch.toLowerCase())
                          ) {
                            return false;
                          }
                          const isApproved =
                            approvedUserIds[p.id] ?? idx % 2 === 0;
                          if (userFilter === 'ACTIVE') return isApproved;
                          if (
                            userFilter === 'PENDING' ||
                            userFilter === 'UNVERIFIED'
                          )
                            return !isApproved;
                          return true;
                        })
                        .map((p, idx) => {
                          const isApproved =
                            approvedUserIds[p.id] ?? idx % 2 === 0;
                          return (
                            <tr key={p.id} className="hover:bg-[#f5f7fa]/60">
                              <td className="py-3 px-4 font-mono font-bold text-[#1a2b4a]">
                                {p.anonymousCode}
                              </td>
                              <td className="py-3 px-4">
                                Öğretim Elemanı · <strong>{p.title}</strong>
                              </td>
                              <td className="py-3 px-4">{p.field}</td>
                              <td className="py-3 px-4 font-mono tabular-nums">
                                YDS: {p.languageScore} · H: {p.hIndex}
                              </td>
                              <td className="py-3 px-4">
                                {isApproved ? (
                                  <span className="text-[#15803D] font-semibold">
                                    Doğrulandı (Aktif)
                                  </span>
                                ) : (
                                  <span className="text-[#D68910] font-semibold">
                                    Belge Onayı Bekliyor
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right">
                                {!isApproved ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setApprovedUserIds((prev) => ({
                                        ...prev,
                                        [p.id]: true,
                                      }))
                                    }
                                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-lg hover:opacity-90"
                                  >
                                    Onayla
                                  </button>
                                ) : (
                                  <span className="text-[#475569]">Onaylı</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* =====================================================================
              SEKME 3: EŞLEŞTİRME MERKEZİ
             ===================================================================== */}
          {activeTab === 'matching' && (
            <div className="space-y-6">
              <div className="bg-[#1565c0] text-white rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-[#E0F2FE] font-mono">
                    YZ TARAMA MOTORU · 8 KRİTER AKTİF · FİLTRE: {jobSubFilter}
                  </div>
                  <h3 className="text-lg font-bold text-white font-display">
                    Anonim Havuz & Üniversite Kadro Eşleştirme Merkezi
                  </h3>
                  <p className="text-xs text-slate-300">
                    Aday kimlik ve iletişim bilgileri yalnızca Admin onayıyla ilgili üniversiteye
                    açılır.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['ALL', 'Tümü'],
                      ['PENDING', 'Onay Bekleyen'],
                      ['APPROVED', 'Onaylı'],
                      ['CONTRACTED', 'Sözleşmeli'],
                      ['REJECTED', 'Reddedilen'],
                    ] as const
                  ).map(([fk, fl]) => (
                    <button
                      key={fk}
                      type="button"
                      onClick={() => setJobSubFilter(fk)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        jobSubFilter === fk
                          ? 'bg-[#00acc1] text-white'
                          : 'bg-[#0d47a1] text-slate-300 hover:text-white'
                      }`}
                    >
                      {fl}
                    </button>
                  ))}
                </div>
              </div>

              {matchRequests.length > 0 && (
                <div className="bg-white border-2 border-[#00acc1] rounded-xl p-6 space-y-4">
                  <h4 className="text-sm font-bold text-[#1a2b4a] font-display">
                    Canlı KVKK Kimlik Açma & Sözleşme Talepleri (Firestore)
                  </h4>
                  <div className="divide-y divide-[#BAE6FD] text-xs">
                    {matchRequests.map((req) => (
                      <div
                        key={req.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="font-bold text-[#1a2b4a]">
                            {req.anonymousCode} × {req.universityName} ({req.positionTitle})
                          </div>
                          <div className="text-[#475569] font-mono tabular-nums">
                            YZ Uyum: %{req.matchScore} · Başarı Ücreti: ₺
                            {req.successFeeTl.toLocaleString('tr-TR')} · Durum: {req.status}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {req.status === 'pending_kvkk' ? (
                            <button
                              type="button"
                              onClick={() => onAdminApproveKvkk(req)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-lg hover:opacity-95"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                              Admin Onayı Ver & İletişimi Aç
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-[#15803D]">
                              İletişim Açıldı ({req.revealedName || 'Onaylı'})
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {allComputedMatches.slice(0, 6).map((item) => {
                  const isNotified = notifiedPairs[item.id];
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-[#BAE6FD] rounded-xl p-5 space-y-3 text-xs"
                    >
                      <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-3">
                        <div>
                          <span className="font-mono font-bold text-[#1a2b4a] text-sm">
                            {item.profile.anonymousCode}
                          </span>
                          <span className="text-[#475569] ml-2">
                            ({item.profile.title} · {item.profile.city})
                          </span>
                        </div>
                        <span className="text-lg font-bold font-mono tabular-nums text-[#1565c0]">
                          %{item.evaluation.totalScore}
                        </span>
                      </div>

                      <div>
                        <div className="font-semibold text-[#1a2b4a]">
                          {item.posting.universityName}
                        </div>
                        <div className="text-[#475569]">
                          {item.posting.department} · Aranan: {item.posting.requiredTitle}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#475569] bg-[#f5f7fa] p-2.5 rounded-lg">
                        <span>
                          Çarpan: {item.evaluation.financials.successFeeMultiplier}x Brüt
                        </span>
                        <span className="font-bold text-[#1a2b4a]">
                          Başarı Ücreti: ₺
                          {item.evaluation.financials.placementSuccessFeeTl.toLocaleString('tr-TR')}
                        </span>
                      </div>

                      <div className="flex items-center justify-end pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setNotifiedPairs((prev) => ({
                              ...prev,
                              [item.id]: true,
                            }))
                          }
                          className={`px-3.5 py-2 rounded-lg font-semibold transition-colors ${
                            isNotified
                              ? 'bg-[#15803D] text-white'
                              : 'bg-[#1565c0] text-[#E0F2FE] hover:bg-[#0d47a1]'
                          }`}
                        >
                          {isNotified
                            ? '✓ Üniversiteye & Adaya Bildirim Gönderildi'
                            : 'Üniversiteye Bildirim Gönder'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* =====================================================================
              SEKME 4: YZ MOTOR YÖNETİMİ
             ===================================================================== */}
          {activeTab === 'ai_engine' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BAE6FD] pb-4">
                  <div>
                    <span className="text-xs text-[#475569]">
                      Bölüm 5: 8 Kriterli Ağırlıklı Skor Kalibrasyonu
                    </span>
                    <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                      YZ Eşleştirme Motoru Ağırlık Yönetimi
                    </h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className={`px-3 py-1.5 rounded-lg font-mono tabular-nums text-xs font-bold ${
                        totalWeightsSum === 100
                          ? 'bg-emerald-50 text-[#15803D] border border-emerald-200'
                          : 'bg-red-50 text-[#C0392B] border border-red-200'
                      }`}
                    >
                      Toplam Ağırlık: %{totalWeightsSum}{' '}
                      {totalWeightsSum === 100 ? '(Geçerli)' : '(%100 Olmalıdır)'}
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpdateWeights(DEFAULT_MATCH_WEIGHTS)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1a2b4a] bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg hover:bg-slate-200"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Doküman Varsayılanına Sıfırla
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {(
                    [
                      ['publications', '01. Yayın Puanı (SCI/Q1 & H-İndeks)', 25],
                      ['discipline', '02. Uzmanlık ve Bilim Alanı Uyumu', 20],
                      ['title', '03. Akademik Unvan Uyumu', 15],
                      ['location', '04. Konum ve Kampüs Uyumu', 12],
                      ['salary', '05. Maaş ve Bütçe Uyumu', 10],
                      ['conditions', '06. Çalışma Koşulları & Ders Saati', 8],
                      ['language', '07. Dil Yetkinliği (YDS/IELTS/TOEFL)', 7],
                      ['experience', '08. Akademik & İdari Deneyim', 3],
                    ] as [keyof MatchWeights, string, number][]
                  ).map(([key, label, docDefault]) => (
                    <div
                      key={key}
                      className="p-4 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#1a2b4a]">{label}</span>
                        <span className="font-mono tabular-nums font-bold text-[#1565c0]">
                          %{weights[key]} (Varsayılan: %{docDefault})
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={0}
                          max={50}
                          value={weights[key]}
                          onChange={(e) =>
                            handleWeightChange(key, Number(e.target.value))
                          }
                          className="flex-1 accent-[#1565c0]"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={weights[key]}
                          onChange={(e) =>
                            handleWeightChange(key, Number(e.target.value))
                          }
                          className="w-16 px-2 py-1 bg-white border border-[#BAE6FD] rounded font-mono tabular-nums text-center"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                  YZ Eşleştirme Motoru 4 Fazlı Gelişim Yol Haritası
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  {[
                    [
                      'Faz 1: Kural Tabanlı 8 Kriter',
                      'Aktif',
                      'Ağırlıklı 8 kriter (%25 Yayın, %20 Uzmanlık, %15 Unvan, %12 Konum, %10 Maaş, %8 Koşul, %7 Dil, %3 Deneyim) deterministik motoru.',
                    ],
                    [
                      'Faz 2: ORCID & YÖKSİS Senkronu',
                      'Planlandı',
                      'Yayın, atıf ve tez danışmanlıklarının ORCID / AVESIS üzerinden otomatik doğrulanması.',
                    ],
                    [
                      'Faz 3: Vektör & Semantik Eşleşme',
                      'Planlandı',
                      'Tez özetleri ve ders izlencelerinin pgvector / TF-IDF semantik benzerlik analizi.',
                    ],
                    [
                      'Faz 4: Kadro Prestij Tahminleme',
                      'Hedef',
                      'Atama sonrası bölümün 3 yıllık Q1 yayın ve akreditasyon etkisini simüle eden model.',
                    ],
                  ].map(([phase, badge, desc]) => (
                    <div
                      key={phase}
                      className="p-4 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg space-y-1.5"
                    >
                      <div className="text-[11px] font-mono font-semibold text-[#15803D]">
                        {badge}
                      </div>
                      <div className="font-bold text-[#1a2b4a]">{phase}</div>
                      <p className="text-[#475569]">{desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              SEKME 5: FİNANS & SÖZLEŞME
             ===================================================================== */}
          {activeTab === 'finance' && (
            <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BAE6FD] pb-4">
                <div>
                  <span className="text-xs text-[#475569]">
                    Bölüm 2: Başarı Ücreti Kuralları (2× Brüt Maaş / Dil Şartlı 2,5× Brüt Maaş)
                  </span>
                  <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                    Finans, Sözleşme ve Başarı Ücreti Tahakkuk Tablosu
                  </h3>
                </div>
                <div className="text-xs font-mono bg-[#f5f7fa] px-3 py-2 rounded-lg border border-[#BAE6FD]">
                  Doküman Örneği: ₺85.000 Brüt × 2,5 (YDS 88) = <strong>₺212.500</strong>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#BAE6FD] bg-[#f5f7fa] text-[#475569]">
                      <th className="py-3 px-4 font-semibold">Sözleşme / Aday</th>
                      <th className="py-3 px-4 font-semibold">Üniversite</th>
                      <th className="py-3 px-4 font-semibold text-right">Aylık Brüt Maaş</th>
                      <th className="py-3 px-4 font-semibold text-center">Dil Çarpanı</th>
                      <th className="py-3 px-4 font-semibold text-right">Başarı Ücreti</th>
                      <th className="py-3 px-4 font-semibold text-right">Tahsilat & PDF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#BAE6FD]">
                    {allComputedMatches.slice(0, 4).map((m) => {
                      const isPaid = paidContracts[m.id];
                      return (
                        <tr key={m.id} className="hover:bg-[#f5f7fa]/60">
                          <td className="py-3 px-4 font-mono font-bold text-[#1a2b4a]">
                            {m.profile.anonymousCode} ({m.profile.title})
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#1a2b4a]">
                              {m.posting.universityName}
                            </div>
                            <div className="text-[#475569]">{m.posting.department}</div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            ₺{m.posting.monthlyBudgetTl.toLocaleString('tr-TR')}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-[#1565c0]">
                            {m.evaluation.financials.successFeeMultiplier}×
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#1a2b4a]">
                            ₺{m.evaluation.financials.placementSuccessFeeTl.toLocaleString('tr-TR')}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              {isPaid ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#15803D]">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Tahsil Edildi
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPaidContracts((prev) => ({
                                      ...prev,
                                      [m.id]: true,
                                    }))
                                  }
                                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1565c0] rounded-lg hover:opacity-90"
                                >
                                  Ödendi İşaretle
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  generateAndDownloadContractPdf(
                                    {
                                      contractNo: `AKD-SZL-2026-${
                                        m.profile.anonymousCode.split('-').pop() ||
                                        '8412'
                                      }`,
                                      signedAt: new Date().toLocaleDateString(
                                        'tr-TR'
                                      ),
                                      agencyName:
                                        'AkademiK İK — Akademik İnsan Kaynakları Platformu',
                                      universityName: m.posting.universityName,
                                      department: m.posting.department,
                                      universityCity: m.posting.city,
                                      candidateAnonymousCode:
                                        m.profile.anonymousCode,
                                      candidateName: `${m.profile.title} (${m.profile.anonymousCode})`,
                                      candidateContact:
                                        'kvkk-onayli@akademik-ik.com.tr',
                                      candidateTitle: m.profile.title,
                                      candidateField: m.profile.field,
                                      candidateLanguageScore:
                                        m.profile.languageScore,
                                      candidateHIndex: m.profile.hIndex,
                                      candidateSciCount:
                                        m.profile.sciPublications,
                                      workMode: m.posting.workMode,
                                      monthlyGrossSalaryTl:
                                        m.posting.monthlyBudgetTl,
                                      multiplier:
                                        m.evaluation.financials
                                          .successFeeMultiplier,
                                      successFeeTl:
                                        m.evaluation.financials
                                          .placementSuccessFeeTl,
                                      weeklyHours:
                                        m.posting.guaranteedOnlineHours,
                                      semesterWeeks: 16,
                                      guaranteedHours:
                                        m.evaluation.financials
                                          .guaranteedHoursFormulaResult,
                                      hourlyRateTl: m.posting.hourlyRateTl,
                                      guaranteedOnlinePaymentTl:
                                        m.evaluation.financials
                                          .guaranteedLecturePaymentTl,
                                      matchScore: m.evaluation.totalScore,
                                      signatureHash:
                                        '9F86D081884C7D659A2FEAA0C55AD015A3BF4F1B2B0B822CD15D6C15B0F00A08',
                                    },
                                    true
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE]"
                                title="Başarı ücreti, taraflar ve şartları içeren PDF sözleşmeyi indir"
                              >
                                <Download className="w-3.5 h-3.5" />
                                PDF İndir
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {matchRequests.map((req) => {
                      const isPaid =
                        paidContracts[req.id] || req.status === 'contracted';
                      return (
                        <tr key={req.id} className="bg-amber-50/30">
                          <td className="py-3 px-4 font-mono font-bold text-[#1a2b4a]">
                            {req.anonymousCode}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#1a2b4a]">
                              {req.universityName}
                            </div>
                            <div className="text-[#475569]">{req.positionTitle}</div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            Canlı Sözleşme
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-[#1565c0]">
                            2,5×
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#1a2b4a]">
                            ₺{req.successFeeTl.toLocaleString('tr-TR')}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              {isPaid ? (
                                <span className="font-semibold text-[#15803D]">
                                  Ödendi / Sözleşmeli
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPaidContracts((prev) => ({
                                      ...prev,
                                      [req.id]: true,
                                    }));
                                    onMarkContractPaid(req);
                                  }}
                                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-lg"
                                >
                                  Ödendi İşaretle
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  generateAndDownloadContractPdf(
                                    {
                                      contractNo: `AKD-SZL-2026-${
                                        req.anonymousCode.split('-').pop() ||
                                        '9001'
                                      }`,
                                      signedAt: new Date().toLocaleDateString(
                                        'tr-TR'
                                      ),
                                      agencyName:
                                        'AkademiK İK — Akademik İnsan Kaynakları Platformu',
                                      universityName: req.universityName,
                                      department: req.positionTitle,
                                      universityCity: 'İstanbul / Ankara',
                                      candidateAnonymousCode: req.anonymousCode,
                                      candidateName:
                                        req.revealedName ||
                                        `KVKK Onaylı Aday (${req.anonymousCode})`,
                                      candidateContact:
                                        req.revealedContact ||
                                        'kvkk-onayli@akademik-ik.com.tr',
                                      candidateTitle:
                                        req.positionTitle.split('·')[0]?.trim() ||
                                        'Doç. Dr.',
                                      candidateField:
                                        req.positionTitle.split('·')[1]?.trim() ||
                                        'Mühendislik ve Teknoloji',
                                      candidateLanguageScore: 90,
                                      candidateHIndex: 18,
                                      candidateSciCount: 25,
                                      workMode: 'Tam Zamanlı / Hibrit',
                                      monthlyGrossSalaryTl: Math.round(
                                        req.successFeeTl / 2.5
                                      ),
                                      multiplier: 2.5,
                                      successFeeTl: req.successFeeTl,
                                      weeklyHours: 3,
                                      semesterWeeks: 16,
                                      guaranteedHours: 16,
                                      hourlyRateTl: 3200,
                                      guaranteedOnlinePaymentTl:
                                        req.guaranteedOnlineTotalTl || 51200,
                                      matchScore: req.matchScore,
                                      signatureHash:
                                        'E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855',
                                    },
                                    true
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE]"
                              >
                                <Download className="w-3.5 h-3.5" />
                                PDF İndir
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =====================================================================
              SEKME 6: ONLINE DERS MODÜLÜ
             ===================================================================== */}
          {activeTab === 'online_courses' && (
            <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BAE6FD] pb-4">
                <div>
                  <span className="text-xs text-[#475569]">
                    Bölüm 6: Yurt Dışı Üniversitelere Online Ders Eşleştirme
                  </span>
                  <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                    Uluslararası Online Ders Pozisyonları ve Garanti Saat Hesabı
                  </h3>
                </div>
                <div className="text-xs font-mono bg-[#1565c0] text-[#E0F2FE] px-3.5 py-2 rounded-lg">
                  Garanti Saat = (Haftalık Saat × Dönem Haftası) ÷ 3
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#BAE6FD] bg-[#f5f7fa] text-[#475569]">
                      <th className="py-3 px-4 font-semibold">Ülke</th>
                      <th className="py-3 px-4 font-semibold">Üniversite & Alan</th>
                      <th className="py-3 px-4 font-semibold">Aylık Ücret</th>
                      <th className="py-3 px-4 font-semibold">Dil Şartı</th>
                      <th className="py-3 px-4 font-semibold text-center">Çarpan</th>
                      <th className="py-3 px-4 font-semibold text-right">
                        Garanti Saat (÷ 3 Formülü)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#BAE6FD]">
                    {INTERNATIONAL_ONLINE_POSITIONS.map((pos) => (
                      <tr key={pos.id} className="hover:bg-[#f5f7fa]/60">
                        <td className="py-3 px-4 font-semibold text-[#1a2b4a]">
                          [{pos.countryCode}] {pos.countryName}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#1a2b4a]">{pos.university}</div>
                          <div className="text-[#475569]">
                            {pos.field} — {pos.courseTitle}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums font-bold text-[#15803D]">
                          {pos.monthlyCompensation}
                        </td>
                        <td className="py-3 px-4">{pos.languageRequirement}</td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-[#1565c0]">
                          {pos.multiplier}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#1a2b4a]">
                          ({pos.weeklyHours} sa × {pos.semesterWeeks} hf) ÷ 3 ={' '}
                          <strong>{pos.guaranteedHours} Saat</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =====================================================================
              SEKME 7: AKTİVİTE LOGLARI
             ===================================================================== */}
          {activeTab === 'logs' && (
            <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
              <div className="border-b border-[#BAE6FD] pb-3">
                <span className="text-xs text-[#475569]">KVKK & Sistem Denetim İzi</span>
                <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                  Aktivite Logları
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#BAE6FD] bg-[#f5f7fa] text-[#475569]">
                      <th className="py-3 px-4 font-semibold">Zaman</th>
                      <th className="py-3 px-4 font-semibold">Kullanıcı / Kod</th>
                      <th className="py-3 px-4 font-semibold">Rol</th>
                      <th className="py-3 px-4 font-semibold">İşlem</th>
                      <th className="py-3 px-4 font-semibold text-right">Durum</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#BAE6FD]">
                    {activityLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-3 px-4 font-mono text-[#475569]">
                          {log.timestamp}
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold text-[#1a2b4a]">
                          {log.actor}
                        </td>
                        <td className="py-3 px-4">{log.role}</td>
                        <td className="py-3 px-4 text-[#1a2b4a]">{log.action}</td>
                        <td className="py-3 px-4 text-right font-semibold text-[#15803D]">
                          {log.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =====================================================================
              SEKME 8: PERFORMANS İSTATİSTİKLERİ & KADRO PRESTİJ ENDEKSİ
             ===================================================================== */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="bg-[#1565c0] text-white rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-[#E0F2FE]">
                    BÖLÜM 8 & 9 · KURUMSAL PERFORMANS İSTATİSTİKLERİ VE SLA ANALİTİK MERKEZİ
                  </div>
                  <h3 className="text-xl font-bold text-white font-display">
                    Platform Performans İstatistikleri, Dönüşüm Hunisi ve Algoritma İsabet Raporu
                  </h3>
                  <p className="text-xs text-slate-300">
                    Dönem: <strong className="text-[#E0F2FE]">{dateRangeLabel}</strong> · Tüm
                    atama hızı (Time-to-Fill), KVKK SLA, 2×/2,5× gelir dönüşümü ve 8 kriter
                    korelasyon metrikleri canlı hesaplanmaktadır.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportPerformanceCsv}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE] shrink-0"
                >
                  <Download className="w-4 h-4" />
                  Excel / CSV Performans Raporu İndir
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    label: 'Ortalama Kadro Kapanış Süresi (Time-to-Fill)',
                    value: '18,4 Gün',
                    target: 'Sektör Ortalaması: 68 Gün',
                    badge: '%72,9 Daha Hızlı',
                    tone: 'text-[#15803D] bg-emerald-50 border-emerald-200',
                  },
                  {
                    label: '8 Kriter YZ Eşleşme İsabeti (Precision@3)',
                    value: '%94,2',
                    target: 'Kalibrasyon Hedefi: %90,0',
                    badge: '+4,2 Puan Sapma Üstü',
                    tone: 'text-[#1565c0] bg-emerald-50 border-emerald-200',
                  },
                  {
                    label: 'KVKK Kimlik Açma SLA Yanıt Süresi',
                    value: '3,8 Saat',
                    target: 'Yasal & İç SLA Limiti: < 12 Saat',
                    badge: '%99,4 SLA Uyumu',
                    tone: 'text-indigo-700 bg-indigo-50 border-indigo-200',
                  },
                  {
                    label: 'Açık Rıza → Dijital Sözleşme Dönüşümü',
                    value: '%70,5',
                    target: '176 KVKK Onayı → 124 İmzalı Sözleşme',
                    badge: '+11,8% Çeyreklik Artış',
                    tone: 'text-[#15803D] bg-emerald-50 border-emerald-200',
                  },
                  {
                    label: 'İlk 90 Gün Kadroda Kalma (Retention)',
                    value: '%98,4',
                    target: 'İŞKUR 90 Gün Ücretsiz Yedek Aday Garantisi',
                    badge: 'Sadece %1,6 Değişim',
                    tone: 'text-amber-800 bg-amber-50 border-amber-200',
                  },
                  {
                    label: 'Ortalama Tahakkuk Eden Başarı Ücreti',
                    value: '₺212.500',
                    target: '2,5× Dil Şartlı Kadro Payı: %68,0',
                    badge: 'Tahsilat Oranı: %97,8',
                    tone: 'text-[#1a2b4a] bg-[#f5f7fa] border-[#00acc1]',
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white border border-[#BAE6FD] rounded-xl p-5 space-y-2.5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-medium text-[#475569]">
                        {kpi.label}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded border shrink-0 ${kpi.tone}`}
                      >
                        {kpi.badge}
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a]">
                      {kpi.value}
                    </div>
                    <div className="text-[11px] text-[#475569] font-mono">
                      {kpi.target}
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BAE6FD] pb-4">
                  <div>
                    <span className="text-xs text-[#475569]">
                      Uçtan Uca Süreç Verimliliği ve Aşama Kayıp (Drop-off) Analizi
                    </span>
                    <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                      5 Aşamalı Akademik İstihdam ve KVKK Dönüşüm Hunisi (Funnel Analytics)
                    </h4>
                  </div>
                  <span className="text-xs font-mono text-[#15803D] font-bold">
                    Genel Havuz → Atama Net Dönüşüm: %16,1 (768 Aday → 124 Atama)
                  </span>
                </div>

                <div className="space-y-3.5">
                  {PLACEMENT_FUNNEL_STAGES.map((f, idx) => {
                    const widthPct = Math.max(
                      18,
                      Math.round((f.count / PLACEMENT_FUNNEL_STAGES[0].count) * 100)
                    );
                    return (
                      <div
                        key={f.stage}
                        className="p-4 bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl space-y-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#1a2b4a]">
                              {f.stage}
                            </span>
                            <span className="text-[#475569] hidden sm:inline">
                              — {f.desc}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 font-mono tabular-nums">
                            <span className="text-[#475569]">
                              Süre: <strong>{f.avgTime}</strong>
                            </span>
                            {idx > 0 && (
                              <span className="text-[#15803D] font-bold">
                                Aşama Geçişi: %{f.conversionPct}
                              </span>
                            )}
                            <span className="text-sm font-bold text-[#1a2b4a]">
                              {f.count} Kayıt
                            </span>
                          </div>
                        </div>

                        <div className="w-full h-3 bg-white border border-[#BAE6FD] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${widthPct}%`,
                              backgroundColor: f.color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BAE6FD] pb-4">
                  <div>
                    <span className="text-xs text-[#475569]">
                      Bölüm 5 Algoritma Kalibrasyon Telemetrisi
                    </span>
                    <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                      8 Kriterli YZ Eşleştirme Motoru Performans ve Atama Korelasyon Matrisi
                    </h4>
                  </div>
                  <span className="text-xs font-mono bg-[#1565c0] text-[#E0F2FE] px-3 py-1.5 rounded-lg">
                    Ortalama Sorgu Yanıt Süresi: 6,9 ms / Eşleşme
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#BAE6FD] bg-[#f5f7fa] text-[#475569]">
                        <th className="py-3 px-4 font-semibold">Kod & Kriter Adı</th>
                        <th className="py-3 px-4 font-semibold text-center">Doküman Ağırlığı</th>
                        <th className="py-3 px-4 font-semibold text-right">Havuz Ort. Skoru</th>
                        <th className="py-3 px-4 font-semibold text-right">
                          Atama Korelasyonu (r)
                        </th>
                        <th className="py-3 px-4 font-semibold text-right">
                          Eleme / Darboğaz Payı
                        </th>
                        <th className="py-3 px-4 font-semibold text-right">Hesaplama Süresi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#BAE6FD]">
                      {EIGHT_CRITERIA_ANALYTICS.map((row) => (
                        <tr key={row.code} className="hover:bg-[#f5f7fa]/60">
                          <td className="py-3 px-4">
                            <span className="font-mono font-bold text-[#1565c0] mr-2">
                              {row.code}
                            </span>
                            <span className="font-semibold text-[#1a2b4a]">
                              {row.name}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-[#1565c0]">
                            %{row.defaultWeight}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {row.avgCandidateScore} / 100
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#15803D]">
                            r = {row.hireCorrelation.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-[#1a2b4a]">
                            %{row.rejectionImpactPct}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-[#475569]">
                            {row.latencyMs} ms
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BAE6FD] pb-4">
                  <div>
                    <span className="text-xs text-[#475569]">
                      Bölüm / Disiplin Bazlı Atama Hızı, Dil Çarpanı ve Başarı Ücreti Analizi
                    </span>
                    <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                      Fakülte & Bilim Alanı Performans Kıyaslama Tablosu
                    </h4>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#BAE6FD] bg-[#f5f7fa] text-[#475569]">
                        <th className="py-3 px-4 font-semibold">Fakülte / Bilim Alanı</th>
                        <th className="py-3 px-4 font-semibold text-right">Açık Kadro</th>
                        <th className="py-3 px-4 font-semibold text-right">Aktif Aday</th>
                        <th className="py-3 px-4 font-semibold text-right">Ort. YZ Uyum</th>
                        <th className="py-3 px-4 font-semibold text-right">
                          Atama Süresi (Gün)
                        </th>
                        <th className="py-3 px-4 font-semibold text-right">2,5× Dil Payı</th>
                        <th className="py-3 px-4 font-semibold text-right">
                          Başarı Ücreti Hacmi
                        </th>
                        <th className="py-3 px-4 font-semibold text-right">90 Gün Kalıcılık</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#BAE6FD]">
                      {FACULTY_PERFORMANCE_BENCHMARKS.map((f) => (
                        <tr key={f.faculty} className="hover:bg-[#f5f7fa]/60">
                          <td className="py-3 px-4 font-bold text-[#1a2b4a]">
                            {f.faculty}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {f.openJobs}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {f.activeCandidates}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#1565c0]">
                            %{f.avgMatchScore}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {f.avgTimeToFillDays} Gün
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-[#1565c0] font-bold">
                            %{f.mult25SharePct}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#1a2b4a]">
                            ₺{f.totalFeeRevenueTl.toLocaleString('tr-TR')}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#15803D]">
                            %{f.retention90DayPct}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                  Kadro Prestij Endeksi Tablosu (Bölüm 8 & 9)
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#BAE6FD] bg-[#f5f7fa] text-[#475569]">
                        <th className="py-2.5 px-4 font-semibold">Anonim Kod</th>
                        <th className="py-2.5 px-4 font-semibold">Unvan & Alan</th>
                        <th className="py-2.5 px-4 font-semibold text-right">SCI/Q1 Yayın</th>
                        <th className="py-2.5 px-4 font-semibold text-right">H-İndeksi</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Dil Puanı</th>
                        <th className="py-2.5 px-4 font-semibold text-right">
                          Kadro Prestij Endeksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#BAE6FD]">
                      {profiles.map((p) => {
                        const prestigeScore = Math.min(
                          100,
                          Math.round(
                            p.hIndex * 1.4 +
                              p.sciPublications * 0.8 +
                              p.languageScore * 0.3
                          )
                        );
                        return (
                          <tr key={p.id}>
                            <td className="py-2.5 px-4 font-mono font-bold text-[#1a2b4a]">
                              {p.anonymousCode}
                            </td>
                            <td className="py-2.5 px-4">
                              {p.title} · {p.field}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                              {p.sciPublications}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                              {p.hIndex}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                              {p.languageScore}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-[#15803D]">
                              {prestigeScore} / 100
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              SEKME 9: İÇERİK & REKLAM
             ===================================================================== */}
          {activeTab === 'content' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                  Anlaşmalı Üniversite Vitrin Şeridi Yönetimi
                </h4>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Yeni üniversite adı ekle..."
                    value={newUniName}
                    onChange={(e) => setNewUniName(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newUniName.trim()) {
                        onAddPartnerUniversity(newUniName.trim());
                        setNewUniName('');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-white bg-[#1565c0] rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Ekle
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {partnerUniversities.map((u) => (
                    <div
                      key={u}
                      className="inline-flex items-center gap-2 px-3 py-1.5 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                    >
                      <span>{u}</span>
                      <button
                        type="button"
                        onClick={() => onRemovePartnerUniversity(u)}
                        className="text-[#C0392B] hover:opacity-80"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                  <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                    Sempozyum İlanı Ekle / Kaldır
                  </h4>
                  <div className="space-y-2 text-xs">
                    <input
                      type="text"
                      placeholder="Sempozyum başlığı..."
                      value={newSymTitle}
                      onChange={(e) => setNewSymTitle(e.target.value)}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Düzenleyen kurum..."
                        value={newSymOrg}
                        onChange={(e) => setNewSymOrg(e.target.value)}
                        className="px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                      <input
                        type="text"
                        placeholder="Tarih..."
                        value={newSymDate}
                        onChange={(e) => setNewSymDate(e.target.value)}
                        className="px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (newSymTitle.trim()) {
                          onAddSymposium({
                            id: `sym_${Date.now()}`,
                            title: newSymTitle.trim(),
                            organizer:
                              newSymOrg.trim() || 'Üniversite Kongre Merkezi',
                            date: newSymDate,
                            city: newSymCity,
                          });
                          setNewSymTitle('');
                          setNewSymOrg('');
                        }
                      }}
                      className="w-full py-2 font-semibold text-white bg-[#1565c0] rounded-lg"
                    >
                      Sempozyum Ekle
                    </button>
                  </div>

                  <div className="divide-y divide-[#BAE6FD] text-xs">
                    {symposiums.map((s) => (
                      <div
                        key={s.id}
                        className="py-2.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold text-[#1a2b4a]">
                            {s.title}
                          </div>
                          <div className="text-[#475569]">
                            {s.organizer} · {s.date}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveSymposium(s.id)}
                          className="text-[#C0392B]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                  <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                    Akademik Dergi Vitrini Ekle / Kaldır
                  </h4>
                  <div className="space-y-2 text-xs">
                    <input
                      type="text"
                      placeholder="Dergi adı..."
                      value={newJrTitle}
                      onChange={(e) => setNewJrTitle(e.target.value)}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="İndeks (SCI / Q1)..."
                        value={newJrIndex}
                        onChange={(e) => setNewJrIndex(e.target.value)}
                        className="px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                      <input
                        type="text"
                        placeholder="Son gönderim..."
                        value={newJrDeadline}
                        onChange={(e) => setNewJrDeadline(e.target.value)}
                        className="px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (newJrTitle.trim()) {
                          onAddJournal({
                            id: `jr_${Date.now()}`,
                            title: newJrTitle.trim(),
                            indexInfo: newJrIndex,
                            issue: newJrIssue,
                            callDeadline: newJrDeadline,
                          });
                          setNewJrTitle('');
                        }
                      }}
                      className="w-full py-2 font-semibold text-white bg-[#1565c0] rounded-lg"
                    >
                      Dergi Çağrısı Ekle
                    </button>
                  </div>

                  <div className="divide-y divide-[#BAE6FD] text-xs">
                    {journals.map((j) => (
                      <div
                        key={j.id}
                        className="py-2.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold text-[#1a2b4a]">
                            {j.title}
                          </div>
                          <div className="text-[#475569]">
                            {j.indexInfo} · Son: {j.callDeadline}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveJournal(j.id)}
                          className="text-[#C0392B]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              SEKME 10: SİSTEM AYARLARI & 8 SPRİNT PLANI
             ===================================================================== */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                  Sistem Ayarları (Platform, Token, YZ Tarama Saati & KVKK)
                </h4>

                {settingsSavedBanner && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-[#15803D] text-xs rounded-lg font-semibold">
                    Sistem ayarları güncellendi.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      Platform Kurumsal Adı
                    </label>
                    <input
                      type="text"
                      value={sysPlatformName}
                      onChange={(e) => setSysPlatformName(e.target.value)}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      Menajerlik İletişim E-Postası
                    </label>
                    <input
                      type="text"
                      value={sysEmail}
                      onChange={(e) => setSysEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      Oturum / JWT Token Süresi (Saat)
                    </label>
                    <input
                      type="number"
                      value={sysTokenHours}
                      onChange={(e) => setSysTokenHours(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      YZ Otomatik Havuz Tarama Saati
                    </label>
                    <input
                      type="text"
                      value={sysScanCron}
                      onChange={(e) => setSysScanCron(e.target.value)}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-[#1a2b4a] mb-1">
                      KVKK Veri Sorumlusu İletişim Adresi
                    </label>
                    <input
                      type="text"
                      value={sysKvkkContact}
                      onChange={(e) => setSysKvkkContact(e.target.value)}
                      className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSettingsSavedBanner(true)}
                    className="px-5 py-2 text-xs font-semibold text-white bg-[#1565c0] rounded-lg"
                  >
                    Ayarları Kaydet
                  </button>
                </div>
              </div>

              <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                  Bölüm 11: 14 Haftalık (8 Sprint) Proje Geliştirme Takvimi
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  {[
                    ['Sprint 1 (Hf 1-2)', 'Temel Mimari, KVKK Kısmi Havuz & Auth'],
                    ['Sprint 2 (Hf 3-4)', 'Akademisyen 8 Sekmeli CV & Yayın Modülü'],
                    ['Sprint 3 (Hf 5-6)', 'Üniversite 7 Sekmeli İK & Talep Modülü'],
                    ['Sprint 4 (Hf 7-8)', '8 Kriterli YZ Eşleştirme Motoru & Radar'],
                    ['Sprint 5 (Hf 9-10)', 'Yurt Dışı Online Ders & ÷3 Garanti Saat'],
                    ['Sprint 6 (Hf 11)', '2x / 2,5x Başarı Ücreti & Dijital Sözleşme'],
                    ['Sprint 7 (Hf 12-13)', '10 Sekmeli Admin Konsolu & Kadro Endeksi'],
                    ['Sprint 8 (Hf 14)', 'Flutter Mobil, Güvenlik Testi & Canlıya Geçiş'],
                  ].map(([sp, desc]) => (
                    <div
                      key={sp}
                      className="p-3.5 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg space-y-1"
                    >
                      <div className="font-mono font-bold text-[#1565c0]">
                        {sp}
                      </div>
                      <div className="text-[#1a2b4a]">{desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
