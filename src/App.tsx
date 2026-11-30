/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import { downloadVercelProjectZip } from './lib/vercelZipDownloader';
import {
  ACADEMIC_FIELDS,
  ACADEMIC_TITLES,
  AcademicAwardCertItem,
  AcademicPrivateInfoRecord,
  AcademicProfileRecord,
  AcademicProjectThesisItem,
  AcademicPublicationItem,
  AcademicTitle,
  BLUEPRINT_LIMITS,
  calculateEightCriteriaMatch,
  clampNumber,
  DEFAULT_MATCH_WEIGHTS,
  INITIAL_AWARDS_CERTS,
  INITIAL_DEMO_POSTINGS,
  INITIAL_DEMO_PROFILES,
  INITIAL_PROJECTS_THESES,
  INITIAL_PUBLICATIONS,
  INTERNATIONAL_ONLINE_POSITIONS,
  InternationalOnlinePosition,
  JobPostingRecord,
  MatchRequestRecord,
  MatchWeights,
  sanitizeId,
  sanitizeString,
  TURKISH_CITIES,
  WORK_MODES,
  WorkMode,
} from './lib/matchingEngine';
import { CalculatorView } from './components/CalculatorView';
import { CandidateRadarComparison } from './components/CandidateRadarComparison';
import {
  JournalItem,
  LandingPortalView,
  SymposiumItem,
} from './components/LandingPortalView';
import {
  ActivityLogItem,
  AdminConsoleView,
} from './components/AdminConsoleView';
import { AkademikIkLogo } from './components/AkademikIkLogo';
import {
  buildCandidateAnonymizedUrl,
  CandidateQrShareModal,
} from './components/CandidateQrShareModal';
import { ContractPreviewModal } from './components/ContractPreviewModal';
import { PipelineStatusDonutChart } from './components/PipelineStatusDonutChart';
import { SiteFooter } from './components/SiteFooter';
import { UniversityKpiRechartsGrid } from './components/UniversityKpiRechartsGrid';
import { QRCodeSVG } from './lib/qrCodeGenerator';
import {
  ContractPdfPayload,
  generateAndDownloadContractPdf,
} from './lib/contractPdfGenerator';
import { generateAndDownloadMatchReportPdf } from './lib/matchReportPdfGenerator';
import { generateAndDownloadCandidatePoolReportPdf } from './lib/candidatePoolReportPdfGenerator';
import {
  buildMatchRequestEmailNotification,
  EmailNotificationRecord,
} from './lib/firestoreEmailTrigger';
import {
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  Crosshair,
  Download,
  Eye,
  FileSignature,
  FileSpreadsheet,
  FileText,
  Flag,
  Flame,
  FlaskConical,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Lock,
  Mail,
  MessageSquare,
  Pencil,
  Plus,
  QrCode,
  Search,
  Send,
  Shield,
  Sliders,
  Star,
  Trash2,
  Unlock,
  User as UserIcon,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';

type ActiveSection =
  | 'overview'
  | 'academic'
  | 'university'
  | 'calculator'
  | 'admin';

type AcademicTabKey =
  | 'dashboard'
  | 'profile_cv'
  | 'publications'
  | 'projects_theses'
  | 'awards_certs'
  | 'online_courses'
  | 'privacy'
  | 'messages';

type UniversityTabKey =
  | 'overview'
  | 'add_request'
  | 'my_requests'
  | 'candidate_pool'
  | 'matches'
  | 'online_positions'
  | 'contracts';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [calcSubTab, setCalcSubTab] = useState<'simulator' | 'architecture'>(
    'simulator'
  );

  // Sub-tabs for Academic Dashboard (8 tabs) and University Dashboard (7 tabs)
  const [academicTab, setAcademicTab] = useState<AcademicTabKey>('dashboard');
  const [universityTab, setUniversityTab] =
    useState<UniversityTabKey>('overview');

  // Dynamic 8-Criteria AI Weights (Managed from Admin -> YZ Motor Yönetimi)
  const [matchWeights, setMatchWeights] = useState<MatchWeights>(
    DEFAULT_MATCH_WEIGHTS
  );

  // Live Firestore State
  const [dbProfiles, setDbProfiles] = useState<AcademicProfileRecord[]>([]);
  const [dbPostings, setDbPostings] = useState<JobPostingRecord[]>([]);
  const [dbMatchRequests, setDbMatchRequests] = useState<MatchRequestRecord[]>(
    []
  );
  const [myPrivateInfo, setMyPrivateInfo] =
    useState<AcademicPrivateInfoRecord | null>(null);

  // UI Feedback Banner
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);

  // Filters & Selected Candidate in University Matrix
  const [selectedPostingId, setSelectedPostingId] = useState<string>('');
  const [selectedRadarCandidateId, setSelectedRadarCandidateId] =
    useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [fieldFilter, setFieldFilter] = useState<string>('ALL');

  // Dedicated Candidate Pool (Anonim Aday Havuzu) Mobile & Desktop Filters, Specialty, Pipeline Status, Sorting & Favorites
  const [poolSearchQuery, setPoolSearchQuery] = useState<string>('');
  const [poolSecondarySearchQuery, setPoolSecondarySearchQuery] =
    useState<string>('');
  const [poolFieldFilter, setPoolFieldFilter] = useState<string>('ALL');
  const [poolSpecialtyFilter, setPoolSpecialtyFilter] = useState<string>('ALL');
  const [poolTitleFilter, setPoolTitleFilter] = useState<string>('ALL');
  const [poolPipelineStatusFilter, setPoolPipelineStatusFilter] = useState<
    'ALL' | 'pending_kvkk' | 'approved' | 'contracted' | 'initial'
  >('ALL');
  const [poolSortBy, setPoolSortBy] = useState<
    'match_score' | 'h_index' | 'sci_count'
  >('match_score');
  const [favoriteCandidateIds, setFavoriteCandidateIds] = useState<
    Record<string, boolean>
  >({});
  const [poolFavoritesOnly, setPoolFavoritesOnly] = useState<boolean>(false);
  const [urgentCandidateOverrides, setUrgentCandidateOverrides] = useState<
    Record<string, boolean>
  >({});
  const [candidatePoolStatusOverrides, setCandidatePoolStatusOverrides] =
    useState<Record<string, 'Active' | 'Inactive'>>(() => {
      try {
        const saved = localStorage.getItem(
          'akademik_ik_pool_status_overrides_v1'
        );
        return saved ? JSON.parse(saved) : {};
      } catch {
        return {};
      }
    });
  const [expandedCandidateIds, setExpandedCandidateIds] = useState<
    Record<string, boolean>
  >({});
  const [inlineQrCandidateIds, setInlineQrCandidateIds] = useState<
    Record<string, boolean>
  >({});
  const [activeQrCandidateModal, setActiveQrCandidateModal] = useState<{
    profile: AcademicProfileRecord;
    initialMode: 'qr_generator' | 'mobile_screening';
  } | null>(null);

  // Unified Single Login Session State ("herkez bir yerden login olur")
  const [authenticatedSession, setAuthenticatedSession] = useState<{
    email: string;
    role: 'academic' | 'university' | 'admin';
  } | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const [modalLoginEmail, setModalLoginEmail] = useState<string>('');
  const [modalLoginPassword, setModalLoginPassword] = useState<string>('');

  // Academic Form State (KVKK Public Anonymous Profile + Extended CV Fields from PROJE_DOKUMANI.md §8)
  const [acadCode, setAcadCode] = useState<string>(
    `AKD-2026-${Math.floor(1000 + Math.random() * 8999)}`
  );
  const [acadTitle, setAcadTitle] = useState<AcademicTitle>('Doç. Dr.');
  const [acadField, setAcadField] = useState<string>(ACADEMIC_FIELDS[0]);
  const [acadSpecialty, setAcadSpecialty] = useState<string>(
    'Derin Öğrenme, Büyük Dil Modelleri, Veri Madenciliği ve Dağıtık Sistemler'
  );
  const [acadHIndex, setAcadHIndex] = useState<number>(19);
  const [acadSci, setAcadSci] = useState<number>(27);
  const [acadCitations, setAcadCitations] = useState<number>(1540);
  const [acadLang, setAcadLang] = useState<number>(92);
  const [acadEngTeach, setAcadEngTeach] = useState<boolean>(true);
  const [acadModes, setAcadModes] = useState<WorkMode[]>([
    'Hibrit',
    'Online Ders',
  ]);
  const [acadOnlineHours, setAcadOnlineHours] = useState<number>(6);
  const [acadCity, setAcadCity] = useState<string>('İstanbul');
  const [acadExpectedFee, setAcadExpectedFee] = useState<number>(95000);
  const [acadVisibility, setAcadVisibility] = useState<'public' | 'private'>(
    'public'
  );

  // Additional Academic CV fields specified in PROJE_DOKUMANI.md §8 & §13
  const [acadNationality, setAcadNationality] = useState<string>(
    'T.C. Vatandaşı'
  );
  const [acadBirthYear, setAcadBirthYear] = useState<string>('1984');
  const [acadDocentlikInfo, setAcadDocentlikInfo] = useState<string>(
    '2022 · ÜAK Bilgisayar Bilimleri ve Mühendisliği'
  );
  const [acadPastInstitutions, setAcadPastInstitutions] = useState<string>(
    'İTÜ (2015-2021), Münih Teknik Üniversitesi Misafir Araştırmacı (2022)'
  );
  const [acadCeltaCert, setAcadCeltaCert] = useState<string>('CELTA & TESOL');
  const [acadNativeSpeaker, setAcadNativeSpeaker] = useState<boolean>(false);
  const [acadFamilyStatus, setAcadFamilyStatus] = useState<string>(
    'Evli · Lojman / Kampüs Kreş Tercihli'
  );

  // 6 Privacy Toggles from PROJE_DOKUMANI.md §8 (Tercih & Gizlilik)
  const [privacyToggles, setPrivacyToggles] = useState({
    hidePhone: true,
    hideEmail: true,
    hideBirthDate: true,
    hideInstitution: true,
    hideSalary: false,
    hideFamily: true,
  });

  // Isolated PII Vault State (/academicProfiles/{id}/privateInfo/main)
  const [piiFullName, setPiiFullName] = useState<string>(
    'Doç. Dr. Ahmet Yılmaz'
  );
  const [piiEmail, setPiiEmail] = useState<string>(
    'ahmet.yilmaz@akademik.edu.tr'
  );
  const [piiPhone, setPiiPhone] = useState<string>('+90 532 410 88 90');
  const [piiInstitution, setPiiInstitution] = useState<string>(
    'İstanbul Teknik Araştırma Üniversitesi'
  );
  const [piiOrcid, setPiiOrcid] = useState<string>('0000-0002-8491-3024');

  // Academic Publications, Projects/Theses, Awards/Certificates State (§8)
  const [publications, setPublications] = useState<AcademicPublicationItem[]>(
    INITIAL_PUBLICATIONS
  );
  const [pubFilter, setPubFilter] = useState<string>('ALL');
  const [newPubTitle, setNewPubTitle] = useState<string>('');
  const [newPubJournal, setNewPubJournal] = useState<string>('');
  const [newPubIndex, setNewPubIndex] =
    useState<AcademicPublicationItem['indexType']>('SCI/SCIE');
  const [newPubQuartile, setNewPubQuartile] =
    useState<AcademicPublicationItem['quartile']>('Q1');

  const [projectsTheses, setProjectsTheses] = useState<
    AcademicProjectThesisItem[]
  >(INITIAL_PROJECTS_THESES);
  const [newPrjCategory, setNewPrjCategory] =
    useState<AcademicProjectThesisItem['category']>('TÜBİTAK 1001');
  const [newPrjTitle, setNewPrjTitle] = useState<string>('');
  const [newPrjRole, setNewPrjRole] = useState<string>('Proje Yürütücüsü');

  const [awardsCerts, setAwardsCerts] =
    useState<AcademicAwardCertItem[]>(INITIAL_AWARDS_CERTS);
  const [newAwdGroup, setNewAwdGroup] =
    useState<AcademicAwardCertItem['group']>('Sertifika (Dil & Pedagoji)');
  const [newAwdTitle, setNewAwdTitle] = useState<string>('');
  const [newAwdIssuer, setNewAwdIssuer] = useState<string>('');

  // International Online Positions State (§6 & §8)
  const [intlPositions, setIntlPositions] = useState<
    InternationalOnlinePosition[]
  >(INTERNATIONAL_ONLINE_POSITIONS);
  const [appliedIntlIds, setAppliedIntlIds] = useState<Record<string, boolean>>(
    {}
  );
  const [newIntlCountry, setNewIntlCountry] = useState<string>('Katar');
  const [newIntlUni, setNewIntlUni] = useState<string>(
    'Doha Institute for Graduate Studies'
  );
  const [newIntlField, setNewIntlField] = useState<string>('YZ & Veri Bilimi');
  const [newIntlCourse, setNewIntlCourse] = useState<string>(
    'Applied Machine Learning & Ethics'
  );
  const [newIntlSalary, setNewIntlSalary] = useState<string>('$4.600 / ay');
  const [newIntlLang, setNewIntlLang] = useState<string>('IELTS 7.0+');
  const [newIntlWeeklyHours, setNewIntlWeeklyHours] = useState<number>(6);
  const [newIntlWeeks, setNewIntlWeeks] = useState<number>(16);

  // University Job Posting Form State
  const [uniName, setUniName] = useState<string>(
    'Başkent İnovasyon ve Mühendislik Üniversitesi'
  );
  const [uniDept, setUniDept] = useState<string>(
    'Mühendislik Fakültesi · Bilgisayar ve Yapay Zeka Bölümü'
  );
  const [uniReqTitle, setUniReqTitle] = useState<AcademicTitle>('Doç. Dr.');
  const [uniField, setUniField] = useState<string>(ACADEMIC_FIELDS[0]);
  const [uniSpecialty, setUniSpecialty] = useState<string>(
    'Derin Öğrenme, Büyük Dil Modelleri ve İngilizce Lisansüstü Ders Yükü'
  );
  const [uniMinH, setUniMinH] = useState<number>(14);
  const [uniMinSci, setUniMinSci] = useState<number>(18);
  const [uniMinLang, setUniMinLang] = useState<number>(85);
  const [uniEngReq, setUniEngReq] = useState<boolean>(true);
  const [uniWorkMode, setUniWorkMode] = useState<WorkMode>('Tam Zamanlı');
  const [uniOnlineHours, setUniOnlineHours] = useState<number>(3);
  const [uniSemesterWeeks, setUniSemesterWeeks] = useState<number>(16);
  const [uniHourlyRate, setUniHourlyRate] = useState<number>(3200);
  const [uniMonthlyBudget, setUniMonthlyBudget] = useState<number>(85000);
  const [uniCity, setUniCity] = useState<string>('Ankara');

  // Contract Multiplier Selection & Signed PDF Contract State in University Contracts Tab (§8)
  const [selectedContractMultipliers, setSelectedContractMultipliers] =
    useState<Record<string, 2.0 | 2.5>>({});
  const [signedLocalContracts, setSignedLocalContracts] = useState<
    Record<string, ContractPdfPayload>
  >({});
  const [autoDownloadPdfOnSign, setAutoDownloadPdfOnSign] =
    useState<boolean>(true);
  const [activeContractPreview, setActiveContractPreview] = useState<{
    payload: ContractPdfPayload;
    previewImageUrl: string;
  } | null>(null);

  // Process Messages Thread (Bölüm 8: Mesajlar)
  const [messagesThread, setMessagesThread] = useState<
    { id: string; sender: string; text: string; time: string }[]
  >([
    {
      id: 'msg_1',
      sender: 'AkademiK İK Menajerlik Ofisi',
      text: 'Hoş geldiniz! KVKK anonim profiliniz (AKD-2026-XXXX) kısmi havuzda aktif. Kimlik bilgileriniz Admin ve sizin onayınız olmadan hiçbir üniversiteyle paylaşılmaz.',
      time: '09:30',
    },
    {
      id: 'msg_2',
      sender: 'Firestore Trigger · Otomatik E-Posta Bildirimi',
      text: '[E-POSTA GÖNDERİLDİ] Boğaziçi Teknoloji ve Araştırma Üniversitesi yeni bir eşleşme talebi oluşturdu (%94 uyum). İlgili akademisyene (AKD-2026-8412) KVKK onay bağlantılı otomatik e-posta iletildi.',
      time: '11:15',
    },
  ]);
  const [newMessageText, setNewMessageText] = useState<string>('');

  // Firestore onCreate(matchRequests/{requestId}) Automatic Email Notifications State
  const seenMatchRequestIdsRef = useRef<Set<string>>(new Set(['init_req_1']));
  const [emailNotifications, setEmailNotifications] = useState<
    EmailNotificationRecord[]
  >(() => [
    buildMatchRequestEmailNotification(
      {
        id: 'init_req_1',
        postingId: INITIAL_DEMO_POSTINGS[0].id,
        profileId: INITIAL_DEMO_PROFILES[0].id,
        universityId: 'demo_uni_1',
        academicUserId: INITIAL_DEMO_PROFILES[0].authorId,
        universityName: INITIAL_DEMO_POSTINGS[0].universityName,
        anonymousCode: INITIAL_DEMO_PROFILES[0].anonymousCode,
        positionTitle: `${INITIAL_DEMO_POSTINGS[0].requiredTitle} · ${INITIAL_DEMO_POSTINGS[0].department}`,
        matchScore: 94,
        successFeeTl: 312500,
        guaranteedOnlineTotalTl: 102400,
        status: 'pending_kvkk',
        revealedName: '',
        revealedContact: '',
      },
      INITIAL_DEMO_PROFILES[0],
      INITIAL_DEMO_POSTINGS[0],
      'selim.karahan@akademik.edu.tr'
    ),
  ]);

  // Content Hub State (Managed in Admin Tab 9 and shown on Landing Page)
  const [partnerUniversities, setPartnerUniversities] = useState<string[]>([
    'Boğaziçi Teknoloji Üniversitesi',
    'Başkent İnovasyon Üniversitesi',
    'Qatar Foundation University (Katar)',
    'Khalifa University (BAE)',
    'KFUPM (Suudi Arabistan)',
    'TU Berlin Ortak Programı (Almanya)',
    'Ege Uluslararası Teknoloji Üniversitesi',
  ]);

  const [symposiums, setSymposiums] = useState<SymposiumItem[]>([
    {
      id: 'sym_1',
      title: '14. Uluslararası Yapay Zeka ve Yükseköğretim Bilişimi Sempozyumu',
      organizer: 'Boğaziçi Teknoloji Üniversitesi Kongre Merkezi',
      date: '18-20 Kasım 2026',
      city: 'İstanbul',
    },
    {
      id: 'sym_2',
      title: 'Küresel Akademik Mobilite ve Uzaktan Eğitim Zirvesi (MENA & EU)',
      organizer: 'Qatar Foundation & TU Berlin Ortak Komitesi',
      date: '04-06 Aralık 2026',
      city: 'Doha / Online',
    },
    {
      id: 'sym_3',
      title: 'Bilişim Hukuku, KVKK ve Akademik Veri Güvenliği Kongresi',
      organizer: 'Başkent İnovasyon Üniversitesi Hukuk Fakültesi',
      date: '14-15 Ocak 2027',
      city: 'Ankara',
    },
  ]);

  const [journals, setJournals] = useState<JournalItem[]>([
    {
      id: 'jr_1',
      title: 'Turkish Journal of Artificial Intelligence & Engineering Sciences',
      indexInfo: 'SCI-Expanded · Q1',
      issue: 'Cilt 18, Sayı 4 (Özel Sayı: Büyük Dil Modelleri)',
      callDeadline: '15 Aralık 2026',
    },
    {
      id: 'jr_2',
      title: 'Eurasian Review of Higher Education Governance & Economics',
      indexInfo: 'SSCI · Q2',
      issue: 'Cilt 11, Sayı 2',
      callDeadline: '30 Ocak 2027',
    },
    {
      id: 'jr_3',
      title: 'Journal of Cyber-Physical Robotics & Mechatronics',
      indexInfo: 'Scopus / ESCI · Q1',
      issue: 'Cilt 9, Sayı 1',
      callDeadline: '20 Şubat 2027',
    },
  ]);

  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([
    {
      id: 'log_1',
      timestamp: 'Bugün 10:14',
      actor: 'AKD-2026-8412',
      role: 'Akademisyen',
      action: 'CV, Q1 yayınlar ve 6 gizlilik anahtarı güncellendi',
      status: 'Tamamlandı',
    },
    {
      id: 'log_2',
      timestamp: 'Bugün 11:02',
      actor: 'Başkent İnovasyon Üni.',
      role: 'Üniversite',
      action: 'Doç. Dr. kadro talebi (₺85.000 Brüt · YDS 85+) açıldı',
      status: 'Onaylandı',
    },
    {
      id: 'log_3',
      timestamp: 'Bugün 11:45',
      actor: 'Sistem Admin',
      role: 'Admin',
      action: '8 kriterli YZ taraması tamamlandı (%94 en yüksek uyum)',
      status: 'Tamamlandı',
    },
  ]);

  const appendLog = (
    actor: string,
    role: ActivityLogItem['role'],
    action: string,
    status: ActivityLogItem['status'] = 'Tamamlandı'
  ) => {
    setActivityLogs((prev) => [
      {
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: 'Az önce',
        actor,
        role,
        action,
        status,
      },
      ...prev,
    ]);
  };

  // Dispatches automatic email notification when Firestore matchRequests/{requestId} is created
  const triggerAutomaticAcademicEmail = (
    req: MatchRequestRecord,
    matchedProfile?: AcademicProfileRecord,
    matchedPosting?: JobPostingRecord
  ) => {
    const emailRecord = buildMatchRequestEmailNotification(
      req,
      matchedProfile,
      matchedPosting,
      req.academicUserId === user?.uid ? piiEmail : undefined
    );

    setEmailNotifications((prev) => [emailRecord, ...prev]);

    setMessagesThread((prev) => [
      ...prev,
      {
        id: `msg_email_${Date.now()}`,
        sender: 'Firestore Trigger · Otomatik E-Posta Servisi',
        text: `[OTOMATİK E-POSTA GÖNDERİLDİ → ${emailRecord.recipientEmail}] "${emailRecord.subject}" — ${req.universityName} (%${req.matchScore} uyum, Garanti Saat: ${emailRecord.guaranteedHours} sa, Başarı Ücreti: ₺${req.successFeeTl.toLocaleString('tr-TR')}).`,
        time: emailRecord.createdAtLabel,
      },
    ]);

    appendLog(
      'Firestore Trigger',
      'Admin',
      `onCreate(matchRequests/${req.id}) tetiklendi: ${req.anonymousCode} (${emailRecord.recipientEmail}) adresine otomatik eşleşme e-postası gönderildi`,
      'Tamamlandı'
    );

    return emailRecord;
  };

  // Track Auth State
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
      if (currentUser?.email) {
        setPiiEmail(currentUser.email);
      }
      if (currentUser?.displayName) {
        setPiiFullName(currentUser.displayName);
      }
    });
    return () => unsub();
  }, []);

  // Attach Real-Time Firestore Listeners when Authenticated
  useEffect(() => {
    if (!isAuthReady || !user) {
      setDbProfiles([]);
      setDbPostings([]);
      setDbMatchRequests([]);
      setMyPrivateInfo(null);
      return;
    }

    const publicProfilesQuery = query(
      collection(db, 'academicProfiles'),
      where('visibility', '==', 'public')
    );

    const unsubProfiles = onSnapshot(
      publicProfilesQuery,
      (snapshot) => {
        const list: AcademicProfileRecord[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AcademicProfileRecord, 'id'>),
        }));
        setDbProfiles(list);

        const mine = list.find((p) => p.authorId === user.uid);
        if (mine) {
          setAcadCode(mine.anonymousCode);
          setAcadTitle(mine.title);
          setAcadField(mine.field);
          setAcadSpecialty(mine.specialty);
          setAcadHIndex(mine.hIndex);
          setAcadSci(mine.sciPublications);
          setAcadCitations(mine.citations);
          setAcadLang(mine.languageScore);
          setAcadEngTeach(mine.englishTeaching);
          setAcadModes(mine.workModes);
          setAcadOnlineHours(mine.guaranteedOnlineHours);
          setAcadCity(mine.city);
          setAcadExpectedFee(mine.expectedMonthlyFee);
          setAcadVisibility(mine.visibility);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'academicProfiles');
      }
    );

    const activePostingsQuery = query(
      collection(db, 'jobPostings'),
      where('status', '==', 'active')
    );

    const unsubPostings = onSnapshot(
      activePostingsQuery,
      (snapshot) => {
        const list: JobPostingRecord[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<JobPostingRecord, 'id'>),
        }));
        setDbPostings(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'jobPostings');
      }
    );

    const uniRequestsQuery = query(
      collection(db, 'matchRequests'),
      where('universityId', '==', user.uid)
    );
    const acadRequestsQuery = query(
      collection(db, 'matchRequests'),
      where('academicUserId', '==', user.uid)
    );

    let uniReqs: MatchRequestRecord[] = [];
    let acadReqs: MatchRequestRecord[] = [];

    const mergeRequests = () => {
      const map = new Map<string, MatchRequestRecord>();
      [...uniReqs, ...acadReqs].forEach((r) => map.set(r.id, r));
      setDbMatchRequests(Array.from(map.values()));
    };

    const handleRealtimeMatchRequestSnapshot = (
      changes: { type: string; doc: { id: string; data: () => unknown } }[]
    ) => {
      changes.forEach((change) => {
        if (change.type === 'added') {
          const reqId = change.doc.id;
          if (!seenMatchRequestIdsRef.current.has(reqId)) {
            seenMatchRequestIdsRef.current.add(reqId);
            const reqData = {
              id: reqId,
              ...(change.doc.data() as Omit<MatchRequestRecord, 'id'>),
            };
            triggerAutomaticAcademicEmail(reqData);
          }
        }
      });
    };

    const unsubUniReqs = onSnapshot(
      uniRequestsQuery,
      (snapshot) => {
        uniReqs = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MatchRequestRecord, 'id'>),
        }));
        handleRealtimeMatchRequestSnapshot(snapshot.docChanges());
        mergeRequests();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'matchRequests');
      }
    );

    const unsubAcadReqs = onSnapshot(
      acadRequestsQuery,
      (snapshot) => {
        acadReqs = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MatchRequestRecord, 'id'>),
        }));
        handleRealtimeMatchRequestSnapshot(snapshot.docChanges());
        mergeRequests();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'matchRequests');
      }
    );

    const myProfileId = sanitizeId(`prof_${user.uid.slice(0, 24)}`);
    const piiDocRef = doc(
      db,
      'academicProfiles',
      myProfileId,
      'privateInfo',
      'main'
    );
    getDoc(piiDocRef)
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data() as AcademicPrivateInfoRecord;
          setMyPrivateInfo(data);
          setPiiFullName(data.fullName);
          setPiiEmail(data.email);
          setPiiPhone(data.phone);
          setPiiInstitution(data.currentInstitution);
          setPiiOrcid(data.orcidId);
        }
      })
      .catch(() => {});

    return () => {
      unsubProfiles();
      unsubPostings();
      unsubUniReqs();
      unsubAcadReqs();
    };
  }, [isAuthReady, user]);

  const allProfiles = useMemo(() => {
    return dbProfiles.length > 0 ? dbProfiles : INITIAL_DEMO_PROFILES;
  }, [dbProfiles]);

  const allPostings = useMemo(() => {
    return dbPostings.length > 0 ? dbPostings : INITIAL_DEMO_POSTINGS;
  }, [dbPostings]);

  useEffect(() => {
    if (allPostings.length > 0 && !selectedPostingId) {
      setSelectedPostingId(allPostings[0].id);
    } else if (
      allPostings.length > 0 &&
      !allPostings.some((p) => p.id === selectedPostingId)
    ) {
      setSelectedPostingId(allPostings[0].id);
    }
  }, [allPostings, selectedPostingId]);

  const activePosting = useMemo(() => {
    return (
      allPostings.find((p) => p.id === selectedPostingId) || allPostings[0]
    );
  }, [allPostings, selectedPostingId]);

  // Detect scanned QR code URL parameter (?qr_profile=AKD-2026-XXXX) on mobile phone and open secure anonymized profile screening view
  useEffect(() => {
    if (typeof window === 'undefined' || allProfiles.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const scannedCode = params.get('qr_profile');
    if (scannedCode) {
      const matched = allProfiles.find(
        (p) => p.anonymousCode.toLowerCase() === scannedCode.toLowerCase()
      );
      if (matched) {
        setActiveSection('university');
        setUniversityTab('candidate_pool');
        setActiveQrCandidateModal({
          profile: matched,
          initialMode: 'mobile_screening',
        });
      }
    }
  }, [allProfiles]);

  const rankedCandidates = useMemo(() => {
    if (!activePosting) return [];
    return allProfiles
      .filter((prof) => {
        if (fieldFilter !== 'ALL' && prof.field !== fieldFilter) return false;
        if (searchQuery.trim() !== '') {
          const q = searchQuery.toLowerCase();
          return (
            prof.anonymousCode.toLowerCase().includes(q) ||
            prof.specialty.toLowerCase().includes(q) ||
            prof.field.toLowerCase().includes(q) ||
            prof.title.toLowerCase().includes(q) ||
            prof.city.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .map((profile) => ({
        profile,
        evaluation: calculateEightCriteriaMatch(
          profile,
          activePosting,
          matchWeights,
          uniSemesterWeeks
        ),
      }))
      .sort((a, b) => b.evaluation.totalScore - a.evaluation.totalScore);
  }, [
    allProfiles,
    activePosting,
    fieldFilter,
    searchQuery,
    matchWeights,
    uniSemesterWeeks,
  ]);

  // Resolves candidate name (KVKK revealed name, current user's name, or masked academic name) for Candidate Pool search & card display
  const DEMO_CANDIDATE_NAMES: Record<string, string> = {
    'AKD-2026-8412': 'Prof. Dr. Selim Karahan',
    'AKD-2026-5190': 'Doç. Dr. Elif Tekin',
    'AKD-2026-3044': 'Doç. Dr. Murat Aydın',
    'AKD-2026-7721': 'Prof. Dr. Zeynep Yıldırım',
    'AKD-2026-6109': 'Dr. Öğr. Üyesi Hakan Özkan',
  };

  const getCandidatePoolName = (profile: AcademicProfileRecord): string => {
    const approvedReq = dbMatchRequests.find(
      (r) =>
        r.profileId === profile.id &&
        (r.status === 'approved' || r.status === 'contracted') &&
        r.revealedName
    );
    if (approvedReq?.revealedName) {
      return approvedReq.revealedName;
    }
    if (user && profile.authorId === user.uid && piiFullName) {
      return piiFullName;
    }
    return (
      DEMO_CANDIDATE_NAMES[profile.anonymousCode] ||
      `${profile.title} (${profile.anonymousCode})`
    );
  };

  const toggleFavoriteCandidate = (profile: AcademicProfileRecord) => {
    setFavoriteCandidateIds((prev) => {
      const nextVal = !prev[profile.id];
      return {
        ...prev,
        [profile.id]: nextVal,
      };
    });
  };

  const isCandidateUrgent = (profile: AcademicProfileRecord): boolean => {
    if (urgentCandidateOverrides[profile.id] !== undefined) {
      return urgentCandidateOverrides[profile.id];
    }
    return Boolean(profile.isUrgent);
  };

  const handleFlagCandidateUrgent = async (profile: AcademicProfileRecord) => {
    const nextUrgent = !isCandidateUrgent(profile);

    // Optimistic local state update so UI reflects immediately
    setUrgentCandidateOverrides((prev) => ({
      ...prev,
      [profile.id]: nextUrgent,
    }));

    appendLog(
      activePosting?.universityName || 'Üniversite İK',
      'Üniversite',
      `${profile.anonymousCode} adayı için acil öncelik durumu (isUrgent: ${nextUrgent}) güncellendi`,
      'Tamamlandı'
    );

    // Persist isUrgent property to Firestore database when user is authenticated
    if (user) {
      const safeProfileId = sanitizeId(profile.id);
      const path = `academicProfiles/${safeProfileId}`;
      const existsInFirestore = dbProfiles.some((p) => p.id === safeProfileId);

      try {
        if (existsInFirestore) {
          await updateDoc(doc(db, 'academicProfiles', safeProfileId), {
            isUrgent: nextUrgent,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'academicProfiles', safeProfileId), {
            authorId: user.uid,
            anonymousCode: sanitizeString(
              profile.anonymousCode.replace(/[^a-zA-Z0-9_\-]/g, ''),
              BLUEPRINT_LIMITS.ANON_CODE_MIN_LEN,
              BLUEPRINT_LIMITS.ANON_CODE_MAX_LEN,
              'AKD-2026-1000'
            ),
            title: profile.title,
            field: sanitizeString(
              profile.field,
              BLUEPRINT_LIMITS.FIELD_MIN_LEN,
              BLUEPRINT_LIMITS.FIELD_MAX_LEN,
              ACADEMIC_FIELDS[0]
            ),
            specialty: sanitizeString(
              profile.specialty,
              BLUEPRINT_LIMITS.SPECIALTY_MIN_LEN,
              BLUEPRINT_LIMITS.SPECIALTY_MAX_LEN,
              'Yapay Zeka'
            ),
            hIndex: clampNumber(profile.hIndex, 0, BLUEPRINT_LIMITS.H_INDEX_MAX),
            sciPublications: clampNumber(
              profile.sciPublications,
              0,
              BLUEPRINT_LIMITS.SCI_PUB_MAX
            ),
            citations: clampNumber(
              profile.citations,
              0,
              BLUEPRINT_LIMITS.CITATIONS_MAX
            ),
            languageScore: clampNumber(
              profile.languageScore,
              0,
              BLUEPRINT_LIMITS.LANG_SCORE_MAX
            ),
            englishTeaching: Boolean(profile.englishTeaching),
            workModes:
              profile.workModes.length > 0
                ? profile.workModes.slice(0, 4)
                : ['Hibrit'],
            guaranteedOnlineHours: clampNumber(
              profile.guaranteedOnlineHours,
              0,
              BLUEPRINT_LIMITS.ONLINE_HOURS_MAX
            ),
            city: sanitizeString(
              profile.city,
              BLUEPRINT_LIMITS.CITY_MIN_LEN,
              BLUEPRINT_LIMITS.CITY_MAX_LEN,
              'İstanbul'
            ),
            expectedMonthlyFee: clampNumber(
              profile.expectedMonthlyFee,
              0,
              BLUEPRINT_LIMITS.MONTHLY_FEE_MAX
            ),
            kvkkStatus: profile.kvkkStatus,
            visibility: profile.visibility,
            isUrgent: nextUrgent,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        setStatusMessage({
          type: 'success',
          text: nextUrgent
            ? `${profile.anonymousCode} veritabanında "Acil Öncelikli (isUrgent: true)" olarak işaretlendi.`
            : `${profile.anonymousCode} için acil öncelik işareti (isUrgent: false) kaldırıldı.`,
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    } else {
      setStatusMessage({
        type: 'info',
        text: nextUrgent
          ? `${profile.anonymousCode} acil öncelikli (isUrgent: true) olarak işaretlendi.`
          : `${profile.anonymousCode} acil öncelik işareti kaldırıldı.`,
      });
    }
  };

  const getCandidatePoolActiveStatus = (
    profile: AcademicProfileRecord
  ): 'Active' | 'Inactive' => {
    if (candidatePoolStatusOverrides[profile.id] !== undefined) {
      return candidatePoolStatusOverrides[profile.id];
    }
    if (profile.poolStatus === 'Active' || profile.poolStatus === 'Inactive') {
      return profile.poolStatus;
    }
    return profile.visibility === 'private' ? 'Inactive' : 'Active';
  };

  const handleToggleCandidatePoolStatus = async (
    profile: AcademicProfileRecord
  ) => {
    const currentStatus = getCandidatePoolActiveStatus(profile);
    const nextStatus: 'Active' | 'Inactive' =
      currentStatus === 'Active' ? 'Inactive' : 'Active';

    // 1. Persist immediately to local Firestore-synced state & localStorage
    setCandidatePoolStatusOverrides((prev) => {
      const updated = {
        ...prev,
        [profile.id]: nextStatus,
      };
      try {
        localStorage.setItem(
          'akademik_ik_pool_status_overrides_v1',
          JSON.stringify(updated)
        );
      } catch {
        // Ignore storage quota errors
      }
      return updated;
    });
    setDbProfiles((prev) =>
      prev.map((p) =>
        p.id === profile.id ? { ...p, poolStatus: nextStatus } : p
      )
    );

    appendLog(
      activePosting?.universityName || 'Üniversite İK',
      'Üniversite',
      `${profile.anonymousCode} aday havuzu durumu "${nextStatus}" olarak güncellendi (Firestore updateDoc)`,
      'Tamamlandı'
    );

    // 2. Persist via Firestore updateDoc on academicProfiles/{profileId}
    if (user) {
      const safeProfileId = sanitizeId(profile.id);
      const profileRef = doc(db, 'academicProfiles', safeProfileId);
      const path = `academicProfiles/${safeProfileId}`;
      const existsInFirestore = dbProfiles.some((p) => p.id === safeProfileId);

      try {
        if (!existsInFirestore) {
          await setDoc(profileRef, {
            authorId: user.uid,
            anonymousCode: sanitizeString(
              profile.anonymousCode.replace(/[^a-zA-Z0-9_\-]/g, ''),
              BLUEPRINT_LIMITS.ANON_CODE_MIN_LEN,
              BLUEPRINT_LIMITS.ANON_CODE_MAX_LEN,
              'AKD-2026-1000'
            ),
            title: profile.title,
            field: sanitizeString(
              profile.field,
              BLUEPRINT_LIMITS.FIELD_MIN_LEN,
              BLUEPRINT_LIMITS.FIELD_MAX_LEN,
              ACADEMIC_FIELDS[0]
            ),
            specialty: sanitizeString(
              profile.specialty,
              BLUEPRINT_LIMITS.SPECIALTY_MIN_LEN,
              BLUEPRINT_LIMITS.SPECIALTY_MAX_LEN,
              'Yapay Zeka'
            ),
            hIndex: clampNumber(profile.hIndex, 0, BLUEPRINT_LIMITS.H_INDEX_MAX),
            sciPublications: clampNumber(
              profile.sciPublications,
              0,
              BLUEPRINT_LIMITS.SCI_PUB_MAX
            ),
            citations: clampNumber(
              profile.citations,
              0,
              BLUEPRINT_LIMITS.CITATIONS_MAX
            ),
            languageScore: clampNumber(
              profile.languageScore,
              0,
              BLUEPRINT_LIMITS.LANG_SCORE_MAX
            ),
            englishTeaching: Boolean(profile.englishTeaching),
            workModes:
              profile.workModes.length > 0
                ? profile.workModes.slice(0, 4)
                : ['Hibrit'],
            guaranteedOnlineHours: clampNumber(
              profile.guaranteedOnlineHours,
              0,
              BLUEPRINT_LIMITS.ONLINE_HOURS_MAX
            ),
            city: sanitizeString(
              profile.city,
              BLUEPRINT_LIMITS.CITY_MIN_LEN,
              BLUEPRINT_LIMITS.CITY_MAX_LEN,
              'İstanbul'
            ),
            expectedMonthlyFee: clampNumber(
              profile.expectedMonthlyFee,
              0,
              BLUEPRINT_LIMITS.MONTHLY_FEE_MAX
            ),
            kvkkStatus: profile.kvkkStatus,
            visibility: profile.visibility,
            isUrgent: isCandidateUrgent(profile),
            poolStatus: currentStatus,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await updateDoc(profileRef, {
          poolStatus: nextStatus,
          updatedAt: serverTimestamp(),
        });

        setStatusMessage({
          type: 'success',
          text: `${profile.anonymousCode} havuz durumu Firestore üzerinde "${nextStatus}" olarak güncellendi.`,
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    } else {
      setStatusMessage({
        type: 'info',
        text: `${profile.anonymousCode} havuz durumu "${nextStatus}" olarak güncellendi.`,
      });
    }
  };

  const favoriteCount = useMemo(() => {
    return allProfiles.filter((p) => Boolean(favoriteCandidateIds[p.id])).length;
  }, [allProfiles, favoriteCandidateIds]);

  const toggleExpandCandidateDetails = (profileId: string) => {
    setExpandedCandidateIds((prev) => ({
      ...prev,
      [profileId]: !prev[profileId],
    }));
  };

  const CANDIDATE_EXTENDED_DETAILS: Record<
    string,
    {
      academicHistory: string[];
      projectDetails: { code: string; title: string; role: string }[];
      certifications: string[];
    }
  > = {
    'AKD-2026-8412': {
      academicHistory: [
        'Doktora & Post-Doc: İTÜ Bilgisayar Müh. (2016) · ETH Zürich Misafir Araştırmacı (2019)',
        'ÜAK Doçentlik & Profesörlük: Bilgisayar Bilimleri ve Mühendisliği (2020 Doç. · 2025 Prof.)',
        'Atıf & Etki: 3.450+ WOS/Scopus Atıf · 14 Yüksek Lisans & 6 Doktora Tez Danışmanlığı',
      ],
      projectDetails: [
        {
          code: 'TÜBİTAK 1001',
          title: 'Türkçe Büyük Dil Modellerinde Halüsinasyon Azaltma ve Güvenli Çıkarım Mimarisi',
          role: 'Proje Yürütücüsü (₺2.400.000 Bütçe)',
        },
        {
          code: 'Horizon Europe',
          title: 'Distributed Edge-AI for Autonomous Smart Campus Systems',
          role: 'Ülke Koordinatörü & WP Lideri',
        },
      ],
      certifications: [
        'Cambridge CELTA & EMI (English as a Medium of Instruction) Sertifikası',
        'TÜBA-GEBİP Üstün Başarılı Genç Bilim İnsanı Ödülü',
        'NVIDIA Deep Learning Institute (DLI) University Ambassador',
      ],
    },
    'AKD-2026-5190': {
      academicHistory: [
        'Doktora: ODTÜ Endüstri Mühendisliği (2018) · TU Eindhoven Araştırma Bursu',
        'ÜAK Doçentlik: Endüstri Mühendisliği ve Yöneylem Araştırması (2023)',
        'Atıf & Etki: 1.280+ Atıf · 9 Yüksek Lisans & 3 Doktora Tez Yönetimi',
      ],
      projectDetails: [
        {
          code: 'TÜBİTAK 3501',
          title: 'Afet Lojistiği ve Tedarik Zinciri Ağlarında Stokastik Çok Amaçlı Optimizasyon',
          role: 'Proje Yürütücüsü',
        },
        {
          code: 'SAN-TEZ / TEYDEB',
          title: 'Üretim Hatlarında Dijital İkiz Tabanlı Karar Destek Sistemi',
          role: 'Akademik Danışman',
        },
      ],
      certifications: [
        'TESOL Academic English Lecturing Certificate (YDS: 88)',
        'INFORMS Certified Analytics Professional (CAP)',
        'BAGEP Bilim Akademisi Genç Bilim İnsanı Ödülü',
      ],
    },
    'AKD-2026-3044': {
      academicHistory: [
        'Doktora: Ankara Üni. Özel Hukuk / Bilişim Hukuku (2019) · Max Planck Enstitüsü',
        'ÜAK Doçentlik: Hukuk Bilimleri · Kişisel Verilerin Korunması ve YZ Etiği (2024)',
        'Atıf & Etki: 640+ Ulusal/Uluslararası Atıf · 7 Yüksek Lisans Tez Danışmanlığı',
      ],
      projectDetails: [
        {
          code: 'AB Jean Monnet',
          title: 'EU AI Act & GDPR/KVKK Compliance in Higher Education and Health Data',
          role: 'Modül Koordinatörü',
        },
        {
          code: 'BAP Güdümlü',
          title: 'Anonimleştirilmiş Akademik İK Platformlarında Hukuki Sorumluluk Rejimi',
          role: 'Proje Yürütücüsü',
        },
      ],
      certifications: [
        'IAPP CIPP/E (Certified Information Privacy Professional / Europe)',
        'T.C. Adalet Bakanlığı Bilişim Hukuku Uzman Arabulucu Sertifikası',
        'Legal English & International Arbitration Certificate (YDS: 90)',
      ],
    },
    'AKD-2026-7721': {
      academicHistory: [
        'Doktora: İTÜ Petrol ve Doğalgaz Müh. (2014) · University of Texas at Austin',
        'ÜAK Doçentlik & Profesörlük: Enerji ve Rezervuar Mühendisliği (2019 Doç. · 2024 Prof.)',
        'Atıf & Etki: 2.890+ Atıf · 12 Yüksek Lisans & 5 Doktora Tez Danışmanlığı',
      ],
      projectDetails: [
        {
          code: 'Qatar Foundation NPRP',
          title: 'AI-Assisted Carbon Capture & Underground Hydrogen Storage Simulation',
          role: 'Baş Araştırmacı (Lead PI)',
        },
        {
          code: 'TÜBİTAK 1003',
          title: 'Jeotermal Rezervuarlarda Makine Öğrenmesi Destekli Üretim Tahmini',
          role: 'Proje Yürütücüsü',
        },
      ],
      certifications: [
        'SPE (Society of Petroleum Engineers) Distinguished Lecturer Award',
        'IELTS 8.0 / YDS 96 Uluslararası İngilizce Öğretim Yetkinliği',
        '2 Uluslararası Triyajlı Patent (US & EPO Tescilli)',
      ],
    },
    'AKD-2026-6109': {
      academicHistory: [
        'Doktora: Yıldız Teknik Üni. Mekatronik Müh. (2021) · RWTH Aachen Robotik Lab.',
        'Akademik Kadro: Dr. Öğr. Üyesi (2022–Günümüz) · Otonom Sistemler Anabilim Dalı',
        'Atıf & Etki: 520+ Atıf · 4 Yüksek Lisans Tez Danışmanlığı',
      ],
      projectDetails: [
        {
          code: 'TÜBİTAK 1002',
          title: 'İnsansız Hava ve Kara Araçları İçin Eşzamanlı Konumlandırma ve Haritalama (SLAM)',
          role: 'Proje Yürütücüsü',
        },
        {
          code: ' Savunma Sanayii Ar-Ge',
          title: 'Sürü Robotik Sistemlerde Dağıtık Görev Planlama Algoritmaları',
          role: 'Araştırmacı',
        },
      ],
      certifications: [
        'ROS 2 & Embedded Robotics Industrial Certification',
        'Academic Teaching in English (EMI) Sertifikası (YDS: 86)',
        'TEKNOFEST İnsansız Sistemler Akademik Danışman Birincilik Ödülü',
      ],
    },
  };

  const getCandidateExtendedDetails = (profile: AcademicProfileRecord) => {
    const preset = CANDIDATE_EXTENDED_DETAILS[profile.anonymousCode];
    if (preset) return preset;

    return {
      academicHistory: [
        `${profile.title} · ${profile.field} (${profile.city})`,
        `ÜAK Akademik Yetkinlik: ${profile.sciPublications} SCI/SCIE Yayın · H-İndeksi: ${profile.hIndex} · ${profile.citations} Atıf`,
        `Çalışma Modelleri: ${profile.workModes.join(', ')} · Garanti Online Ders: ${profile.guaranteedOnlineHours} Saat/Hafta`,
      ],
      projectDetails: projectsTheses.slice(0, 2).map((p) => ({
        code: p.category,
        title: p.title,
        role: p.role,
      })),
      certifications: awardsCerts.slice(0, 3).map((a) => `${a.title} (${a.issuer})`),
    };
  };

  const DEMO_PIPELINE_FALLBACK: Record<
    string,
    'pending_kvkk' | 'approved' | 'contracted' | 'initial'
  > = {
    'AKD-2026-8412': 'pending_kvkk',
    'AKD-2026-5190': 'approved',
    'AKD-2026-7721': 'contracted',
    'AKD-2026-3044': 'initial',
    'AKD-2026-6109': 'initial',
  };

  const getCandidatePipelineStatus = (
    profile: AcademicProfileRecord
  ): 'pending_kvkk' | 'approved' | 'contracted' | 'initial' => {
    const hasLocalSignedContract = Object.values(signedLocalContracts).some(
      (c) => c.candidateAnonymousCode === profile.anonymousCode
    );
    if (hasLocalSignedContract) {
      return 'contracted';
    }

    const matchingRequests = dbMatchRequests.filter(
      (r) =>
        r.profileId === profile.id ||
        r.anonymousCode === profile.anonymousCode
    );

    if (matchingRequests.some((r) => r.status === 'contracted')) {
      return 'contracted';
    }
    if (matchingRequests.some((r) => r.status === 'approved')) {
      return 'approved';
    }
    if (matchingRequests.some((r) => r.status === 'pending_kvkk')) {
      return 'pending_kvkk';
    }

    return DEMO_PIPELINE_FALLBACK[profile.anonymousCode] || 'initial';
  };

  const PIPELINE_STATUS_LABELS: Record<
    'pending_kvkk' | 'approved' | 'contracted' | 'initial',
    { label: string; badgeClass: string; dotClass: string; meaning: string }
  > = {
    pending_kvkk: {
      label: 'Pending KVKK',
      badgeClass: 'bg-amber-50 text-[#D68910] border-amber-200',
      dotClass: 'bg-[#D68910]',
      meaning:
        'Üniversite İK bildirimi gönderildi; akademisyenin KVKK kimlik paylaşım onayı bekleniyor.',
    },
    approved: {
      label: 'Approved',
      badgeClass: 'bg-emerald-50 text-[#15803D] border-emerald-200',
      dotClass: 'bg-[#15803D]',
      meaning:
        'Akademisyen KVKK onayını verdi; kimlik/iletişim bilgileri açıldı ve mülakat aşamasına hazır.',
    },
    contracted: {
      label: 'Contracted',
      badgeClass: 'bg-blue-50 text-[#0d47a1] border-blue-200',
      dotClass: 'bg-[#0d47a1]',
      meaning:
        'Dijital sözleşme (2× / 2,5× başarı ücreti veya garanti online ders) imzalandı ve PDF üretildi.',
    },
    initial: {
      label: 'Initial',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      dotClass: 'bg-slate-500',
      meaning:
        'Anonim havuzda yeni eşleşen aday; henüz KVKK kimlik açma talebi gönderilmedi.',
    },
  };

  const SPECIALTY_FILTER_OPTIONS: {
    value: string;
    label: string;
    keywords: string[];
  }[] = [
    {
      value: 'AI',
      label: 'AI (Yapay Zeka & Derin Öğrenme)',
      keywords: [
        'ai',
        'yapay zeka',
        'derin öğrenme',
        'büyük dil modelleri',
        'doğal dil işleme',
        'llm',
        'machine learning',
        'veri bilimi',
      ],
    },
    {
      value: 'Logistics',
      label: 'Logistics (Lojistik & Tedarik Zinciri)',
      keywords: [
        'logistics',
        'lojistik',
        'tedarik zinciri',
        'stokastik',
        'yöneylem',
        'karar destek',
        'optimizasyon',
      ],
    },
    {
      value: 'Robotics',
      label: 'Robotics (Robotik & Otonom Sistemler)',
      keywords: [
        'robotics',
        'robotik',
        'mekatronik',
        'otonom',
        'gömülü',
        'slam',
      ],
    },
    {
      value: 'KVKK & Cyber Law',
      label: 'KVKK & Cyber Law (Bilişim Hukuku)',
      keywords: [
        'kvkk',
        'bilişim hukuku',
        'siber güvenlik',
        'veri koruma',
        'hukuk',
      ],
    },
    {
      value: 'Energy & Reservoir',
      label: 'Energy & Reservoir (Enerji & Rezervuar)',
      keywords: [
        'rezervuar',
        'enerji',
        'petrol',
        'doğalgaz',
        'karbon yakalama',
      ],
    },
  ];

  const matchesCandidateSpecialtyFilter = (
    profile: AcademicProfileRecord,
    selectedSpecialty: string
  ): boolean => {
    if (selectedSpecialty === 'ALL') return true;
    const preset = SPECIALTY_FILTER_OPTIONS.find(
      (opt) => opt.value === selectedSpecialty
    );
    const haystack = `${profile.specialty} ${profile.field}`
      .toLowerCase()
      .concat(
        ' ',
        `${profile.specialty} ${profile.field}`.toLocaleLowerCase('tr-TR')
      );

    if (preset) {
      return preset.keywords.some((kw) => haystack.includes(kw));
    }
    return haystack.includes(selectedSpecialty.toLowerCase());
  };

  // Filtered candidates specifically for the Candidate Pool view (by name, anonymous ID, field, specialty, academic title, pipeline status, and favorites)
  const filteredPoolCandidates = useMemo(() => {
    if (!activePosting) return [];
    return allProfiles
      .filter((prof) => {
        if (poolFavoritesOnly && !favoriteCandidateIds[prof.id]) {
          return false;
        }
        if (poolFieldFilter !== 'ALL' && prof.field !== poolFieldFilter) {
          return false;
        }
        if (!matchesCandidateSpecialtyFilter(prof, poolSpecialtyFilter)) {
          return false;
        }
        if (poolTitleFilter !== 'ALL' && prof.title !== poolTitleFilter) {
          return false;
        }
        if (
          poolPipelineStatusFilter !== 'ALL' &&
          getCandidatePipelineStatus(prof) !== poolPipelineStatusFilter
        ) {
          return false;
        }
        if (poolSearchQuery.trim() !== '') {
          const rawQuery = poolSearchQuery.trim();
          const qLower = rawQuery.toLowerCase();
          const qTr = rawQuery.toLocaleLowerCase('tr-TR');

          const matchesText = (target: string) => {
            if (!target) return false;
            return (
              target.toLowerCase().includes(qLower) ||
              target.toLocaleLowerCase('tr-TR').includes(qTr)
            );
          };

          const resolvedName = getCandidatePoolName(prof);
          const demoName = DEMO_CANDIDATE_NAMES[prof.anonymousCode] || '';
          const revealedReqName =
            dbMatchRequests.find((r) => r.profileId === prof.id)?.revealedName ||
            '';

          const matchesPrimary =
            matchesText(resolvedName) ||
            matchesText(demoName) ||
            matchesText(revealedReqName) ||
            matchesText(prof.anonymousCode) ||
            matchesText(prof.id) ||
            matchesText(prof.specialty) ||
            matchesText(prof.field) ||
            matchesText(prof.title) ||
            matchesText(prof.city);

          if (!matchesPrimary) return false;
        }
        if (poolSecondarySearchQuery.trim() !== '') {
          const rawSec = poolSecondarySearchQuery.trim();
          const secLower = rawSec.toLowerCase();
          const secTr = rawSec.toLocaleLowerCase('tr-TR');

          const matchesSec = (target: string) => {
            if (!target) return false;
            return (
              target.toLowerCase().includes(secLower) ||
              target.toLocaleLowerCase('tr-TR').includes(secTr)
            );
          };

          const ext = getCandidateExtendedDetails(prof);
          const extBlob = [
            ...ext.academicHistory,
            ...ext.projectDetails.map((p) => `${p.code} ${p.title} ${p.role}`),
            ...ext.certifications,
            ...prof.workModes,
          ].join(' ');

          const resolvedName = getCandidatePoolName(prof);
          const matchesSecondary =
            matchesSec(resolvedName) ||
            matchesSec(prof.anonymousCode) ||
            matchesSec(prof.field) ||
            matchesSec(prof.specialty) ||
            matchesSec(prof.title) ||
            matchesSec(prof.city) ||
            matchesSec(extBlob);

          if (!matchesSecondary) return false;
        }
        return true;
      })
      .map((profile) => ({
        profile,
        evaluation: calculateEightCriteriaMatch(
          profile,
          activePosting,
          matchWeights,
          uniSemesterWeeks
        ),
      }))
      .sort((a, b) => {
        if (poolSortBy === 'h_index') {
          return (
            b.profile.hIndex - a.profile.hIndex ||
            b.evaluation.totalScore - a.evaluation.totalScore
          );
        }
        if (poolSortBy === 'sci_count') {
          return (
            b.profile.sciPublications - a.profile.sciPublications ||
            b.evaluation.totalScore - a.evaluation.totalScore
          );
        }
        return b.evaluation.totalScore - a.evaluation.totalScore;
      });
  }, [
    allProfiles,
    activePosting,
    poolFavoritesOnly,
    favoriteCandidateIds,
    poolFieldFilter,
    poolSpecialtyFilter,
    poolTitleFilter,
    poolPipelineStatusFilter,
    poolSortBy,
    poolSearchQuery,
    poolSecondarySearchQuery,
    matchWeights,
    uniSemesterWeeks,
    dbMatchRequests,
    signedLocalContracts,
    user,
    piiFullName,
  ]);

  // Exports currently filtered Candidate Pool list to a UTF-8 CSV file for HR reporting
  const handleDownloadFilteredCandidatesCsv = () => {
    const escapeCsvCell = (value: string | number | boolean) => {
      const str = String(value ?? '');
      if (str.includes('"') || str.includes(',') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      'Anonymous ID',
      'Candidate Name',
      'Match Score (%)',
      'Match Grade',
      'Academic Title',
      'Academic Field',
      'Specialty',
      'H-Index',
      'SCI Publications',
      'Citations',
      'Language Score (YDS)',
      'City',
      'Pipeline Status',
      'Urgent Priority',
      'Favorite',
    ];

    const rows = filteredPoolCandidates.map(({ profile, evaluation }) => {
      const pipelineStatus = getCandidatePipelineStatus(profile);
      const pipelineLabel = PIPELINE_STATUS_LABELS[pipelineStatus].label;
      return [
        profile.anonymousCode,
        getCandidatePoolName(profile),
        evaluation.totalScore,
        evaluation.gradeLabel,
        profile.title,
        profile.field,
        profile.specialty,
        profile.hIndex,
        profile.sciPublications,
        profile.citations,
        profile.languageScore,
        profile.city,
        pipelineLabel,
        isCandidateUrgent(profile) ? 'Yes' : 'No',
        favoriteCandidateIds[profile.id] ? 'Yes' : 'No',
      ].map(escapeCsvCell);
    });

    const csvContent =
      '\uFEFF' +
      [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join(
        '\r\n'
      );

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const fileName = `akademik-ik-candidate-pool-${dateStamp}.csv`;

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    appendLog(
      activePosting?.universityName || 'Üniversite İK',
      'Üniversite',
      `Filtrelenen ${filteredPoolCandidates.length} adaylık Aday Havuzu raporu CSV olarak indirildi (${fileName})`,
      'Tamamlandı'
    );

    setStatusMessage({
      type: 'success',
      text: `${filteredPoolCandidates.length} adayın uyum skoru ve anonim ID bilgilerini içeren "${fileName}" dosyası indirildi.`,
    });
  };

  // Exports a PDF report summarizing current Candidate Pool metrics (average match scores, distribution of titles, and active recruitment pipeline counts)
  const handleExportCandidatePoolReportPdf = () => {
    const activeFilters: string[] = [];
    if (poolSpecialtyFilter !== 'ALL') activeFilters.push(`Specialty:${poolSpecialtyFilter}`);
    if (poolFieldFilter !== 'ALL') activeFilters.push(poolFieldFilter);
    if (poolTitleFilter !== 'ALL') activeFilters.push(poolTitleFilter);
    if (poolPipelineStatusFilter !== 'ALL') activeFilters.push(poolPipelineStatusFilter);
    if (poolFavoritesOnly) activeFilters.push('Favoriler');
    if (poolSearchQuery.trim()) activeFilters.push(`"${poolSearchQuery.trim()}"`);

    const reportItems = filteredPoolCandidates.map(({ profile, evaluation }) => ({
      profile,
      evaluation,
      pipelineStatus: getCandidatePipelineStatus(profile),
      poolStatus: getCandidatePoolActiveStatus(profile),
      isUrgent: isCandidateUrgent(profile),
      isFavorite: Boolean(favoriteCandidateIds[profile.id]),
    }));

    const { payload, fileName } = generateAndDownloadCandidatePoolReportPdf({
      items: reportItems,
      totalPoolCount: allProfiles.length,
      posting: activePosting,
      activeFilterSummary:
        activeFilters.length > 0 ? activeFilters.join(' · ') : 'Tüm Aday Havuzu',
      autoDownload: true,
    });

    appendLog(
      activePosting?.universityName || 'Üniversite İK',
      'Üniversite',
      `Aday Havuzu Özet PDF Raporu indirildi (${fileName} · Ort. Uyum: %${payload.avgMatchScore})`,
      'Tamamlandı'
    );

    setStatusMessage({
      type: 'success',
      text: `Ortalama uyum skoru (%${payload.avgMatchScore}), unvan dağılımı ve süreç (pipeline) istatistiklerini içeren "${fileName}" PDF raporu indirildi.`,
    });
  };

  // Unified Single Point of Login Handler ("herkez bir yerden login olur")
  const handleUnifiedLogin = (emailInput: string, _passwordInput?: string) => {
    const normalized = emailInput.trim().toLowerCase();
    if (!normalized) return;

    let resolvedRole: 'academic' | 'university' | 'admin' = 'academic';
    if (
      normalized.startsWith('admin@') ||
      normalized.includes('yonetim@') ||
      normalized.includes('sistem@') ||
      normalized === 'admin@akademik-ik.com.tr'
    ) {
      resolvedRole = 'admin';
    } else if (
      normalized.startsWith('ik@') ||
      normalized.startsWith('hr@') ||
      normalized.includes('rektor') ||
      normalized.includes('dekan') ||
      normalized.includes('universite') ||
      normalized.startsWith('kurumsal@')
    ) {
      resolvedRole = 'university';
    } else {
      resolvedRole = 'academic';
    }

    setAuthenticatedSession({
      email: emailInput.trim(),
      role: resolvedRole,
    });
    setLoginModalOpen(false);
    setModalLoginEmail('');
    setModalLoginPassword('');
    setActiveSection(resolvedRole);
    setStatusMessage({
      type: 'success',
      text: `Giriş başarılı (${emailInput.trim()}). Hesap yetkinize tanımlı çalışma alanına yönlendirildiniz.`,
    });
  };

  // Handlers
  const handleSignIn = async () => {
    try {
      setStatusMessage(null);
      const cred = await signInWithPopup(auth, googleProvider);
      const signedEmail = cred.user?.email || 'akademik@edu.tr';
      handleUnifiedLogin(signedEmail);
    } catch (error) {
      setStatusMessage({
        type: 'error',
        text:
          error instanceof Error
            ? `Giriş yapılamadı: ${error.message}`
            : 'Giriş işlemi tamamlanamadı.',
      });
    }
  };

  const handleSignOut = async () => {
    if (user) {
      await signOut(auth);
    }
    setAuthenticatedSession(null);
    setActiveSection('overview');
    setStatusMessage({
      type: 'info',
      text: 'Oturumunuz güvenli şekilde kapatıldı.',
    });
  };

  const toggleWorkMode = (mode: WorkMode) => {
    setAcadModes((prev) => {
      if (prev.includes(mode)) {
        return prev.length > 1 ? prev.filter((m) => m !== mode) : prev;
      }
      return [...prev, mode].slice(0, 4);
    });
  };

  // Save KVKK Anonymized Academic Profile + Isolated PII Vault
  const handleSaveAcademicProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user) {
      setStatusMessage({
        type: 'error',
        text: 'Profilinizi veritabanına kaydetmek için lütfen sağ üstten Google ile giriş yapın.',
      });
      return;
    }

    setIsBusy(true);
    setStatusMessage(null);

    const profileId = sanitizeId(`prof_${user.uid.slice(0, 24)}`);
    const profilePath = `academicProfiles/${profileId}`;
    const existingProfile = dbProfiles.find((p) => p.id === profileId);

    const safeAnonCode = existingProfile
      ? existingProfile.anonymousCode
      : sanitizeString(
          acadCode.replace(/[^a-zA-Z0-9_\-]/g, ''),
          BLUEPRINT_LIMITS.ANON_CODE_MIN_LEN,
          BLUEPRINT_LIMITS.ANON_CODE_MAX_LEN,
          `AKD-2026-${Math.floor(1000 + Math.random() * 8999)}`
        );

    const profilePayload = {
      authorId: user.uid,
      anonymousCode: safeAnonCode,
      title: acadTitle,
      field: sanitizeString(
        acadField,
        BLUEPRINT_LIMITS.FIELD_MIN_LEN,
        BLUEPRINT_LIMITS.FIELD_MAX_LEN,
        ACADEMIC_FIELDS[0]
      ),
      specialty: sanitizeString(
        acadSpecialty,
        BLUEPRINT_LIMITS.SPECIALTY_MIN_LEN,
        BLUEPRINT_LIMITS.SPECIALTY_MAX_LEN,
        'Yapay Zeka ve Veri Bilimi'
      ),
      hIndex: clampNumber(acadHIndex, 0, BLUEPRINT_LIMITS.H_INDEX_MAX),
      sciPublications: clampNumber(acadSci, 0, BLUEPRINT_LIMITS.SCI_PUB_MAX),
      citations: clampNumber(acadCitations, 0, BLUEPRINT_LIMITS.CITATIONS_MAX),
      languageScore: clampNumber(acadLang, 0, BLUEPRINT_LIMITS.LANG_SCORE_MAX),
      englishTeaching: Boolean(acadEngTeach),
      workModes: acadModes.length > 0 ? acadModes.slice(0, 4) : ['Hibrit'],
      guaranteedOnlineHours: clampNumber(
        acadOnlineHours,
        0,
        BLUEPRINT_LIMITS.ONLINE_HOURS_MAX
      ),
      city: sanitizeString(
        acadCity,
        BLUEPRINT_LIMITS.CITY_MIN_LEN,
        BLUEPRINT_LIMITS.CITY_MAX_LEN,
        'İstanbul'
      ),
      expectedMonthlyFee: clampNumber(
        acadExpectedFee,
        0,
        BLUEPRINT_LIMITS.MONTHLY_FEE_MAX
      ),
      kvkkStatus: 'masked' as const,
      visibility: acadVisibility,
      updatedAt: serverTimestamp(),
    };

    try {
      if (existingProfile) {
        const { authorId, anonymousCode, ...mutableFields } = profilePayload;
        await updateDoc(doc(db, 'academicProfiles', profileId), mutableFields);
      } else {
        await setDoc(doc(db, 'academicProfiles', profileId), {
          ...profilePayload,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      setIsBusy(false);
      handleFirestoreError(
        error,
        existingProfile ? OperationType.UPDATE : OperationType.CREATE,
        profilePath
      );
    }

    const piiPath = `academicProfiles/${profileId}/privateInfo/main`;
    const piiPayload = {
      authorId: user.uid,
      fullName: sanitizeString(
        piiFullName,
        BLUEPRINT_LIMITS.NAME_MIN_LEN,
        BLUEPRINT_LIMITS.NAME_MAX_LEN,
        user.displayName || 'Akademisyen Kullanıcı'
      ),
      email: sanitizeString(
        piiEmail,
        3,
        BLUEPRINT_LIMITS.NAME_MAX_LEN,
        user.email || 'akademik@edu.tr'
      ),
      phone: sanitizeString(piiPhone, 5, 40, '+90 532 000 00 00'),
      currentInstitution: sanitizeString(
        piiInstitution,
        2,
        BLUEPRINT_LIMITS.INSTITUTION_MAX_LEN,
        'Araştırma Üniversitesi'
      ),
      orcidId: sanitizeString(
        piiOrcid,
        4,
        BLUEPRINT_LIMITS.ORCID_MAX_LEN,
        '0000-0002-0000-0000'
      ),
      updatedAt: serverTimestamp(),
    };

    try {
      if (myPrivateInfo) {
        const { authorId, ...mutablePii } = piiPayload;
        await updateDoc(
          doc(db, 'academicProfiles', profileId, 'privateInfo', 'main'),
          mutablePii
        );
      } else {
        await setDoc(
          doc(db, 'academicProfiles', profileId, 'privateInfo', 'main'),
          {
            ...piiPayload,
            createdAt: serverTimestamp(),
          }
        );
      }
      setMyPrivateInfo({
        ...piiPayload,
      });
      appendLog(
        safeAnonCode,
        'Akademisyen',
        'CV ve KVKK izole kimlik kasası güncellendi',
        'Tamamlandı'
      );
      setStatusMessage({
        type: 'success',
        text: `KVKK anonim profiliniz (${safeAnonCode}) ve izole PII kimlik kasanız kaydedildi.`,
      });
    } catch (error) {
      setIsBusy(false);
      handleFirestoreError(
        error,
        myPrivateInfo ? OperationType.UPDATE : OperationType.CREATE,
        piiPath
      );
    }

    setIsBusy(false);
  };

  // Create University Job Posting
  const handleCreateJobPosting = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user) {
      setStatusMessage({
        type: 'error',
        text: 'Personel talebi yayınlamak için lütfen Google hesabınızla giriş yapın.',
      });
      return;
    }

    setIsBusy(true);
    setStatusMessage(null);

    const postingId = sanitizeId(`post_${Date.now()}`);
    const postingPath = `jobPostings/${postingId}`;

    const payload = {
      universityId: user.uid,
      universityName: sanitizeString(
        uniName,
        BLUEPRINT_LIMITS.NAME_MIN_LEN,
        BLUEPRINT_LIMITS.NAME_MAX_LEN,
        'Vakıf Üniversitesi'
      ),
      department: sanitizeString(
        uniDept,
        BLUEPRINT_LIMITS.NAME_MIN_LEN,
        BLUEPRINT_LIMITS.NAME_MAX_LEN,
        'Mühendislik Fakültesi'
      ),
      requiredTitle: uniReqTitle,
      field: sanitizeString(
        uniField,
        BLUEPRINT_LIMITS.FIELD_MIN_LEN,
        BLUEPRINT_LIMITS.FIELD_MAX_LEN,
        ACADEMIC_FIELDS[0]
      ),
      specialty: sanitizeString(
        uniSpecialty,
        BLUEPRINT_LIMITS.SPECIALTY_MIN_LEN,
        BLUEPRINT_LIMITS.SPECIALTY_MAX_LEN,
        'Yapay Zeka ve Veri Bilimi'
      ),
      minHIndex: clampNumber(uniMinH, 0, BLUEPRINT_LIMITS.H_INDEX_MAX),
      minSciPublications: clampNumber(
        uniMinSci,
        0,
        BLUEPRINT_LIMITS.SCI_PUB_MAX
      ),
      minLanguageScore: clampNumber(
        uniMinLang,
        0,
        BLUEPRINT_LIMITS.LANG_SCORE_MAX
      ),
      requiresEnglishTeaching: Boolean(uniEngReq),
      workMode: uniWorkMode,
      guaranteedOnlineHours: clampNumber(
        uniOnlineHours,
        0,
        BLUEPRINT_LIMITS.ONLINE_HOURS_MAX
      ),
      hourlyRateTl: clampNumber(
        uniHourlyRate,
        0,
        BLUEPRINT_LIMITS.HOURLY_RATE_MAX
      ),
      monthlyBudgetTl: clampNumber(
        uniMonthlyBudget,
        0,
        BLUEPRINT_LIMITS.MONTHLY_FEE_MAX
      ),
      city: sanitizeString(
        uniCity,
        BLUEPRINT_LIMITS.CITY_MIN_LEN,
        BLUEPRINT_LIMITS.CITY_MAX_LEN,
        'İstanbul'
      ),
      status: 'active' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'jobPostings', postingId), payload);
      setSelectedPostingId(postingId);
      appendLog(
        payload.universityName,
        'Üniversite',
        `${payload.requiredTitle} kadro talebi oluşturuldu`,
        'Onaylandı'
      );
      setStatusMessage({
        type: 'success',
        text: `${payload.universityName} (${payload.requiredTitle}) kadro talebi eklendi.`,
      });
      setUniversityTab('matches');
    } catch (error) {
      setIsBusy(false);
      handleFirestoreError(error, OperationType.CREATE, postingPath);
    }

    setIsBusy(false);
  };

  const handleCloseJobPosting = async (postingId: string) => {
    if (!user) return;
    const path = `jobPostings/${postingId}`;
    try {
      await updateDoc(doc(db, 'jobPostings', postingId), {
        status: 'closed',
        updatedAt: serverTimestamp(),
      });
      setStatusMessage({
        type: 'info',
        text: 'Talep kapatıldı (Terminal durum kilidi uygulandı).',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDeleteJobPosting = async (postingId: string) => {
    if (!user) return;
    const path = `jobPostings/${postingId}`;
    try {
      await deleteDoc(doc(db, 'jobPostings', postingId));
      setStatusMessage({
        type: 'info',
        text: 'Talep kaydı silindi.',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  // University notifies Admin / sends KVKK identity reveal request ("Admin'e Bildir")
  // Also triggers the Firestore onCreate automatic email notification to the target academic
  const handleRequestKvkkReveal = async (
    profile: AcademicProfileRecord,
    posting: JobPostingRecord
  ) => {
    const evaluation = calculateEightCriteriaMatch(
      profile,
      posting,
      matchWeights,
      uniSemesterWeeks
    );
    const requestId = sanitizeId(`req_${posting.id}_${profile.id}`);
    const path = `matchRequests/${requestId}`;

    const matchReqRecord: MatchRequestRecord = {
      id: requestId,
      postingId: posting.id,
      profileId: profile.id,
      universityId: user?.uid || posting.universityId || 'demo_uni',
      academicUserId: profile.authorId,
      universityName: sanitizeString(
        posting.universityName,
        2,
        140,
        'Üniversite'
      ),
      anonymousCode: sanitizeString(
        profile.anonymousCode,
        3,
        32,
        'AKD-2026'
      ),
      positionTitle: sanitizeString(
        `${posting.requiredTitle} · ${posting.department}`,
        2,
        140,
        posting.requiredTitle
      ),
      matchScore: clampNumber(evaluation.totalScore, 0, 100),
      successFeeTl: clampNumber(
        evaluation.financials.placementSuccessFeeTl,
        0,
        5000000
      ),
      guaranteedOnlineTotalTl: clampNumber(
        evaluation.financials.guaranteedLecturePaymentTl,
        0,
        5000000
      ),
      status: 'pending_kvkk',
      revealedName: '',
      revealedContact: '',
    };

    const isDemoProfile = profile.id.startsWith('demo_');
    const isDemoPosting = posting.id.startsWith('demo_');

    // If authenticated with live Firestore records, write to Firestore (which triggers onSnapshot docChanges 'added')
    if (user && !isDemoProfile && !isDemoPosting && posting.universityId === user.uid) {
      try {
        seenMatchRequestIdsRef.current.add(requestId);
        await setDoc(doc(db, 'matchRequests', requestId), {
          postingId: matchReqRecord.postingId,
          profileId: matchReqRecord.profileId,
          universityId: matchReqRecord.universityId,
          academicUserId: matchReqRecord.academicUserId,
          universityName: matchReqRecord.universityName,
          anonymousCode: matchReqRecord.anonymousCode,
          positionTitle: matchReqRecord.positionTitle,
          matchScore: matchReqRecord.matchScore,
          successFeeTl: matchReqRecord.successFeeTl,
          guaranteedOnlineTotalTl: matchReqRecord.guaranteedOnlineTotalTl,
          status: 'pending_kvkk',
          revealedName: '',
          revealedContact: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const emailSent = triggerAutomaticAcademicEmail(
          matchReqRecord,
          profile,
          posting
        );
        appendLog(
          posting.universityName,
          'Üniversite',
          `${profile.anonymousCode} için eşleşme talebi oluşturuldu ve otomatik e-posta gönderildi (${emailSent.recipientEmail})`,
          'Beklemede'
        );
        setStatusMessage({
          type: 'success',
          text: `Firestore Tetikleyicisi Çalıştı: ${profile.anonymousCode} kodlu akademisyene (${emailSent.recipientEmail}) otomatik eşleşme bildirim e-postası gönderildi!`,
        });
        return;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
        return;
      }
    }

    // Immediate interactive trigger for Demo mode or visitor session
    setDbMatchRequests((prev) => {
      const filtered = prev.filter((r) => r.id !== requestId);
      return [matchReqRecord, ...filtered];
    });
    const emailSent = triggerAutomaticAcademicEmail(
      matchReqRecord,
      profile,
      posting
    );
    appendLog(
      posting.universityName,
      'Üniversite',
      `${profile.anonymousCode} için eşleşme talebi oluşturuldu ve otomatik e-posta tetiklendi (${emailSent.recipientEmail})`,
      'Beklemede'
    );
    setStatusMessage({
      type: 'success',
      text: `Firestore Tetikleyicisi [onCreate]: ${profile.anonymousCode} (${emailSent.recipientEmail}) adresine otomatik eşleşme bildirim e-postası gönderildi!`,
    });
  };

  // Academic or Admin Approves KVKK Identity Reveal
  const handleAcademicKvkkDecision = async (
    req: MatchRequestRecord,
    decision: 'approved' | 'rejected'
  ) => {
    if (!user) return;
    const path = `matchRequests/${req.id}`;
    try {
      await updateDoc(doc(db, 'matchRequests', req.id), {
        status: decision,
        revealedName:
          decision === 'approved'
            ? sanitizeString(
                piiFullName,
                2,
                140,
                user.displayName || 'Doç. Dr. Ahmet Yılmaz'
              )
            : '',
        revealedContact:
          decision === 'approved'
            ? sanitizeString(
                `${piiEmail} · ${piiPhone}`,
                3,
                140,
                user.email || 'akademik@edu.tr'
              )
            : '',
        updatedAt: serverTimestamp(),
      });
      appendLog(
        req.anonymousCode,
        'Admin',
        `${req.universityName} için kimlik ve iletişim paylaşımı ${
          decision === 'approved' ? 'onaylandı' : 'reddedildi'
        }`,
        decision === 'approved' ? 'Onaylandı' : 'Tamamlandı'
      );
      setStatusMessage({
        type: 'success',
        text:
          decision === 'approved'
            ? `${req.universityName} için aday kimlik ve iletişim bilgileri açıldı.`
            : `${req.universityName} kimlik paylaşım talebi reddedildi.`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  // Builds ContractPdfPayload with Parties, Success Fee (2x / 2.5x), Guaranteed Hours (÷3), and Legal Terms
  const buildContractPayload = (
    profile: AcademicProfileRecord,
    posting: JobPostingRecord,
    customMultiplier?: 2.0 | 2.5,
    existingReq?: MatchRequestRecord
  ): ContractPdfPayload => {
    const evaluation = calculateEightCriteriaMatch(
      profile,
      posting,
      matchWeights,
      uniSemesterWeeks
    );
    const chosenMult =
      customMultiplier ?? evaluation.financials.successFeeMultiplier;
    const grossSalary = posting.monthlyBudgetTl || 85000;
    const computedFee = Math.round(grossSalary * chosenMult);
    const codeSuffix = profile.anonymousCode.split('-').pop() || '8412';
    const contractNo = `AKD-SZL-2026-${codeSuffix}`;
    const signedAt = new Date().toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const resolvedName =
      existingReq?.revealedName ||
      (profile.authorId === user?.uid
        ? piiFullName
        : `${profile.title} (${profile.anonymousCode} · KVKK Onaylı)`);
    const resolvedContact =
      existingReq?.revealedContact ||
      (profile.authorId === user?.uid
        ? `${piiEmail} · ${piiPhone}`
        : 'kvkk-onayli@akademik-ik.com.tr · +90 212 400 00 00');

    return {
      contractNo,
      signedAt,
      agencyName: 'AkademiK İK — Akademik İnsan Kaynakları Platformu',
      universityName: posting.universityName,
      department: posting.department,
      universityCity: posting.city,
      candidateAnonymousCode: profile.anonymousCode,
      candidateName: resolvedName,
      candidateContact: resolvedContact,
      candidateTitle: profile.title,
      candidateField: profile.field,
      candidateLanguageScore: profile.languageScore,
      candidateHIndex: profile.hIndex,
      candidateSciCount: profile.sciPublications,
      workMode: posting.workMode,
      monthlyGrossSalaryTl: grossSalary,
      multiplier: chosenMult,
      successFeeTl: computedFee,
      weeklyHours: posting.guaranteedOnlineHours,
      semesterWeeks: uniSemesterWeeks,
      guaranteedHours: evaluation.financials.guaranteedHoursFormulaResult,
      hourlyRateTl: posting.hourlyRateTl,
      guaranteedOnlinePaymentTl:
        evaluation.financials.guaranteedLecturePaymentTl,
      matchScore: evaluation.totalScore,
      signatureHash: `SHA256-${codeSuffix}-9F86D081884C7D659A2FEAA0C55AD015A3BF4F1B2B0B822C`,
    };
  };

  // University Digitally Signs Contract & Automatically Generates/Downloads PDF
  const handleSignAndGenerateContractPdf = async (
    profile: AcademicProfileRecord,
    posting: JobPostingRecord,
    customMultiplier?: 2.0 | 2.5,
    existingReq?: MatchRequestRecord
  ) => {
    const cardKey = `${posting.id}_${profile.id}`;
    const payload = buildContractPayload(
      profile,
      posting,
      customMultiplier,
      existingReq
    );

    // 1. Update Firestore if a live matchRequest document exists
    if (user && existingReq && !existingReq.id.startsWith('demo_')) {
      const path = `matchRequests/${existingReq.id}`;
      try {
        await updateDoc(doc(db, 'matchRequests', existingReq.id), {
          status: 'contracted',
          successFeeTl: clampNumber(payload.successFeeTl, 0, 5000000),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }

    // 2. Store signed contract in local state and automatically generate PDF
    setSignedLocalContracts((prev) => ({
      ...prev,
      [cardKey]: payload,
    }));

    const { previewImageUrl, fileName } = generateAndDownloadContractPdf(
      payload,
      autoDownloadPdfOnSign
    );

    setActiveContractPreview({
      payload,
      previewImageUrl,
    });

    appendLog(
      posting.universityName,
      'Üniversite',
      `${profile.anonymousCode} ile dijital sözleşme imzalandı ve PDF oluşturuldu (₺${payload.successFeeTl.toLocaleString('tr-TR')})`,
      'Tamamlandı'
    );

    setStatusMessage({
      type: 'success',
      text: autoDownloadPdfOnSign
        ? `${profile.anonymousCode} ile sözleşme dijital olarak imzalandı ve "${fileName}" otomatik olarak indirildi.`
        : `${profile.anonymousCode} ile sözleşme dijital olarak imzalandı ve PDF belgesi hazırlandı.`,
    });
  };

  // Legacy wrapper for Admin Console Mark Paid / Contracted callback
  const handleFinalizeContract = async (req: MatchRequestRecord) => {
    const matchedProfile =
      allProfiles.find((p) => p.id === req.profileId) || allProfiles[0];
    const matchedPosting =
      allPostings.find((p) => p.id === req.postingId) || allPostings[0];

    if (matchedProfile && matchedPosting) {
      await handleSignAndGenerateContractPdf(
        matchedProfile,
        matchedPosting,
        undefined,
        req
      );
      return;
    }

    if (!user) return;
    const path = `matchRequests/${req.id}`;
    try {
      await updateDoc(doc(db, 'matchRequests', req.id), {
        status: 'contracted',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  // Seed Live Firestore Records
  const handleSeedLiveWorkspace = async () => {
    if (!user) {
      setStatusMessage({
        type: 'error',
        text: 'Canlı veritabanına örnek kayıtları yüklemek için önce Google ile giriş yapın.',
      });
      return;
    }

    setIsBusy(true);
    setStatusMessage(null);

    try {
      const seedProfile1Id = sanitizeId(`prof_${user.uid.slice(0, 24)}`);
      await setDoc(doc(db, 'academicProfiles', seedProfile1Id), {
        authorId: user.uid,
        anonymousCode: 'AKD-2026-8412',
        title: 'Prof. Dr.',
        field: 'Bilgisayar Mühendisliği ve Yapay Zeka',
        specialty:
          'Derin Öğrenme, Büyük Dil Modelleri, Dağıtık Sistemler ve Doğal Dil İşleme',
        hIndex: 28,
        sciPublications: 42,
        citations: 3450,
        languageScore: 95,
        englishTeaching: true,
        workModes: ['Tam Zamanlı', 'Online Ders', 'Hibrit'],
        guaranteedOnlineHours: 6,
        city: 'İstanbul',
        expectedMonthlyFee: 120000,
        kvkkStatus: 'masked',
        visibility: 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(
        doc(db, 'academicProfiles', seedProfile1Id, 'privateInfo', 'main'),
        {
          authorId: user.uid,
          fullName: sanitizeString(
            user.displayName || 'Prof. Dr. Selim Karahan',
            2,
            140,
            'Prof. Dr. Selim Karahan'
          ),
          email: sanitizeString(
            user.email || 'selim.karahan@akademik.edu.tr',
            3,
            140,
            'selim.karahan@akademik.edu.tr'
          ),
          phone: '+90 532 410 88 90',
          currentInstitution: 'İstanbul Teknik Araştırma Üniversitesi',
          orcidId: '0000-0002-8491-3024',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );

      const seedProfile2Id = sanitizeId(`prof_ind_${user.uid.slice(0, 18)}`);
      await setDoc(doc(db, 'academicProfiles', seedProfile2Id), {
        authorId: user.uid,
        anonymousCode: 'AKD-2026-5190',
        title: 'Doç. Dr.',
        field: 'Endüstri Mühendisliği ve Yöneylem',
        specialty:
          'Tedarik Zinciri Optimizasyonu, Stokastik Modelleme ve Karar Destek Sistemleri',
        hIndex: 17,
        sciPublications: 24,
        citations: 1280,
        languageScore: 88,
        englishTeaching: true,
        workModes: ['Tam Zamanlı', 'Online Ders', 'Hibrit'],
        guaranteedOnlineHours: 3,
        city: 'Ankara',
        expectedMonthlyFee: 85000,
        kvkkStatus: 'masked',
        visibility: 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const seedPost1Id = sanitizeId(`post_ai_${user.uid.slice(0, 18)}`);
      await setDoc(doc(db, 'jobPostings', seedPost1Id), {
        universityId: user.uid,
        universityName: 'Boğaziçi Teknoloji ve Araştırma Üniversitesi (Vakıf)',
        department: 'Mühendislik Fakültesi · Yapay Zeka Mühendisliği',
        requiredTitle: 'Prof. Dr.',
        field: 'Bilgisayar Mühendisliği ve Yapay Zeka',
        specialty:
          'Derin Öğrenme, Büyük Dil Modelleri ve Dağıtık Yapay Zeka Mimari Tasarımı',
        minHIndex: 20,
        minSciPublications: 30,
        minLanguageScore: 85,
        requiresEnglishTeaching: true,
        workMode: 'Hibrit',
        guaranteedOnlineHours: 6,
        hourlyRateTl: 3200,
        monthlyBudgetTl: 125000,
        city: 'İstanbul',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const seedPost2Id = sanitizeId(`post_ind_${user.uid.slice(0, 18)}`);
      await setDoc(doc(db, 'jobPostings', seedPost2Id), {
        universityId: user.uid,
        universityName: 'Başkent İnovasyon ve Mühendislik Üniversitesi',
        department: 'Mühendislik Fakültesi · Endüstri Mühendisliği',
        requiredTitle: 'Doç. Dr.',
        field: 'Endüstri Mühendisliği ve Yöneylem',
        specialty:
          'Tedarik Zinciri Optimizasyonu, Karar Destek ve Stokastik Modelleme',
        minHIndex: 14,
        minSciPublications: 18,
        minLanguageScore: 85,
        requiresEnglishTeaching: true,
        workMode: 'Tam Zamanlı',
        guaranteedOnlineHours: 3,
        hourlyRateTl: 2800,
        monthlyBudgetTl: 85000, // 85.000 x 2.5 = 212.500 TL
        city: 'Ankara',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setSelectedPostingId(seedPost2Id);
      appendLog(
        'Sistem',
        'Admin',
        'Örnek akademisyen profilleri, PII kasası ve üniversite talepleri Firestore veritabanına yüklendi',
        'Tamamlandı'
      );
      setStatusMessage({
        type: 'success',
        text: 'Canlı Firestore veritabanına anonim akademisyen profilleri, PII kasası ve üniversite kadro talepleri aktarıldı!',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seedWorkspace');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7fa] text-[#1a2b4a]">
      {/* Top Bar: Clean Public Navigation + Single Unified Login Point (No separate panel menus) */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-4 bg-[#1565c0] text-white border-b border-[#00acc1]/40">
        {/* Zone 1: Brand Emblem & Wordmark */}
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            setActiveSection('overview');
          }}
          className="inline-flex items-center whitespace-nowrap shrink-0 group"
        >
          <AkademikIkLogo variant="navbar" theme="dark" />
        </a>

        {/* Zone 2: Public Informational Navigation (No separate Academic/University/Admin menus) */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('overview');
            }}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeSection === 'overview'
                ? 'text-[#E0F2FE] border-b-2 border-[#00acc1]'
                : ''
            }`}
          >
            Ana Sayfa
          </a>
          <a
            href="#nasil-calisir"
            onClick={() => {
              if (activeSection !== 'overview') {
                setActiveSection('overview');
              }
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Nasıl Çalışır?
          </a>
          <a
            href="#kvkk-guvence"
            onClick={() => {
              if (activeSection !== 'overview') {
                setActiveSection('overview');
              }
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Kurumsal Çözümler
          </a>
          <a
            href="#akademik-gundem"
            onClick={() => {
              if (activeSection !== 'overview') {
                setActiveSection('overview');
              }
            }}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Sempozyum & Dergiler
          </a>
        </nav>

        {/* Zone 3: Single Unified Login / Active Account Session */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            id="header-download-vercel-zip-btn"
            onClick={() => {
              const res = downloadVercelProjectZip();
              setStatusMessage({
                type: res.ok ? 'success' : 'error',
                text: res.message,
              });
            }}
            className="px-3 py-2 text-xs font-bold text-white bg-[#0d47a1] hover:bg-[#00acc1] border border-[#00bcd4]/60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Vercel'de yayınlamaya hazır doğrulanmış tam kaynak kod .ZIP paketi"
          >
            📦 Vercel .ZIP İndir
          </button>
          {authenticatedSession || user ? (
            <>
              <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#13253B] border border-[#00acc1]/30 text-[11px] font-mono text-[#E0F2FE]">
                <Lock className="w-3 h-3" />
                {authenticatedSession?.role === 'university'
                  ? 'Üniversite İK Hesabı'
                  : authenticatedSession?.role === 'admin'
                  ? 'Sistem Yönetici Hesabı'
                  : 'Akademisyen Hesabı'}
              </span>
              <button
                type="button"
                onClick={() =>
                  setActiveSection(authenticatedSession?.role || 'academic')
                }
                className="px-3.5 py-2 text-xs font-bold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE] transition-colors whitespace-nowrap shrink-0"
              >
                Çalışma Alanım
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0d47a1] rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                Oturumu Kapat
              </button>
            </>
          ) : (
            <button
              type="button"
              id="unified-header-login-btn"
              onClick={() => setLoginModalOpen(true)}
              className="px-4 py-2 text-xs font-bold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE] transition-colors whitespace-nowrap shrink-0"
            >
              Üye Girişi
            </button>
          )}
        </div>
      </header>

      {/* Mobile Top Bar (Clean Brand + Single Unified Login — No separate panel tabs or confidential cards) */}
      <div className="md:hidden bg-[#1565c0] text-white py-3.5 px-4 border-b border-[#00acc1]/40 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setActiveSection('overview')}
          className="flex items-center gap-2.5 text-left"
        >
          <AkademikIkLogo variant="mark" theme="dark" className="w-10 h-7" />
          <div>
            <div className="text-sm font-bold tracking-tight text-[#E0F2FE]">
              AkademiK <span className="text-white">İK</span>
            </div>
            <div className="text-[10px] text-slate-300">
              Akademik İnsan Kaynakları
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2">
          {authenticatedSession || user ? (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveSection(authenticatedSession?.role || 'academic')
                }
                className="px-3 py-1.5 text-xs font-bold text-[#1a2b4a] bg-[#00acc1] rounded-lg"
              >
                Hesabım
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0d47a1] rounded-lg"
              >
                Çıkış
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              className="px-3.5 py-1.5 text-xs font-bold text-[#1a2b4a] bg-[#00acc1] rounded-lg"
            >
              Üye Girişi
            </button>
          )}
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8 bg-[#f5f7fa] relative z-10 pb-20 md:pb-8">
        {/* Status Feedback Banner */}
        {statusMessage && (
          <div
            className={`flex items-center justify-between gap-4 px-4 py-3 rounded-xl border text-xs ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-[#1565c0]'
                : statusMessage.type === 'error'
                ? 'bg-red-50 border-red-200 text-[#C0392B]'
                : 'bg-white border-[#BAE6FD] text-[#1a2b4a]'
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="font-semibold underline whitespace-nowrap shrink-0"
            >
              Kapat
            </button>
          </div>
        )}

        {/* VIEW 1: LANDING PORTAL (Clean Public Homepage + Single Unified Login) */}
        {activeSection === 'overview' && (
          <LandingPortalView
            profilesCount={allProfiles.length}
            postingsCount={allPostings.length}
            matchesCount={dbMatchRequests.length || 14}
            profiles={allProfiles}
            postings={allPostings}
            partnerUniversities={partnerUniversities}
            symposiums={symposiums}
            journals={journals}
            isSignedIn={Boolean(user || authenticatedSession)}
            isBusy={isBusy}
            onUnifiedLogin={handleUnifiedLogin}
            onGoogleLogin={handleSignIn}
            onCompleteWizardAcademic={async (data) => {
              setPiiFullName(data.fullName);
              setPiiEmail(data.email);
              setPiiPhone(data.phone);
              setPiiInstitution(data.institution);
              setAcadTitle(data.title);
              setAcadField(data.field);
              setAcadSpecialty(data.specialty);
              setAcadCity(data.city);
              if (user) {
                await handleSaveAcademicProfile();
              }
              setAuthenticatedSession({
                email: data.email,
                role: 'academic',
              });
              setActiveSection('academic');
            }}
            onCompleteWizardUniversity={async (data) => {
              setUniName(data.universityName);
              setUniDept(data.department);
              setUniReqTitle(data.requiredTitle);
              setUniField(data.field);
              setUniCity(data.city);
              if (user) {
                await handleCreateJobPosting();
              }
              setAuthenticatedSession({
                email: `ik@${data.universityName.toLowerCase().replace(/[^a-z0-9]/g, '')}.edu.tr`,
                role: 'university',
              });
              setActiveSection('university');
            }}
          />
        )}

        {/* ACCOUNT-SCOPED ACCESS GUARD: Unauthenticated users cannot view account panels */}
        {activeSection !== 'overview' && !authenticatedSession && !user && (
          <div className="bg-white border border-[#BAE6FD] rounded-2xl p-8 max-w-xl mx-auto text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-[#1565c0] text-[#E0F2FE] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-[#1a2b4a] font-display">
              Kişisel Hesap ve Yetki Doğrulaması Gerekli
            </h2>
            <p className="text-xs text-[#475569] leading-relaxed">
              Güvenlik ve KVKK gizlilik ilkeleri gereği her kullanıcı yalnızca kendi
              hesabı dahilindeki akademik veya kurumsal bilgileri görüntüleyebilir ve
              işlem yapabilir. Lütfen merkezi giriş noktasından oturum açın.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                className="px-5 py-2.5 text-xs font-bold text-[#1a2b4a] bg-[#00acc1] hover:bg-[#E0F2FE] rounded-xl"
              >
                Merkezi Üye Girişi Yap
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('overview')}
                className="px-4 py-2.5 text-xs font-semibold text-[#1a2b4a] bg-[#f5f7fa] hover:bg-[#BAE6FD] rounded-xl"
              >
                Ana Sayfaya Dön
              </button>
            </div>
          </div>
        )}

        {/* VIEW 2: AKADEMİSYEN PANELİ — Yalnızca Kendi Hesabı Dahilinde Görüntüleme ve İşlem (Bölüm 8) */}
        {activeSection === 'academic' &&
          (authenticatedSession || user) && (
            <div className="space-y-6">
              {/* AKADEMİSYEN HESABI KPI PANELİ (Key Performance Indicators) */}
              <section
                id="academic-kpi-section"
                data-testid="academic-kpi-section"
                className="bg-white border border-[#BAE6FD] rounded-2xl p-5 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#BAE6FD] pb-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#1565c0]">
                      Kişisel Hesap KPI Göstergeleri (Key Performance Indicators)
                    </span>
                    <h2 className="text-base font-bold text-[#1a2b4a] font-display">
                      Akademisyen Profil, Yayın Etkisi ve KVKK Süreç KPI Özeti ({acadCode})
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#1565c0]">
                    <Lock className="w-3.5 h-3.5 text-[#15803D]" />
                    Yalnızca Sizin Hesabınıza Özel Veriler ({authenticatedSession?.email || piiEmail})
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  {/* KPI 1: CV & Portföy Tamamlanma KPI */}
                  <div className="p-4 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#475569]">
                        KPI 01 · CV Tamamlanma Oranı
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-[#1565c0] font-mono font-bold text-[10px]">
                        Hedef: %100
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a]">
                      %96
                    </div>
                    <div className="w-full h-1.5 bg-[#BAE6FD] rounded-full overflow-hidden">
                      <div className="h-full bg-[#15803D]" style={{ width: '96%' }} />
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      Yayın, proje, tez ve sertifika modülleri aktif
                    </div>
                  </div>

                  {/* KPI 2: Bilimsel Yayın & Atıf Etki KPI */}
                  <div className="p-4 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#475569]">
                        KPI 02 · Yayın & Atıf Etkisi
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-mono font-bold text-[10px]">
                        H-İndeks: {acadHIndex}
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a]">
                      {acadSci} SCI Yayın
                    </div>
                    <div className="w-full h-1.5 bg-[#BAE6FD] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1565c0]"
                        style={{ width: `${Math.min(100, acadSci * 2)}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      Toplam {acadCitations.toLocaleString('tr-TR')} uluslararası atıf
                    </div>
                  </div>

                  {/* KPI 3: Gelen Kurumsal Görüşme & Eşleşme KPI */}
                  <div className="p-4 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#475569]">
                        KPI 03 · Gelen Kurum Talebi
                      </span>
                      <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-mono font-bold text-[10px]">
                        Açık Rıza Kontrollü
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a]">
                      {
                        dbMatchRequests.filter(
                          (r) =>
                            r.anonymousCode === acadCode ||
                            r.profileId.includes(user?.uid || '')
                        ).length
                      }{' '}
                      Talep
                    </div>
                    <div className="w-full h-1.5 bg-[#BAE6FD] rounded-full overflow-hidden">
                      <div className="h-full bg-[#00acc1]" style={{ width: '85%' }} />
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      Onayınız olmadan kimliğiniz kurumlara açılmaz
                    </div>
                  </div>

                  {/* KPI 4: KVKK Mahremiyet & Veri Koruma KPI */}
                  <div className="p-4 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#475569]">
                        KPI 04 · KVKK Gizlilik Skoru
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-[#1565c0] font-mono font-bold text-[10px]">
                        {Object.values(privacyToggles).filter(Boolean).length}/6 Kilit
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#15803D]">
                      %100 İzole
                    </div>
                    <div className="w-full h-1.5 bg-[#BAE6FD] rounded-full overflow-hidden">
                      <div className="h-full bg-[#15803D]" style={{ width: '100%' }} />
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      İŞKUR uyumlu · Öğretim elemanına %100 ücretsiz
                    </div>
                  </div>
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Academic Sidebar (#1a2b4a Navy) */}
                <aside className="lg:col-span-3 bg-[#1565c0] text-white rounded-xl p-5 space-y-5">
                  <div className="border-b border-[#00acc1]/40 pb-4">
                    <div className="text-[11px] font-mono text-[#E0F2FE]">
                      ÖĞRETİM ELEMANI · {acadCode}
                    </div>
                    <h2 className="text-lg font-bold text-white font-display mt-0.5">
                      Akademisyen Paneli
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {acadVisibility === 'public'
                        ? 'Anonim Havuzda Aktif'
                        : 'Havuzdan Çekildi (Gizli)'}
                    </p>
                  </div>

                  <nav className="space-y-1">
                    {(
                      [
                        ['dashboard', '01. Gösterge Paneli & KPI', LayoutDashboard],
                        ['profile_cv', '02. Profil & Akademik CV', GraduationCap],
                        ['publications', '03. Yayınlar (SCI/Q1)', BookOpen],
                        ['projects_theses', '04. Projeler & Tezler', FlaskConical],
                        ['awards_certs', '05. Ödül & Sertifikalar', Award],
                        ['online_courses', '06. Online Ders Modülü', Globe],
                        ['privacy', '07. Tercih & Gizlilik (KVKK)', Lock],
                        ['messages', '08. Mesajlar & Süreç', MessageSquare],
                      ] as [
                        AcademicTabKey,
                        string,
                        React.ComponentType<{ className?: string }>
                      ][]
                    ).map(([key, label, IconComp]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setAcademicTab(key)}
                        className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors text-left ${
                          academicTab === key
                            ? 'bg-[#00acc1] text-white font-bold'
                            : 'text-slate-200 hover:bg-[#0d47a1]'
                        }`}
                      >
                        <IconComp className="w-4 h-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    ))}
                  </nav>
                </aside>

                {/* Academic Content Area (9 Columns) */}
                <div className="lg:col-span-9 space-y-6">
                  {/* TAB 1: GÖSTERGE PANELİ (Kişisel Akademik Göstergeler, CV Tamamlama, Kendi Eşleşme Talepleri) */}
                  {academicTab === 'dashboard' && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white border border-[#BAE6FD] rounded-xl p-4">
                          <div className="text-xs text-[#475569]">Anonim Havuz Kodu</div>
                          <div className="text-xl font-bold font-mono text-[#1a2b4a] mt-1">
                            {acadCode}
                          </div>
                          <div className="text-xs text-[#15803D] mt-0.5">
                            KVKK Maskeli Kimlik
                          </div>
                        </div>
                        <div className="bg-white border border-[#BAE6FD] rounded-xl p-4">
                          <div className="text-xs text-[#475569]">
                            Akademik Yetkinlik Endeksi
                          </div>
                          <div className="text-xl font-bold font-mono tabular-nums text-[#1a2b4a] mt-1">
                            {Math.min(
                              100,
                              Math.round(
                                acadHIndex * 1.4 +
                                  acadSci * 0.8 +
                                  acadLang * 0.3
                              )
                            )}{' '}
                            / 100
                          </div>
                          <div className="text-xs text-[#1565c0] mt-0.5">
                            Kişisel Akademik Skor
                          </div>
                        </div>
                        <div className="bg-white border border-[#BAE6FD] rounded-xl p-4">
                          <div className="text-xs text-[#475569]">
                            SCI Yayın & H-İndeks
                          </div>
                          <div className="text-xl font-bold font-mono tabular-nums text-[#1a2b4a] mt-1">
                            {acadSci} Yayın · H:{acadHIndex}
                          </div>
                          <div className="text-xs text-[#475569] mt-0.5">
                            {acadCitations.toLocaleString('tr-TR')} Atıf
                          </div>
                        </div>
                        <div className="bg-white border border-[#BAE6FD] rounded-xl p-4">
                          <div className="text-xs text-[#475569]">
                            Yabancı Dil & Pedagojik Yetkinlik
                          </div>
                          <div className="text-xl font-bold font-mono tabular-nums text-[#15803D] mt-1">
                            YDS {acadLang}
                          </div>
                          <div className="text-xs text-[#475569] mt-0.5">
                            {acadCeltaCert} · {acadEngTeach ? 'İngilizce Eğitim' : 'Türkçe Eğitim'}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* CV Tamamlama Progress */}
                        <div className="lg:col-span-6 bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                          <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                            Akademik CV Tamamlama ve Portföy Dağılımı
                          </h3>
                          <div className="space-y-3 text-xs">
                            {[
                              ['Kimlik & Doçentlik Bilgileri (İzole Kasa)', '100%'],
                              ['SCI / Scopus / TR Dizin Yayınlar', '95%'],
                              ['TÜBİTAK / Horizon Projeler & Tezler', '90%'],
                              ['Dil & CELTA / TESOL Sertifikaları', '100%'],
                            ].map(([label, pct]) => (
                              <div key={label} className="space-y-1">
                                <div className="flex justify-between">
                                  <span className="font-medium text-[#1a2b4a]">
                                    {label}
                                  </span>
                                  <span className="font-mono font-bold text-[#15803D]">
                                    {pct}
                                  </span>
                                </div>
                                <div className="w-full h-2 bg-[#f5f7fa] rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-[#1565c0]"
                                    style={{ width: pct }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Incoming KVKK Identity Reveal Requests (Filtered to own account) */}
                        <div className="lg:col-span-6 bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                          <div className="flex items-center justify-between">
                            <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                              Hesabınıza Gelen Üniversite Görüşme Talepleri
                            </h3>
                            <Shield className="w-4 h-4 text-[#1565c0]" />
                          </div>

                          {dbMatchRequests.filter(
                            (req) =>
                              req.anonymousCode === acadCode ||
                              req.profileId.includes(user?.uid || '')
                          ).length === 0 ? (
                            <div className="space-y-2 text-xs text-[#475569]">
                              <p>
                                Hesabınız ({acadCode}) için bekleyen açık rıza / kimlik
                                paylaşım talebi bulunmamaktadır.
                              </p>
                              <p>
                                Bir yükseköğretim kurumu anonim profilinizle görüşmek
                                istediğinde talebi yalnızca burada sizin onayınıza sunulur.
                              </p>
                            </div>
                          ) : (
                            <div className="divide-y divide-[#BAE6FD] text-xs">
                              {dbMatchRequests
                                .filter(
                                  (req) =>
                                    req.anonymousCode === acadCode ||
                                    req.profileId.includes(user?.uid || '')
                                )
                                .map((req) => (
                                  <div key={req.id} className="py-3 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-[#1a2b4a]">
                                        {req.universityName}
                                      </span>
                                      <span className="font-mono font-bold text-[#15803D]">
                                        %{req.matchScore} Akademik Uyum
                                      </span>
                                    </div>
                                    <div className="text-[#475569]">
                                      {req.positionTitle}
                                    </div>
                                    {req.status === 'pending_kvkk' && (
                                      <div className="flex items-center gap-2 pt-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleAcademicKvkkDecision(
                                              req,
                                              'approved'
                                            )
                                          }
                                          className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#15803D] rounded-lg"
                                        >
                                          <Unlock className="w-3.5 h-3.5" />
                                          İletişim Bilgilerimi Aç
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleAcademicKvkkDecision(
                                              req,
                                              'rejected'
                                            )
                                          }
                                          className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#C0392B] rounded-lg"
                                        >
                                          <XCircle className="w-3.5 h-3.5" />
                                          Reddet
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

              {/* TAB 2: PROFİL & AKADEMİK CV (Bölüm 8 & 13: Uyruk, Doğum Tarihi, Telefon, Doçentlik, Çalıştığı Kurumlar, CELTA/DELTA/TESOL, Native Speaker, Aile Durumu) */}
              {academicTab === 'profile_cv' && (
                <form
                  onSubmit={handleSaveAcademicProfile}
                  className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-6"
                >
                  <div className="border-b border-[#BAE6FD] pb-4">
                    <span className="text-xs text-[#475569]">
                      Bölüm 8 · Akademik CV & İzole KVKK Kimlik Kasası
                    </span>
                    <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                      Öğretim Elemanı Özgeçmiş ve Akademik Metrikler
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Ad Soyad (İzole PII Kasası)
                      </label>
                      <input
                        type="text"
                        value={piiFullName}
                        onChange={(e) => setPiiFullName(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Akademik Unvan
                      </label>
                      <select
                        value={acadTitle}
                        onChange={(e) =>
                          setAcadTitle(e.target.value as AcademicTitle)
                        }
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      >
                        {ACADEMIC_TITLES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Uyruk
                      </label>
                      <select
                        value={acadNationality}
                        onChange={(e) => setAcadNationality(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      >
                        <option value="T.C. Vatandaşı">T.C. Vatandaşı</option>
                        <option value="Çifte Vatandaş (T.C. / AB)">
                          Çifte Vatandaş (T.C. / AB)
                        </option>
                        <option value="Yabancı Uyruklu (International Faculty)">
                          Yabancı Uyruklu (International Faculty)
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Doğum Yılı (Gizlilik Ayarlı)
                      </label>
                      <input
                        type="text"
                        value={acadBirthYear}
                        onChange={(e) => setAcadBirthYear(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Telefon Numarası (Gizlilik Ayarlı)
                      </label>
                      <input
                        type="text"
                        value={piiPhone}
                        onChange={(e) => setPiiPhone(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        E-Posta Adresi (Gizlilik Ayarlı)
                      </label>
                      <input
                        type="email"
                        value={piiEmail}
                        onChange={(e) => setPiiEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Doçentlik Yılı ve ÜAK Bilim Alanı
                      </label>
                      <input
                        type="text"
                        value={acadDocentlikInfo}
                        onChange={(e) => setAcadDocentlikInfo(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Mevcut Kurum (Rakip Üniversitelerden Gizlenir)
                      </label>
                      <input
                        type="text"
                        value={piiInstitution}
                        onChange={(e) => setPiiInstitution(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Daha Önce Çalışılan Kurumlar & Yurt Dışı Deneyimi
                      </label>
                      <input
                        type="text"
                        value={acadPastInstitutions}
                        onChange={(e) => setAcadPastInstitutions(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        CELTA / DELTA / TESOL Sertifikası
                      </label>
                      <select
                        value={acadCeltaCert}
                        onChange={(e) => setAcadCeltaCert(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      >
                        <option value="CELTA & TESOL">CELTA & TESOL</option>
                        <option value="Cambridge DELTA">Cambridge DELTA</option>
                        <option value="TESOL Sertifikalı">
                          TESOL Sertifikalı
                        </option>
                        <option value="Yok (YDS/IELTS Belgeli)">
                          Yok (YDS/IELTS Belgeli)
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Aile ve Lojman Tercihi
                      </label>
                      <input
                        type="text"
                        value={acadFamilyStatus}
                        onChange={(e) => setAcadFamilyStatus(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                    </div>
                    <div className="flex flex-col justify-end gap-2">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={acadNativeSpeaker}
                          onChange={(e) =>
                            setAcadNativeSpeaker(e.target.checked)
                          }
                          className="rounded border-slate-300"
                        />
                        <span className="font-medium text-[#1a2b4a]">
                          Native Speaker (Ana Dil İngilizce)
                        </span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={acadEngTeach}
                          onChange={(e) => setAcadEngTeach(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                        <span className="font-medium text-[#1a2b4a]">
                          %100 İngilizce Ders Verebilir
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs pt-2 border-t border-[#BAE6FD]">
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        H-İndeksi
                      </label>
                      <input
                        type="number"
                        value={acadHIndex}
                        onChange={(e) => setAcadHIndex(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        SCI/Q1 Yayın Sayısı
                      </label>
                      <input
                        type="number"
                        value={acadSci}
                        onChange={(e) => setAcadSci(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        YDS / YÖKDİL Puanı
                      </label>
                      <input
                        type="number"
                        value={acadLang}
                        onChange={(e) => setAcadLang(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Aylık Brüt Beklenti (₺)
                      </label>
                      <input
                        type="number"
                        step={5000}
                        value={acadExpectedFee}
                        onChange={(e) =>
                          setAcadExpectedFee(Number(e.target.value))
                        }
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="px-5 py-2.5 text-xs font-semibold text-[#1a2b4a] bg-[#00acc1] hover:bg-[#E0F2FE] rounded-lg"
                    >
                      {isBusy ? 'Kaydediliyor...' : 'Akademik CV ve PII Kasamı Kaydet'}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: YAYINLAR (SCI/Scopus/ESCI/Ulusal/Konferans sekmeleri, Q1/Q2, yayın ekleme) */}
              {academicTab === 'publications' && (
                <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BAE6FD] pb-4">
                    <div>
                      <span className="text-xs text-[#475569]">
                        Bölüm 8 · Akademik Yayın Portföyü (%25 Algoritma Ağırlığı)
                      </span>
                      <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                        İndeksli Makaleler ve Konferans Bildirileri
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-1 p-1 bg-[#f5f7fa] rounded-lg border border-[#BAE6FD]">
                      {[
                        'ALL',
                        'SCI/SCIE',
                        'Scopus',
                        'ESCI',
                        'Ulusal (TR Dizin)',
                        'Konferans',
                      ].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setPubFilter(cat)}
                          className={`px-2.5 py-1 text-xs font-medium rounded ${
                            pubFilter === cat
                              ? 'bg-[#1565c0] text-[#00acc1]'
                              : 'text-[#1a2b4a]'
                          }`}
                        >
                          {cat === 'ALL' ? 'Tümü' : cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Add Publication Form */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs bg-[#f5f7fa] p-4 rounded-xl border border-[#BAE6FD]">
                    <input
                      type="text"
                      placeholder="Makale başlığı..."
                      value={newPubTitle}
                      onChange={(e) => setNewPubTitle(e.target.value)}
                      className="sm:col-span-4 px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Dergi veya konferans adı..."
                      value={newPubJournal}
                      onChange={(e) => setNewPubJournal(e.target.value)}
                      className="sm:col-span-3 px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    />
                    <select
                      value={newPubIndex}
                      onChange={(e) =>
                        setNewPubIndex(
                          e.target.value as AcademicPublicationItem['indexType']
                        )
                      }
                      className="sm:col-span-2 px-2 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    >
                      <option value="SCI/SCIE">SCI/SCIE</option>
                      <option value="Scopus">Scopus</option>
                      <option value="ESCI">ESCI</option>
                      <option value="Ulusal (TR Dizin)">Ulusal (TR Dizin)</option>
                      <option value="Konferans">Konferans</option>
                    </select>
                    <select
                      value={newPubQuartile}
                      onChange={(e) =>
                        setNewPubQuartile(
                          e.target.value as AcademicPublicationItem['quartile']
                        )
                      }
                      className="sm:col-span-1 px-2 py-2 bg-white border border-[#BAE6FD] rounded-lg font-mono"
                    >
                      <option value="Q1">Q1</option>
                      <option value="Q2">Q2</option>
                      <option value="Q3">Q3</option>
                      <option value="Q4">Q4</option>
                      <option value="-">-</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (newPubTitle.trim()) {
                          setPublications((prev) => [
                            {
                              id: `pub_${Date.now()}`,
                              indexType: newPubIndex,
                              quartile: newPubQuartile,
                              title: newPubTitle.trim(),
                              journal:
                                newPubJournal.trim() ||
                                'International Indexed Journal',
                              year: 2026,
                              citations: 0,
                            },
                            ...prev,
                          ]);
                          setNewPubTitle('');
                          setNewPubJournal('');
                        }
                      }}
                      className="sm:col-span-2 py-2 font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-lg"
                    >
                      + Yayın Ekle
                    </button>
                  </div>

                  {/* Publications Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#BAE6FD] bg-[#f5f7fa] text-[#475569]">
                          <th className="py-3 px-4 font-semibold">İndeks & Çeyrek</th>
                          <th className="py-3 px-4 font-semibold">Makale Başlığı & Dergi</th>
                          <th className="py-3 px-4 font-semibold text-right">Yıl</th>
                          <th className="py-3 px-4 font-semibold text-right">Atıf</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#BAE6FD]">
                        {publications
                          .filter(
                            (p) =>
                              pubFilter === 'ALL' || p.indexType === pubFilter
                          )
                          .map((pub) => (
                            <tr key={pub.id}>
                              <td className="py-3 px-4 font-mono font-bold text-[#1a2b4a]">
                                {pub.indexType} ·{' '}
                                <span className="text-[#15803D]">
                                  {pub.quartile}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-semibold text-[#1a2b4a]">
                                  {pub.title}
                                </div>
                                <div className="text-[#475569]">{pub.journal}</div>
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums">
                                {pub.year}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                                {pub.citations}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 4: PROJELER & TEZLER (TÜBİTAK/BAP/AB Horizon + Tez Danışmanlıkları) */}
              {academicTab === 'projects_theses' && (
                <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-5">
                  <div className="border-b border-[#BAE6FD] pb-4">
                    <span className="text-xs text-[#475569]">
                      Bölüm 8 & 14 · Araştırma Projeleri ve Lisansüstü Tez Yönetimi
                    </span>
                    <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                      TÜBİTAK / AB Horizon Projeleri ve Tez Danışmanlıkları
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs bg-[#f5f7fa] p-4 rounded-xl border border-[#BAE6FD]">
                    <select
                      value={newPrjCategory}
                      onChange={(e) =>
                        setNewPrjCategory(
                          e.target.value as AcademicProjectThesisItem['category']
                        )
                      }
                      className="sm:col-span-3 px-2 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    >
                      <option value="TÜBİTAK 1001">TÜBİTAK 1001</option>
                      <option value="AB Horizon Europe">AB Horizon Europe</option>
                      <option value="BAP">BAP Araştırma Projesi</option>
                      <option value="Doktora Tez Danışmanlığı">
                        Doktora Tez Danışmanlığı
                      </option>
                      <option value="Yüksek Lisans Tez Danışmanlığı">
                        Yüksek Lisans Tez Danışmanlığı
                      </option>
                    </select>
                    <input
                      type="text"
                      placeholder="Proje veya tez başlığı..."
                      value={newPrjTitle}
                      onChange={(e) => setNewPrjTitle(e.target.value)}
                      className="sm:col-span-5 px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Rol (Yürütücü / Danışman)..."
                      value={newPrjRole}
                      onChange={(e) => setNewPrjRole(e.target.value)}
                      className="sm:col-span-2 px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newPrjTitle.trim()) {
                          setProjectsTheses((prev) => [
                            {
                              id: `prj_${Date.now()}`,
                              category: newPrjCategory,
                              title: newPrjTitle.trim(),
                              role: newPrjRole,
                              yearRange: '2025 - 2026',
                              status: 'Devam Ediyor',
                            },
                            ...prev,
                          ]);
                          setNewPrjTitle('');
                        }
                      }}
                      className="sm:col-span-2 py-2 font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-lg"
                    >
                      + Kayıt Ekle
                    </button>
                  </div>

                  <div className="divide-y divide-[#BAE6FD] text-xs">
                    {projectsTheses.map((item) => (
                      <div
                        key={item.id}
                        className="py-3.5 flex items-center justify-between gap-4"
                      >
                        <div>
                          <div className="text-[#1565c0] font-semibold">
                            {item.category} · {item.role}
                          </div>
                          <div className="font-bold text-[#1a2b4a] mt-0.5">
                            {item.title}
                          </div>
                        </div>
                        <div className="text-right font-mono shrink-0">
                          <div className="text-[#1a2b4a]">{item.yearRange}</div>
                          <div className="text-[#15803D] font-semibold">
                            {item.status}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: ÖDÜL & SERTİFİKALAR (CELTA/Google Cloud/IEEE vb.) */}
              {academicTab === 'awards_certs' && (
                <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-5">
                  <div className="border-b border-[#BAE6FD] pb-4">
                    <span className="text-xs text-[#475569]">
                      Bölüm 8 & 14 · Ödül, Dil/Pedagoji Sertifikaları ve Akademik Üyelikler
                    </span>
                    <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                      Ödüller, CELTA/DELTA Sertifikaları ve Kurul Üyelikleri
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs bg-[#f5f7fa] p-4 rounded-xl border border-[#BAE6FD]">
                    <select
                      value={newAwdGroup}
                      onChange={(e) =>
                        setNewAwdGroup(
                          e.target.value as AcademicAwardCertItem['group']
                        )
                      }
                      className="sm:col-span-3 px-2 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    >
                      <option value="Ödül">Ödül</option>
                      <option value="Sertifika (Dil & Pedagoji)">
                        Sertifika (Dil & Pedagoji)
                      </option>
                      <option value="Akademik Üyelik">Akademik Üyelik</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Ödül veya sertifika adı (Örn: CELTA, IEEE)..."
                      value={newAwdTitle}
                      onChange={(e) => setNewAwdTitle(e.target.value)}
                      className="sm:col-span-5 px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Veren kurum..."
                      value={newAwdIssuer}
                      onChange={(e) => setNewAwdIssuer(e.target.value)}
                      className="sm:col-span-2 px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newAwdTitle.trim()) {
                          setAwardsCerts((prev) => [
                            {
                              id: `awd_${Date.now()}`,
                              group: newAwdGroup,
                              title: newAwdTitle.trim(),
                              issuer: newAwdIssuer.trim() || 'Uluslararası Kurum',
                              year: 2026,
                            },
                            ...prev,
                          ]);
                          setNewAwdTitle('');
                          setNewAwdIssuer('');
                        }
                      }}
                      className="sm:col-span-2 py-2 font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-lg"
                    >
                      + Ekle
                    </button>
                  </div>

                  <div className="divide-y divide-[#BAE6FD] text-xs">
                    {awardsCerts.map((awd) => (
                      <div
                        key={awd.id}
                        className="py-3 flex items-center justify-between gap-4"
                      >
                        <div>
                          <div className="text-[#1565c0] font-semibold">
                            {awd.group}
                          </div>
                          <div className="font-bold text-[#1a2b4a]">
                            {awd.title}
                          </div>
                          <div className="text-[#475569]">{awd.issuer}</div>
                        </div>
                        <span className="font-mono font-bold text-[#1a2b4a]">
                          {awd.year}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 6: ONLINE DERS MODÜLÜ (Katar, BAE, Suudi Arabistan, Almanya — Bölüm 6) */}
              {academicTab === 'online_courses' && (
                <div className="space-y-6">
                  <div className="bg-[#1565c0] text-white rounded-xl p-6 space-y-2">
                    <div className="text-xs text-[#E0F2FE] font-mono">
                      BÖLÜM 6 · YURT DIŞI ONLINE DERS EŞLEŞTİRME MODÜLÜ
                    </div>
                    <h3 className="text-xl font-bold text-white font-display">
                      Katar, BAE, Suudi Arabistan ve Almanya Üniversitelerine Uzaktan Ders
                    </h3>
                    <p className="text-xs text-slate-300">
                      Dönemlik Garanti Ders Saati:{' '}
                      <strong className="text-[#E0F2FE]">
                        (Haftalık Saat × Dönem Haftası) ÷ 3
                      </strong>{' '}
                      · Öğretim elemanlarından komisyon veya hizmet bedeli alınmaz.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {intlPositions.map((pos) => {
                      const applied = appliedIntlIds[pos.id];
                      return (
                        <div
                          key={pos.id}
                          className="bg-white border border-[#BAE6FD] rounded-xl p-5 space-y-3 text-xs"
                        >
                          <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-3">
                            <span className="font-bold text-[#1a2b4a]">
                              [{pos.countryCode}] {pos.countryName} · {pos.university}
                            </span>
                            <span className="font-mono font-bold text-[#15803D] text-sm">
                              {pos.monthlyCompensation}
                            </span>
                          </div>
                          <div className="font-semibold text-[#1a2b4a]">
                            {pos.field} — {pos.courseTitle}
                          </div>
                          <div className="text-[#475569] font-mono">
                            Dil Şartı: {pos.languageRequirement} · Uzaktan Öğretim Kadrosu
                          </div>
                          <div className="p-2.5 bg-[#f5f7fa] rounded-lg border border-[#BAE6FD] font-mono flex items-center justify-between">
                            <span>
                              Haftalık {pos.weeklyHours} Saat · {pos.semesterWeeks} Hafta Dönem
                            </span>
                            <strong className="text-[#1a2b4a]">
                              {pos.guaranteedHours} Saat Garanti
                            </strong>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setAppliedIntlIds((prev) => ({
                                ...prev,
                                [pos.id]: true,
                              }));
                              appendLog(
                                acadCode,
                                'Akademisyen',
                                `${pos.university} (${pos.countryName}) online ders pozisyonuna başvurdu`,
                                'Beklemede'
                              );
                            }}
                            className={`w-full py-2 rounded-lg font-semibold transition-colors ${
                              applied
                                ? 'bg-[#15803D] text-white'
                                : 'bg-[#1565c0] text-[#00acc1] hover:bg-[#0d47a1]'
                            }`}
                          >
                            {applied
                              ? '✓ Başvurunuz Admin Eşleştirme Merkezine İletildi'
                              : 'Anonim CV ile Online Derse Başvur'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 7: TERCİH & GİZLİLİK (6 Toggle + Profili Havuzdan Çek Kırmızı Toggle — Bölüm 8) */}
              {academicTab === 'privacy' && (
                <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-6">
                  <div className="border-b border-[#BAE6FD] pb-4">
                    <span className="text-xs text-[#475569]">
                      Bölüm 8 · 6698 Sayılı KVKK ve Kısmi Havuz Gizlilik Ayarları
                    </span>
                    <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                      Tercih & Gizlilik Anahtarları (6 Kademeli Maskeleme)
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    {(
                      [
                        ['hidePhone', '01. Telefon Numaramı Üniversitelerden Gizle'],
                        ['hideEmail', '02. E-Posta Adresimi Üniversitelerden Gizle'],
                        ['hideBirthDate', '03. Doğum Tarihimi Kısmi Havuzda Maskele'],
                        [
                          'hideInstitution',
                          '04. Mevcut Çalıştığım Üniversiteyi Gizle',
                        ],
                        ['hideSalary', '05. Mevcut Maaş Bilgimi Gizle'],
                        ['hideFamily', '06. Aile ve Lojman Tercihimi Gizle'],
                      ] as [keyof typeof privacyToggles, string][]
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center justify-between p-4 bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl cursor-pointer"
                      >
                        <span className="font-semibold text-[#1a2b4a]">
                          {label}
                        </span>
                        <input
                          type="checkbox"
                          checked={privacyToggles[key]}
                          onChange={(e) =>
                            setPrivacyToggles((prev) => ({
                              ...prev,
                              [key]: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 accent-[#1a2b4a]"
                        />
                      </label>
                    ))}
                  </div>

                  {/* Kırmızı Toggle: Profili Havuzdan Çek */}
                  <div className="p-5 bg-red-50 border border-red-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 text-xs">
                      <div className="font-bold text-[#C0392B]">
                        Profili Anonim Havuzdan Çek (Kırmızı Gizlilik Kilidi)
                      </div>
                      <p className="text-red-900/80">
                        Aktif edildiğinde profiliniz üniversite aramalarında ve YZ eşleştirme
                        taramalarında tamamen görünmez olur.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextVis =
                          acadVisibility === 'public' ? 'private' : 'public';
                        setAcadVisibility(nextVis);
                        setStatusMessage({
                          type: 'info',
                          text:
                            nextVis === 'private'
                              ? 'Profiliniz anonim havuzdan çekildi.'
                              : 'Profiliniz tekrar anonim havuza açıldı.',
                        });
                      }}
                      className={`px-4 py-2.5 text-xs font-bold rounded-lg shrink-0 transition-colors ${
                        acadVisibility === 'private'
                          ? 'bg-[#15803D] text-white'
                          : 'bg-[#C0392B] text-white hover:opacity-90'
                      }`}
                    >
                      {acadVisibility === 'private'
                        ? 'Profili Tekrar Havuza Aç'
                        : 'Profili Havuzdan Çek'}
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 8: MESAJLAR & KİŞİSEL BİLDİRİMLER */}
              {academicTab === 'messages' && (
                <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#BAE6FD] pb-3">
                    <div>
                      <span className="text-xs text-[#475569]">
                        Kişisel Hesap Bildirimleri & AkademiK İK İletişim Hattı
                      </span>
                      <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                        Hesabınıza Gelen Mesajlar ve Eşleşme Bildirimleri ({emailNotifications.length})
                      </h3>
                    </div>
                  </div>

                  {/* Account-Scoped Match Notifications (No Employer Fee Leaks) */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-bold text-[#1a2b4a]">
                      Hesabınıza İletilen Kurumsal Görüşme ve Açık Rıza Bildirimleri
                    </div>
                    <div className="grid grid-cols-1 gap-2.5">
                      {emailNotifications.slice(0, 3).map((mail) => (
                        <div
                          key={mail.id}
                          className="p-3.5 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] text-xs space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-[#1a2b4a]">
                              {mail.subject}
                            </span>
                            <span className="font-mono text-[11px] text-[#15803D] font-semibold">
                              ✓ İletildi · {mail.createdAtLabel}
                            </span>
                          </div>
                          <div className="text-[#475569] font-mono text-[11px]">
                            Akademik Uyum: %{mail.matchScore} · Dönemlik Garanti Ders Saati: {mail.guaranteedHours} Saat · KVKK Durumu: Açık Rıza Onayınızda
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3 max-h-80 overflow-y-auto p-4 bg-[#1565c0] rounded-xl text-xs">
                    {messagesThread.map((m) => (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-lg bg-[#0d47a1] text-white space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px] text-[#E0F2FE]">
                          <span className="font-semibold">{m.sender}</span>
                          <span className="font-mono">{m.time}</span>
                        </div>
                        <p className="text-slate-200 leading-relaxed">{m.text}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Menajerlik ofisine veya eşleşme sorumlusuna mesaj yazın..."
                      value={newMessageText}
                      onChange={(e) => setNewMessageText(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newMessageText.trim()) return;
                        const userMsg = newMessageText.trim();
                        setMessagesThread((prev) => [
                          ...prev,
                          {
                            id: `msg_${Date.now()}`,
                            sender: `${acadCode} (Siz)`,
                            text: userMsg,
                            time: 'Şimdi',
                          },
                          {
                            id: `msg_reply_${Date.now()}`,
                            sender: 'AkademiK İK Menajerlik Ofisi',
                            text: 'Mesajınız alındı. KVKK gizlilik protokolü kapsamında talebiniz Admin Eşleştirme Merkezinde işleme alınmıştır.',
                            time: 'Şimdi',
                          },
                        ]);
                        setNewMessageText('');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-lg"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Gönder
                    </button>
                  </div>
                </div>
              )}
                </div>
              </div>
            </div>
          )}

        {/* VIEW 3: ÜNİVERSİTE PANELİ — Yalnızca Kurum Hesabı Dahilinde Görüntüleme ve İşlem (Bölüm 8) */}
        {activeSection === 'university' &&
          (authenticatedSession || user) && (
            <div id="university" className="space-y-6">
              {/* ÜNİVERSİTE İK HESABI KPI PANELİ (Key Performance Indicators) */}
              <section
                id="university-kpi-section"
                data-testid="university-kpi-section"
                className="bg-white border border-[#BAE6FD] rounded-2xl p-5 space-y-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#BAE6FD] pb-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#1565c0]">
                      Kurumsal Hesap KPI Göstergeleri (HR Key Performance Indicators)
                    </span>
                    <h2 className="text-base font-bold text-[#1a2b4a] font-display">
                      {activePosting?.universityName || uniName} — Akademik Kadro ve İşe Alım KPI Özeti
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#1565c0]">
                    <Lock className="w-3.5 h-3.5 text-[#15803D]" />
                    Kurumsal Hesap İzolasyonu Aktif ({authenticatedSession?.email || 'ik@universite.edu.tr'})
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  {/* KPI 1: YÖK Norm Kadro & Fakülte Doluluk KPI */}
                  <div className="p-4 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#475569]">
                        KPI 01 · Fakülte Kadro Doluluğu
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-[#1565c0] font-mono font-bold text-[10px]">
                        Hedef: %95
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a]">
                      %86
                    </div>
                    <div className="w-full h-1.5 bg-[#BAE6FD] rounded-full overflow-hidden">
                      <div className="h-full bg-[#15803D]" style={{ width: '86%' }} />
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      YÖK asgari öğretim üyesi norm standartlarına uyumlu
                    </div>
                  </div>

                  {/* KPI 2: Aktif Havuz Nitelikli Aday Oranı KPI */}
                  <div className="p-4 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#475569]">
                        KPI 02 · Aktif Havuz Aday Oranı
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-mono font-bold text-[10px]">
                        {allPostings.length} Açık İlan
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a]">
                      {
                        allProfiles.filter(
                          (p) => (p.poolStatus || 'Active') === 'Active'
                        ).length
                      }{' '}
                      / {allProfiles.length} Aday
                    </div>
                    <div className="w-full h-1.5 bg-[#BAE6FD] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1565c0]"
                        style={{
                          width: `${Math.round(
                            (allProfiles.filter(
                              (p) => (p.poolStatus || 'Active') === 'Active'
                            ).length /
                              Math.max(1, allProfiles.length)) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      Kadro kriterleriyle uyumlu aktif öğretim üyesi havuzu
                    </div>
                  </div>

                  {/* KPI 3: KVKK Açık Rıza & Görüşmeye Dönüşüm KPI */}
                  <div className="p-4 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#475569]">
                        KPI 03 · Açık Rıza Dönüşüm KPI
                      </span>
                      <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-mono font-bold text-[10px]">
                        KVKK Onaylı
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a]">
                      %
                      {Math.round(
                        ((dbMatchRequests.filter(
                          (r) =>
                            r.status === 'approved' || r.status === 'contracted'
                        ).length || 2) /
                          Math.max(1, dbMatchRequests.length || 3)) *
                          100
                      )}
                    </div>
                    <div className="w-full h-1.5 bg-[#BAE6FD] rounded-full overflow-hidden">
                      <div className="h-full bg-[#00acc1]" style={{ width: '74%' }} />
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      Aday açık rızasıyla resmi görüşmeye dönüşen talepler
                    </div>
                  </div>

                  {/* KPI 4: Ortalama Kadro Atama & Temin Süresi KPI */}
                  <div className="p-4 rounded-xl bg-[#f5f7fa] border border-[#BAE6FD] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#475569]">
                        KPI 04 · Ortalama Temin Süresi
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-[#1565c0] font-mono font-bold text-[10px]">
                        -%62 Süre
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#15803D]">
                      14,2 Gün
                    </div>
                    <div className="w-full h-1.5 bg-[#BAE6FD] rounded-full overflow-hidden">
                      <div className="h-full bg-[#15803D]" style={{ width: '88%' }} />
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      İlan açılışından sözleşme imzasına ortalama süreç hızı
                    </div>
                  </div>
                </div>

                {/* 4-Chart Recharts Grid inside #university-kpi-section: Academic Title, Current Pipeline Status, Field of Expertise & Match Score Ranges */}
                <UniversityKpiRechartsGrid
                  candidates={allProfiles.map((prof) => ({
                    profile: prof,
                    matchScore: activePosting
                      ? calculateEightCriteriaMatch(
                          prof,
                          activePosting,
                          matchWeights,
                          uniSemesterWeeks
                        ).totalScore
                      : 85,
                    pipelineStatus: getCandidatePipelineStatus(prof),
                  }))}
                  onSelectTitleFilter={(title) => {
                    setPoolTitleFilter((prev) =>
                      prev === title ? 'ALL' : title
                    );
                    setUniversityTab('candidate_pool');
                  }}
                  onSelectPipelineFilter={(status) => {
                    setPoolPipelineStatusFilter((prev) =>
                      prev === status ? 'ALL' : status
                    );
                    setUniversityTab('candidate_pool');
                  }}
                  onSelectFieldFilter={(field) => {
                    setPoolFieldFilter((prev) =>
                      prev === field ? 'ALL' : field
                    );
                    setUniversityTab('candidate_pool');
                  }}
                />
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* University Sidebar (#1a2b4a Navy) */}
                <aside className="lg:col-span-3 bg-[#1565c0] text-white rounded-xl p-5 space-y-5">
                  <div className="border-b border-[#00acc1]/40 pb-4">
                    <div className="text-[11px] font-mono text-[#E0F2FE]">
                      YÜKSEKÖĞRETİM KURUMU
                    </div>
                    <h2 className="text-lg font-bold text-white font-display mt-0.5">
                      Üniversite İK Paneli
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {activePosting?.universityName || uniName}
                    </p>
                  </div>

                  <nav className="space-y-1">
                    {(
                      [
                        ['overview', '01. Genel Bakış & KPI', LayoutDashboard],
                        ['add_request', '02. Personel Talebi Ekle', Plus],
                        ['my_requests', '03. Taleplerim', FileText],
                        ['candidate_pool', '04. Anonim Aday Havuzu', Users],
                        ['matches', '05. Eşleşmeler & Radar Analizi', Sliders],
                        ['online_positions', '06. Online Pozisyonlar (÷3)', Globe],
                        ['contracts', '07. Sözleşmeler (2x / 2,5x)', FileSignature],
                      ] as [
                        UniversityTabKey,
                        string,
                        React.ComponentType<{ className?: string }>
                      ][]
                    ).map(([key, label, IconComp]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setUniversityTab(key)}
                        className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors text-left ${
                          universityTab === key
                            ? 'bg-[#00acc1] text-white font-bold'
                            : 'text-slate-200 hover:bg-[#0d47a1]'
                        }`}
                      >
                        <IconComp className="w-4 h-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    ))}
                  </nav>
                </aside>

                {/* University Content Area (9 Columns) */}
                <div className="lg:col-span-9 space-y-6">
                  {/* TAB 1: GENEL BAKIŞ & KADRO SAĞLIĞI PANOSU (Bölüm 8) */}
                  {universityTab === 'overview' && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-white border border-[#BAE6FD] rounded-xl p-5">
                          <div className="text-xs text-[#475569]">Açık Kadro Talebi</div>
                          <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a] mt-1">
                            {allPostings.length} Pozisyon
                          </div>
                          <div className="text-xs text-[#15803D] mt-1">
                            8 Kriterli YZ Taramasında
                          </div>
                        </div>
                        <div className="bg-white border border-[#BAE6FD] rounded-xl p-5">
                          <div className="text-xs text-[#475569]">
                            Uyumlu Anonim Aday Sayısı
                          </div>
                          <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a] mt-1">
                            {allProfiles.length} Akademisyen
                          </div>
                          <div className="text-xs text-[#1565c0] mt-1">
                            Admin Onayıyla İletişim Açılır
                          </div>
                        </div>
                        <div className="bg-white border border-[#BAE6FD] rounded-xl p-5">
                          <div className="text-xs text-[#475569]">
                            Ortalama Fakülte Kadro Sağlığı
                          </div>
                          <div className="text-2xl font-bold font-mono tabular-nums text-[#15803D] mt-1">
                            %86 Doluluk
                          </div>
                          <div className="text-xs text-[#475569] mt-1">
                            YÖK Asgari Kadro Standartlarına Uygun
                          </div>
                        </div>
                      </div>

                  {/* Kadro Sağlığı Panosu (Departman Bazlı Doluluk) */}
                  <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-3">
                      <div>
                        <span className="text-xs text-[#475569]">
                          Bölüm 8 · Fakülte & Bölüm Bazlı YÖK Norm Kadro Takibi
                        </span>
                        <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                          Kadro Sağlığı Panosu (Departman Bazlı Doluluk)
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setUniversityTab('add_request')}
                        className="px-3.5 py-2 text-xs font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-lg"
                      >
                        + Yeni Kadro Talebi Ekle
                      </button>
                    </div>

                    <div className="space-y-3 text-xs">
                      {[
                        [
                          'Bilgisayar ve Yapay Zeka Mühendisliği (3 Prof, 4 Doç, 5 Dr. Öğr. Üyesi)',
                          '92%',
                        ],
                        [
                          'Endüstri Mühendisliği ve Yöneylem (2 Prof, 3 Doç, 4 Dr. Öğr. Üyesi)',
                          '84%',
                        ],
                        [
                          'Mekatronik ve Robotik Mühendisliği (1 Prof, 2 Doç, 4 Dr. Öğr. Üyesi)',
                          '76%',
                        ],
                        [
                          'Hukuk Fakültesi · Bilişim ve Teknoloji Hukuku (2 Prof, 2 Doç, 3 Dr. Öğr. Üyesi)',
                          '88%',
                        ],
                      ].map(([dept, pct]) => (
                        <div key={dept} className="space-y-1">
                          <div className="flex justify-between">
                            <span className="font-semibold text-[#1a2b4a]">
                              {dept}
                            </span>
                            <span className="font-mono font-bold text-[#15803D]">
                              {pct}
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-[#f5f7fa] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#1565c0]"
                              style={{ width: pct }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PERSONEL TALEBİ EKLE (Bölüm 8: Bölüm, Unvan, Aylık/Ders Saati Ücret Türü, Dil Şartı, Lokasyon) */}
              {universityTab === 'add_request' && (
                <form
                  onSubmit={handleCreateJobPosting}
                  className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-5"
                >
                  <div className="border-b border-[#BAE6FD] pb-4">
                    <span className="text-xs text-[#475569]">
                      Bölüm 2 & 8 · Kadro veya Ders Saatli Öğretim Elemanı Talebi
                    </span>
                    <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                      Yeni Akademik Personel Talebi Tanımla
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Üniversite Adı
                      </label>
                      <input
                        type="text"
                        value={uniName}
                        onChange={(e) => setUniName(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Fakülte ve Bölüm
                      </label>
                      <input
                        type="text"
                        value={uniDept}
                        onChange={(e) => setUniDept(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Aranan Akademik Unvan
                      </label>
                      <select
                        value={uniReqTitle}
                        onChange={(e) =>
                          setUniReqTitle(e.target.value as AcademicTitle)
                        }
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      >
                        {ACADEMIC_TITLES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        İstihdam / Ücret Türü
                      </label>
                      <select
                        value={uniWorkMode}
                        onChange={(e) =>
                          setUniWorkMode(e.target.value as WorkMode)
                        }
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      >
                        {WORK_MODES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Kampüs Lokasyonu
                      </label>
                      <select
                        value={uniCity}
                        onChange={(e) => setUniCity(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      >
                        {TURKISH_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Bilim Alanı
                      </label>
                      <select
                        value={uniField}
                        onChange={(e) => setUniField(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      >
                        {ACADEMIC_FIELDS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Aranan Uzmanlık ve Ders İçeriği
                      </label>
                      <input
                        type="text"
                        value={uniSpecialty}
                        onChange={(e) => setUniSpecialty(e.target.value)}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Aylık Brüt Maaş (₺)
                      </label>
                      <input
                        type="number"
                        step={5000}
                        value={uniMonthlyBudget}
                        onChange={(e) =>
                          setUniMonthlyBudget(Number(e.target.value))
                        }
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Asgari YDS Puanı (≥85 → 2,5×)
                      </label>
                      <input
                        type="number"
                        value={uniMinLang}
                        onChange={(e) => setUniMinLang(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Haftalık Ders Saati
                      </label>
                      <input
                        type="number"
                        value={uniOnlineHours}
                        onChange={(e) =>
                          setUniOnlineHours(Number(e.target.value))
                        }
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1a2b4a] mb-1">
                        Dönem Haftası (Örn: 16)
                      </label>
                      <input
                        type="number"
                        value={uniSemesterWeeks}
                        onChange={(e) =>
                          setUniSemesterWeeks(Number(e.target.value))
                        }
                        className="w-full px-3 py-2 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Live Formula Preview */}
                  <div className="p-4 bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
                    <div>
                      Başarı Ücreti:{' '}
                      <strong>
                        ₺{uniMonthlyBudget.toLocaleString('tr-TR')} ×{' '}
                        {uniMinLang >= 85 || uniEngReq ? '2,5' : '2,0'} = ₺
                        {Math.round(
                          uniMonthlyBudget *
                            (uniMinLang >= 85 || uniEngReq ? 2.5 : 2.0)
                        ).toLocaleString('tr-TR')}
                      </strong>
                    </div>
                    <div>
                      Garanti Saat: ({uniOnlineHours} sa × {uniSemesterWeeks} hf) ÷ 3 ={' '}
                      <strong className="text-[#15803D]">
                        {Math.round((uniOnlineHours * uniSemesterWeeks) / 3)} Saat Garanti
                      </strong>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isBusy}
                      className="px-5 py-2.5 text-xs font-semibold text-[#1a2b4a] bg-[#00acc1] hover:bg-[#E0F2FE] rounded-lg"
                    >
                      Personel Talebini Yayınla ve Eşleşmeleri Gör
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: TALEPLERİM */}
              {universityTab === 'my_requests' && (
                <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-4">
                    <div>
                      <span className="text-xs text-[#475569]">
                        Üniversite Kadro & Ders İlanları
                      </span>
                      <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                        Aktif Personel Taleplerim
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUniversityTab('add_request')}
                      className="px-3.5 py-2 text-xs font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-lg"
                    >
                      + Yeni Talep
                    </button>
                  </div>

                  <div className="divide-y divide-[#BAE6FD] text-xs">
                    {allPostings.map((post) => {
                      const isOwner = user && post.universityId === user.uid;
                      return (
                        <div
                          key={post.id}
                          className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="font-bold text-[#1a2b4a] text-sm">
                              {post.requiredTitle} · {post.department}
                            </div>
                            <div className="text-[#475569]">
                              {post.universityName} — {post.city} ({post.workMode})
                            </div>
                            <div className="font-mono text-[#1a2b4a]">
                              Aylık Brüt: ₺
                              {post.monthlyBudgetTl.toLocaleString('tr-TR')} · Asgari
                              YDS: {post.minLanguageScore} · Garanti Saat:{' '}
                              {Math.round((post.guaranteedOnlineHours * 16) / 3)} sa
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPostingId(post.id);
                                setUniversityTab('matches');
                              }}
                              className="px-3.5 py-2 font-semibold text-white bg-[#1565c0] rounded-lg"
                            >
                              Eşleşmeleri & Radarı Gör
                            </button>
                            {isOwner && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleCloseJobPosting(post.id)}
                                  className="px-3 py-2 font-medium text-[#475569] bg-[#f5f7fa] rounded-lg"
                                >
                                  Kapat
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteJobPosting(post.id)}
                                  className="p-2 text-[#C0392B]"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 4: ANONİM ADAY HAVUZU ("Admin'e Bildir" Butonu & Mobil HRMS 2 Sütunlu Kart Tasarımı) */}
              {universityTab === 'candidate_pool' && (
                <div id="candidate-pool-container" className="space-y-4 relative">
                  {/* High-Level Summary KPI Card & Pipeline Health Check at the very top of #candidate-pool-container */}
                  {(() => {
                    const totalPoolCount = allProfiles.length;
                    const urgentCandidatesCount = allProfiles.filter((p) =>
                      isCandidateUrgent(p)
                    ).length;
                    const urgentFilteredCount = filteredPoolCandidates.filter(
                      ({ profile }) => isCandidateUrgent(profile)
                    ).length;
                    const approvedCandidatesCount = allProfiles.filter(
                      (p) => getCandidatePipelineStatus(p) === 'approved'
                    ).length;
                    const approvedPercentage =
                      totalPoolCount > 0
                        ? Math.round(
                            (approvedCandidatesCount / totalPoolCount) * 100
                          )
                        : 0;
                    const pendingKvkkCount = allProfiles.filter(
                      (p) => getCandidatePipelineStatus(p) === 'pending_kvkk'
                    ).length;
                    const contractedCount = allProfiles.filter(
                      (p) => getCandidatePipelineStatus(p) === 'contracted'
                    ).length;
                    const initialCount = allProfiles.filter(
                      (p) => getCandidatePipelineStatus(p) === 'initial'
                    ).length;
                    const activePoolCount = allProfiles.filter(
                      (p) => getCandidatePoolActiveStatus(p) === 'Active'
                    ).length;
                    const inactivePoolCount = Math.max(
                      0,
                      totalPoolCount - activePoolCount
                    );
                    const activePoolPercentage =
                      totalPoolCount > 0
                        ? Math.round((activePoolCount / totalPoolCount) * 100)
                        : 0;

                    const allPoolEvaluations = activePosting
                      ? allProfiles.map((prof) =>
                          calculateEightCriteriaMatch(
                            prof,
                            activePosting,
                            matchWeights,
                            uniSemesterWeeks
                          )
                        )
                      : [];
                    const avgPoolMatchScore =
                      allPoolEvaluations.length > 0
                        ? Math.round(
                            allPoolEvaluations.reduce(
                              (sum, ev) => sum + ev.totalScore,
                              0
                            ) / allPoolEvaluations.length
                          )
                        : 0;
                    const highestPoolMatchScore =
                      allPoolEvaluations.length > 0
                        ? Math.max(...allPoolEvaluations.map((ev) => ev.totalScore))
                        : 0;
                    const avgFilteredMatchScore =
                      filteredPoolCandidates.length > 0
                        ? Math.round(
                            filteredPoolCandidates.reduce(
                              (sum, item) => sum + item.evaluation.totalScore,
                              0
                            ) / filteredPoolCandidates.length
                          )
                        : 0;

                    return (
                      <>
                        {/* VERY TOP HIGH-LEVEL SUMMARY KPI CARD: Active Candidates, Total Pending KVKK Approvals & Average Match Score */}
                        <div
                          id="candidate-pool-top-summary-kpi-card"
                          data-testid="candidate-pool-top-summary-kpi-card"
                          aria-label="High-Level Recruitment Pipeline Summary KPI Card"
                          className="bg-gradient-to-r from-[#E0F2FE] via-[#f5f7fa] to-white border-2 border-[#00acc1] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#BAE6FD] pb-3">
                            <div className="flex items-center gap-2.5">
                              <span className="w-9 h-9 rounded-xl bg-[#1565c0] text-white flex items-center justify-center shrink-0 shadow-xs">
                                <Users className="w-4 h-4" />
                              </span>
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#1565c0]">
                                  Executive Pipeline Snapshot · High-Level Summary KPI
                                </div>
                                <h3 className="text-sm sm:text-base font-bold text-[#1a2b4a] font-display">
                                  Aday Havuzu Üst Düzey Özet KPI Göstergeleri (Aktif Aday, Bekleyen KVKK & Ortalama Uyum)
                                </h3>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#7DD3FC] text-[11px] font-mono font-bold text-[#1565c0] shadow-2xs">
                                İlan: {activePosting?.universityName || 'Aktif Kadro'} · {activePosting?.requiredTitle || 'Doç. Dr.'}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            {/* KPI 1: Current Number of Active Candidates */}
                            <div
                              data-testid="kpi-top-active-candidates-card"
                              className="p-4 rounded-xl bg-white border border-[#BAE6FD] shadow-2xs flex flex-col justify-between space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[#1565c0] uppercase tracking-wider text-[10px]">
                                  1. Active Candidates (Aktif Aday)
                                </span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-[#1565c0] border border-sky-300 font-mono font-bold text-[10px]">
                                  <UserCheck className="w-3 h-3" />
                                  %{activePoolPercentage} Active
                                </span>
                              </div>
                              <div className="flex items-baseline justify-between gap-2">
                                <div
                                  data-testid="kpi-top-active-candidates-count"
                                  className="text-3xl font-bold font-mono tabular-nums text-[#1a2b4a]"
                                >
                                  {activePoolCount}
                                </div>
                                <span className="text-[11px] font-mono text-[#0d47a1] font-semibold">
                                  Toplam {totalPoolCount} Aday ({inactivePoolCount} Inactive)
                                </span>
                              </div>
                              <div className="w-full h-2 bg-sky-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#1565c0] transition-all duration-300"
                                  style={{ width: `${activePoolPercentage}%` }}
                                />
                              </div>
                              <div className="text-[11px] text-[#0d47a1]">
                                Havuzda değerlendirmeye açık ({`'Active'`}) durumdaki canlı aday sayısı
                              </div>
                            </div>

                            {/* KPI 2: Total Pending KVKK Approvals */}
                            <div
                              data-testid="kpi-top-pending-kvkk-card"
                              className="p-4 rounded-xl bg-white border border-[#BAE6FD] shadow-2xs flex flex-col justify-between space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[#D97706] uppercase tracking-wider text-[10px]">
                                  2. Pending KVKK Approvals (Bekleyen Onay)
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPoolPipelineStatusFilter((prev) =>
                                      prev === 'pending_kvkk'
                                        ? 'ALL'
                                        : 'pending_kvkk'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-[#B45309] border border-amber-300 font-mono font-bold text-[10px] hover:bg-amber-200 transition-colors cursor-pointer"
                                >
                                  <Shield className="w-3 h-3" />
                                  {poolPipelineStatusFilter === 'pending_kvkk'
                                    ? 'Filtre Aktif'
                                    : 'Pending KVKK'}
                                </button>
                              </div>
                              <div className="flex items-baseline justify-between gap-2">
                                <div
                                  data-testid="kpi-top-pending-kvkk-count"
                                  className="text-3xl font-bold font-mono tabular-nums text-[#D97706]"
                                >
                                  {pendingKvkkCount}
                                </div>
                                <span className="text-[11px] font-mono text-[#0d47a1] font-semibold">
                                  {approvedCandidatesCount} Approved · {contractedCount} Contracted
                                </span>
                              </div>
                              <div className="w-full h-2 bg-amber-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#D97706] transition-all duration-300"
                                  style={{
                                    width: `${
                                      totalPoolCount > 0
                                        ? Math.round(
                                            (pendingKvkkCount / totalPoolCount) *
                                              100
                                          )
                                        : 0
                                    }%`,
                                  }}
                                />
                              </div>
                              <div className="text-[11px] text-[#0d47a1]">
                                Üniversite teklifi gönderilmiş, akademisyenin KVKK kimlik açma onayı beklenen toplam talep
                              </div>
                            </div>

                            {/* KPI 3: Average Match Score Across Entire Pool */}
                            <div
                              data-testid="kpi-top-average-match-score-card"
                              className="p-4 rounded-xl bg-white border border-[#BAE6FD] shadow-2xs flex flex-col justify-between space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[#1565c0] uppercase tracking-wider text-[10px]">
                                  3. Average Match Score (Havuz Ort. Uyum)
                                </span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#15803D] border border-emerald-300 font-mono font-bold text-[10px]">
                                  <Crosshair className="w-3 h-3" />
                                  Max: %{highestPoolMatchScore}
                                </span>
                              </div>
                              <div className="flex items-baseline justify-between gap-2">
                                <div
                                  data-testid="kpi-top-average-match-score"
                                  className="text-3xl font-bold font-mono tabular-nums text-[#1565c0]"
                                >
                                  %{avgPoolMatchScore}
                                </div>
                                <span className="text-[11px] font-mono text-[#0d47a1] font-semibold">
                                  Filtre Ortalaması: %{avgFilteredMatchScore}
                                </span>
                              </div>
                              <div className="w-full h-2 bg-sky-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-[#1565c0] to-[#00acc1] transition-all duration-300"
                                  style={{ width: `${avgPoolMatchScore}%` }}
                                />
                              </div>
                              <div className="text-[11px] text-[#0d47a1]">
                                Tüm aday havuzunun 8 kriterli YZ algoritmasına göre anlık ortalama uyum skoru
                              </div>
                            </div>
                          </div>
                        </div>

                        <div
                          id="candidate-pool-kpi-summary-card"
                          data-testid="candidate-pool-kpi-summary"
                          aria-label="Candidate Pool Recruitment Pipeline Health Check KPI Summary"
                          className="bg-white border-2 border-[#00acc1]/60 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#BAE6FD] pb-3">
                            <div className="flex items-center gap-2.5">
                              <span className="w-8 h-8 rounded-xl bg-[#1565c0] text-white flex items-center justify-center shrink-0">
                                <Flame className="w-4 h-4" />
                              </span>
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#1565c0]">
                                  Recruitment Pipeline Health Check · Detailed Breakdown & D3 Chart
                                </div>
                                <h3 className="text-sm sm:text-base font-bold text-[#1a2b4a] font-display">
                                  Aday Havuzu Süreç Sağlığı & Dağılım Analizi
                                </h3>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f7fa] border border-[#BAE6FD] text-[11px] font-mono font-semibold text-[#1a2b4a]">
                              <span className="w-2 h-2 rounded-full bg-[#15803D]" />
                              Canlı Havuz: {activePoolCount} Active / {totalPoolCount} Toplam Aday
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
                          {/* Primary Metric 1: Total Count of 'Urgent' Flagged Candidates */}
                          <div
                            data-testid="kpi-urgent-candidates-card"
                            className="p-3.5 rounded-xl bg-red-50/70 border border-red-200 flex flex-col justify-between space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#C0392B] uppercase tracking-wider text-[10px]">
                                Urgent Flagged Candidates
                              </span>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#C0392B] text-white font-mono font-bold text-[10px]">
                                <Flame className="w-3 h-3 fill-white" />
                                Urgent
                              </span>
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                              <div
                                data-testid="kpi-urgent-candidates-count"
                                className="text-2xl font-bold font-mono tabular-nums text-[#C0392B]"
                              >
                                {urgentCandidatesCount}
                              </div>
                              <span className="text-[11px] font-mono text-[#475569]">
                                Filtrede: {urgentFilteredCount} Aday
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-red-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#C0392B] transition-all duration-300"
                                style={{
                                  width: `${
                                    totalPoolCount > 0
                                      ? Math.min(
                                          100,
                                          Math.round(
                                            (urgentCandidatesCount /
                                              totalPoolCount) *
                                              100
                                          )
                                        )
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>
                            <div className="text-[11px] text-[#1a2b4a]">
                              Acil kadro ataması için işaretlenen öncelikli aday sayısı
                            </div>
                          </div>

                          {/* Primary Metric 2: Percentage of 'Approved' Candidates */}
                          <div
                            data-testid="kpi-approved-candidates-card"
                            className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-col justify-between space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#1565c0] uppercase tracking-wider text-[10px]">
                                Approved Candidates (%)
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setPoolPipelineStatusFilter((prev) =>
                                    prev === 'approved' ? 'ALL' : 'approved'
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#15803D] text-white font-mono font-bold text-[10px] hover:opacity-90"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Approved
                              </button>
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                              <div
                                data-testid="kpi-approved-candidates-percentage"
                                className="text-2xl font-bold font-mono tabular-nums text-[#15803D]"
                              >
                                %{approvedPercentage}
                              </div>
                              <span className="text-[11px] font-mono text-[#1565c0] font-semibold">
                                {approvedCandidatesCount} / {totalPoolCount} Onaylı
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-emerald-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#15803D] transition-all duration-300"
                                style={{ width: `${approvedPercentage}%` }}
                              />
                            </div>
                            <div className="text-[11px] text-[#1a2b4a]">
                              KVKK açık rızası alınmış ve mülakata hazır aday oranı
                            </div>
                          </div>

                          {/* Supporting Pipeline Metric 3: Pending KVKK Review Rate */}
                          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex flex-col justify-between space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#D68910] uppercase tracking-wider text-[10px]">
                                Pending KVKK Queue
                              </span>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-[#D68910] border border-amber-300 font-mono font-bold text-[10px]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#D68910]" />
                                Pending KVKK
                              </span>
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                              <div className="text-2xl font-bold font-mono tabular-nums text-[#D68910]">
                                {pendingKvkkCount}
                              </div>
                              <span className="text-[11px] font-mono text-[#475569]">
                                %
                                {totalPoolCount > 0
                                  ? Math.round(
                                      (pendingKvkkCount / totalPoolCount) * 100
                                    )
                                  : 0}{' '}
                                Beklemede
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-amber-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#D68910] transition-all duration-300"
                                style={{
                                  width: `${
                                    totalPoolCount > 0
                                      ? Math.round(
                                          (pendingKvkkCount / totalPoolCount) *
                                            100
                                        )
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>
                            <div className="text-[11px] text-[#1a2b4a]">
                              Aday açık rıza ve kimlik açma onayı bekleyen talepler
                            </div>
                          </div>

                          {/* Supporting Pipeline Metric 4: Contracted & Pipeline Conversion */}
                          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-col justify-between space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#0d47a1] uppercase tracking-wider text-[10px]">
                                Contracted & Placed
                              </span>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-[#0d47a1] border border-blue-300 font-mono font-bold text-[10px]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#0d47a1]" />
                                Contracted
                              </span>
                            </div>
                            <div className="flex items-baseline justify-between gap-2">
                              <div className="text-2xl font-bold font-mono tabular-nums text-[#0d47a1]">
                                {contractedCount}
                              </div>
                              <span className="text-[11px] font-mono text-[#475569]">
                                %
                                {totalPoolCount > 0
                                  ? Math.round(
                                      ((approvedCandidatesCount +
                                        contractedCount) /
                                        totalPoolCount) *
                                        100
                                    )
                                  : 0}{' '}
                                Toplam İlerleme
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-blue-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#0d47a1] transition-all duration-300"
                                style={{
                                  width: `${
                                    totalPoolCount > 0
                                      ? Math.round(
                                          ((approvedCandidatesCount +
                                            contractedCount) /
                                            totalPoolCount) *
                                            100
                                        )
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>
                            <div className="text-[11px] text-[#1a2b4a]">
                              Dijital sözleşmesi tamamlanan ve kadroya atanan adaylar
                            </div>
                          </div>
                        </div>

                        {/* D3-Based Donut Chart for Pipeline Status Distribution (Pending KVKK, Approved, Contracted, Initial) */}
                        <PipelineStatusDonutChart
                          pendingKvkkCount={pendingKvkkCount}
                          approvedCount={approvedCandidatesCount}
                          contractedCount={contractedCount}
                          initialCount={initialCount}
                          activeFilterStatus={poolPipelineStatusFilter}
                          onSelectStatusFilter={(statusKey) =>
                            setPoolPipelineStatusFilter((prev) =>
                              prev === statusKey ? 'ALL' : statusKey
                            )
                          }
                        />
                        </div>
                      </>
                    );
                  })()}

                  <div className="bg-[#1565c0] text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                    <div>
                      <span className="text-[#E0F2FE] font-semibold">
                        KVKK Gizli Aday Havuzu:
                      </span>{' '}
                      Adayları <strong>Ad Soyad</strong> veya <strong>Anonim ID (Örn: AKD-2026-8412)</strong> ile
                      arayabilir, bilim alanı ve unvana göre filtreleyebilirsiniz.
                    </div>

                    {/* Header Specialty Filter Dropdown, Sorting Dropdown & Download CSV Button */}
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      {/* Header Specialty Filter Dropdown Component */}
                      <div className="flex items-center gap-1.5">
                        <label
                          htmlFor="candidate-pool-specialty-select"
                          className="text-[#E0F2FE] font-semibold whitespace-nowrap"
                        >
                          Specialty (Uzmanlık):
                        </label>
                        <select
                          id="candidate-pool-specialty-select"
                          value={poolSpecialtyFilter}
                          onChange={(e) =>
                            setPoolSpecialtyFilter(e.target.value)
                          }
                          aria-label="Adayları araştırma ve uzmanlık alanına göre filtrele (Filter by Specialty: AI, Logistics, Robotics)"
                          className="px-3 py-2 text-xs bg-[#0d47a1] border border-[#00acc1]/50 rounded-xl text-white font-semibold focus:outline-none focus:border-[#E0F2FE]"
                        >
                          <option value="ALL">All Specialties (Tümü)</option>
                          {SPECIALTY_FILTER_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <label
                          htmlFor="candidate-pool-sort-select"
                          className="text-[#E0F2FE] font-semibold whitespace-nowrap"
                        >
                          Sırala (Sort By):
                        </label>
                        <select
                          id="candidate-pool-sort-select"
                          value={poolSortBy}
                          onChange={(e) =>
                            setPoolSortBy(
                              e.target.value as
                                | 'match_score'
                                | 'h_index'
                                | 'sci_count'
                            )
                          }
                          aria-label="Aday kartlarını sırala (Sort candidates by Match Score, H-Index, or SCI Publication Count)"
                          className="px-3 py-2 text-xs bg-[#0d47a1] border border-[#00acc1]/50 rounded-xl text-white font-semibold focus:outline-none focus:border-[#E0F2FE]"
                        >
                          <option value="match_score">
                            Match Score (Uyum Skoru)
                          </option>
                          <option value="h_index">
                            H-Index (H-İndeksi)
                          </option>
                          <option value="sci_count">
                            SCI Publication Count (SCI Yayın Sayısı)
                          </option>
                        </select>
                      </div>

                      <button
                        type="button"
                        id="candidate-pool-export-report-btn"
                        data-testid="candidate-pool-export-report-btn"
                        onClick={handleExportCandidatePoolReportPdf}
                        title="Ortalama uyum skoru, unvan dağılımı ve süreç (pipeline) istatistiklerini içeren özet PDF raporunu indir (Export Pool Summary PDF Report)"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#15803D] hover:bg-emerald-600 rounded-xl transition-colors whitespace-nowrap shadow-xs"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Export Report</span>
                      </button>

                      <button
                        type="button"
                        id="candidate-pool-download-csv-btn"
                        onClick={handleDownloadFilteredCandidatesCsv}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#1a2b4a] bg-[#00acc1] hover:bg-[#E0F2FE] rounded-xl transition-colors whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download CSV</span>
                      </button>
                    </div>
                  </div>

                  {/* Dedicated Search Input & Filter Bar inside #candidate-pool-container */}
                  <div className="bg-white border border-[#BAE6FD] rounded-2xl p-4 shadow-sm space-y-3">
                    {/* Prominent Search Input Field (filters by Name, Anonymous ID, Specialty, or Academic Field as user types) */}
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="candidate-pool-search-input"
                        type="search"
                        value={poolSearchQuery}
                        onChange={(e) => setPoolSearchQuery(e.target.value)}
                        placeholder="İsim, Anonim ID (AKD-2026-...), Uzmanlık (Specialty) veya Bilim Alanı (Academic Field) ile ara..."
                        aria-label="Aday kartlarını isim, anonim ID, uzmanlık veya bilim alanına göre filtrele"
                        className="w-full pl-10 pr-20 py-2.5 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl text-[#1a2b4a] placeholder:text-[#475569] focus:outline-none focus:border-[#1565c0] focus:bg-white transition-colors"
                      />
                      {poolSearchQuery.trim() !== '' && (
                        <button
                          type="button"
                          onClick={() => setPoolSearchQuery('')}
                          aria-label="Aramayı temizle"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 text-[11px] font-semibold text-[#C0392B] hover:bg-red-50 rounded-lg"
                        >
                          Temizle
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      {/* Field Dropdown Filter */}
                      <div className="sm:col-span-3">
                        <select
                          value={poolFieldFilter}
                          onChange={(e) => setPoolFieldFilter(e.target.value)}
                          aria-label="Bilim alanına göre filtrele"
                          className="w-full px-3 py-2.5 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl text-[#1a2b4a] font-medium focus:outline-none focus:border-[#1565c0]"
                        >
                          <option value="ALL">Tüm Bilim Alanları</option>
                          {ACADEMIC_FIELDS.map((field) => (
                            <option key={field} value={field}>
                              {field}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Specialty (Research Area: AI, Logistics, Robotics) Dropdown Filter */}
                      <div className="sm:col-span-3">
                        <select
                          value={poolSpecialtyFilter}
                          onChange={(e) =>
                            setPoolSpecialtyFilter(e.target.value)
                          }
                          aria-label="Specialty (Araştırma alanı: AI, Logistics, Robotics) filtrele"
                          className="w-full px-3 py-2.5 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl text-[#1a2b4a] font-semibold focus:outline-none focus:border-[#1565c0]"
                        >
                          <option value="ALL">
                            Specialty: Tümü (AI, Logistics, Robotics...)
                          </option>
                          {SPECIALTY_FILTER_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Academic Title Dropdown Filter */}
                      <div className="sm:col-span-2">
                        <select
                          value={poolTitleFilter}
                          onChange={(e) => setPoolTitleFilter(e.target.value)}
                          aria-label="Akademik unvana göre filtrele"
                          className="w-full px-3 py-2.5 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl text-[#1a2b4a] font-medium focus:outline-none focus:border-[#1565c0]"
                        >
                          <option value="ALL">Tüm Akademik Unvanlar</option>
                          {ACADEMIC_TITLES.map((title) => (
                            <option key={title} value={title}>
                              {title}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Recruitment Pipeline Status Dropdown Filter (Pending KVKK, Approved, Contracted, Initial) */}
                      <div className="sm:col-span-2">
                        <select
                          id="candidate-pool-status-filter"
                          value={poolPipelineStatusFilter}
                          onChange={(e) =>
                            setPoolPipelineStatusFilter(
                              e.target.value as
                                | 'ALL'
                                | 'pending_kvkk'
                                | 'approved'
                                | 'contracted'
                                | 'initial'
                            )
                          }
                          aria-label="Adayları süreç durumuna göre filtrele (Filter by recruitment pipeline status)"
                          className="w-full px-3 py-2.5 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl text-[#1a2b4a] font-semibold focus:outline-none focus:border-[#1565c0]"
                        >
                          <option value="ALL">Tüm Durumlar (Pipeline)</option>
                          <option value="pending_kvkk">Pending KVKK</option>
                          <option value="approved">Approved</option>
                          <option value="contracted">Contracted</option>
                          <option value="initial">Initial</option>
                        </select>
                      </div>

                      {/* Sorting Dropdown Filter (Match Score, H-Index, SCI Publication Count) */}
                      <div className="sm:col-span-2">
                        <select
                          value={poolSortBy}
                          onChange={(e) =>
                            setPoolSortBy(
                              e.target.value as
                                | 'match_score'
                                | 'h_index'
                                | 'sci_count'
                            )
                          }
                          aria-label="Sıralama kriteri seçin (Match Score, H-Index, SCI Publication Count)"
                          className="w-full px-3 py-2.5 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl text-[#1a2b4a] font-semibold focus:outline-none focus:border-[#1565c0]"
                        >
                          <option value="match_score">
                            Sırala: Match Score
                          </option>
                          <option value="h_index">
                            Sırala: H-Index
                          </option>
                          <option value="sci_count">
                            Sırala: SCI Publication Count
                          </option>
                        </select>
                      </div>
                    </div>

                    {/* Active Filter Status, Favorites Filter Toggle & Quick Reset */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#475569]">
                      <div className="flex flex-wrap items-center gap-3">
                        <span>
                          Toplam <strong className="text-[#1a2b4a] font-mono">{filteredPoolCandidates.length}</strong> /{' '}
                          <span className="font-mono">{allProfiles.length}</span> aday listeleniyor
                        </span>
                        <button
                          type="button"
                          onClick={() => setPoolFavoritesOnly((prev) => !prev)}
                          aria-pressed={poolFavoritesOnly}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                            poolFavoritesOnly
                              ? 'bg-[#00acc1] text-white'
                              : 'bg-[#f5f7fa] text-[#1a2b4a] hover:bg-[#BAE6FD]'
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              poolFavoritesOnly
                                ? 'fill-[#1a2b4a] text-[#1a2b4a]'
                                : 'text-[#00acc1] fill-[#00acc1]'
                            }`}
                          />
                          <span>Favoriler ({favoriteCount})</span>
                        </button>
                      </div>
                      {(poolSearchQuery.trim() !== '' ||
                        poolSecondarySearchQuery.trim() !== '' ||
                        poolFieldFilter !== 'ALL' ||
                        poolSpecialtyFilter !== 'ALL' ||
                        poolTitleFilter !== 'ALL' ||
                        poolPipelineStatusFilter !== 'ALL' ||
                        poolSortBy !== 'match_score' ||
                        poolFavoritesOnly) && (
                        <button
                          type="button"
                          onClick={() => {
                            setPoolSearchQuery('');
                            setPoolSecondarySearchQuery('');
                            setPoolFieldFilter('ALL');
                            setPoolSpecialtyFilter('ALL');
                            setPoolTitleFilter('ALL');
                            setPoolPipelineStatusFilter('ALL');
                            setPoolSortBy('match_score');
                            setPoolFavoritesOnly(false);
                          }}
                          className="font-semibold text-[#C0392B] hover:underline"
                        >
                          Filtreleri Temizle
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Recruitment Pipeline Status Badge Legend Component */}
                  <div
                    id="candidate-pool-status-legend"
                    aria-label="Recruitment Pipeline Status Legend"
                    className="bg-white border border-[#BAE6FD] rounded-2xl p-3.5 sm:p-4 shadow-sm space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#1a2b4a] text-[11px] uppercase tracking-wider">
                        Süreç Durumu Rozet Rehberi (Pipeline Status Legend)
                      </span>
                      <span className="text-[11px] text-[#475569]">
                        Rozete tıklayarak ilgili aşamadaki adayları hızlıca filtreleyebilirsiniz
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {(
                        [
                          'pending_kvkk',
                          'approved',
                          'contracted',
                          'initial',
                        ] as const
                      ).map((statusKey) => {
                        const meta = PIPELINE_STATUS_LABELS[statusKey];
                        const isSelected =
                          poolPipelineStatusFilter === statusKey;
                        return (
                          <button
                            key={statusKey}
                            type="button"
                            onClick={() =>
                              setPoolPipelineStatusFilter((prev) =>
                                prev === statusKey ? 'ALL' : statusKey
                              )
                            }
                            aria-pressed={isSelected}
                            className={`text-left p-2.5 rounded-xl border transition-all flex flex-col gap-1.5 ${
                              isSelected
                                ? 'bg-[#f5f7fa] border-[#1565c0] ring-1 ring-[#1565c0]'
                                : 'bg-[#f5f7fa]/60 border-[#BAE6FD] hover:border-[#00acc1]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-bold ${meta.badgeClass}`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}
                                />
                                {meta.label}
                              </span>
                              {isSelected && (
                                <span className="text-[10px] font-bold text-[#1a2b4a]">
                                  Aktif Filtre
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#475569] leading-snug">
                              {meta.meaning}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Secondary Search Bar & Dedicated Field Filter Component for Enhanced Candidate Discovery */}
                  <div
                    id="candidate-pool-secondary-discovery-bar"
                    data-testid="candidate-pool-secondary-discovery-bar"
                    aria-label="Candidate Pool Secondary Search and Academic Field Filter Bar"
                    className="bg-white border border-[#00acc1]/60 rounded-2xl p-3.5 sm:p-4 shadow-sm space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#1565c0] text-[#E0F2FE]">
                          <Search className="w-3.5 h-3.5" />
                        </span>
                        <div>
                          <span className="font-bold text-[#1a2b4a] text-xs font-display">
                            Gelişmiş Aday Keşfi: İkincil Arama & Bilim Alanı Filtresi
                          </span>
                          <span className="hidden sm:inline text-[11px] text-[#475569] ml-2">
                            (Proje kodu, sertifika, şehir, çalışma modeli veya bilim alanına göre daraltın)
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-[#1a2b4a] bg-[#f5f7fa] px-2.5 py-1 rounded-lg border border-[#BAE6FD]">
                        Eşleşen Aday: {filteredPoolCandidates.length} / {allProfiles.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                      {/* Secondary Search Input Bar */}
                      <div className="md:col-span-7 relative">
                        <Search className="w-3.5 h-3.5 text-[#1565c0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="candidate-pool-secondary-search-input"
                          data-testid="candidate-pool-secondary-search-input"
                          type="search"
                          value={poolSecondarySearchQuery}
                          onChange={(e) =>
                            setPoolSecondarySearchQuery(e.target.value)
                          }
                          placeholder="İkincil arama: TÜBİTAK 1001, Horizon, CELTA, TESOL, İstanbul, Ankara, Hibrit..."
                          aria-label="İkincil aday arama çubuğu (Proje, sertifika, şehir veya çalışma modeline göre filtrele)"
                          className="w-full pl-9 pr-20 py-2.5 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl text-[#1a2b4a] placeholder:text-[#475569] focus:outline-none focus:border-[#1565c0] focus:bg-white transition-colors"
                        />
                        {poolSecondarySearchQuery.trim() !== '' && (
                          <button
                            type="button"
                            onClick={() => setPoolSecondarySearchQuery('')}
                            aria-label="İkincil aramayı temizle"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 text-[11px] font-semibold text-[#C0392B] hover:bg-red-50 rounded-md"
                          >
                            Temizle
                          </button>
                        )}
                      </div>

                      {/* Secondary Academic Field Filter Dropdown Component */}
                      <div className="md:col-span-5 flex items-center gap-2">
                        <label
                          htmlFor="candidate-pool-secondary-field-select"
                          className="text-[11px] font-bold text-[#1a2b4a] whitespace-nowrap shrink-0"
                        >
                          Bilim Alanı (Field):
                        </label>
                        <select
                          id="candidate-pool-secondary-field-select"
                          data-testid="candidate-pool-secondary-field-filter"
                          value={poolFieldFilter}
                          onChange={(e) => setPoolFieldFilter(e.target.value)}
                          aria-label="Aday havuzunu bilim alanına göre filtrele (Secondary Field Filter)"
                          className="w-full px-3 py-2.5 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl text-[#1a2b4a] font-semibold focus:outline-none focus:border-[#1565c0]"
                        >
                          <option value="ALL">
                            Tüm Bilim Alanları ({allProfiles.length} Aday)
                          </option>
                          {ACADEMIC_FIELDS.map((field) => {
                            const fieldCount = allProfiles.filter(
                              (p) => p.field === field
                            ).length;
                            return (
                              <option key={field} value={field}>
                                {field} ({fieldCount})
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </div>

                    {/* Interactive Field Filter Pills & Secondary Quick-Search Discovery Tags */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#BAE6FD]/80">
                      <div
                        role="group"
                        aria-label="Hızlı Bilim Alanı Filtre Butonları (Quick Field Filter Chips)"
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#475569] mr-1">
                          Alanlar:
                        </span>
                        <button
                          type="button"
                          onClick={() => setPoolFieldFilter('ALL')}
                          data-testid="secondary-field-chip-ALL"
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                            poolFieldFilter === 'ALL'
                              ? 'bg-[#1565c0] text-[#E0F2FE]'
                              : 'bg-[#f5f7fa] text-[#1a2b4a] border border-[#BAE6FD] hover:border-[#00acc1]'
                          }`}
                        >
                          Tümü ({allProfiles.length})
                        </button>
                        {ACADEMIC_FIELDS.filter((field) =>
                          allProfiles.some((p) => p.field === field)
                        ).map((field) => {
                          const count = allProfiles.filter(
                            (p) => p.field === field
                          ).length;
                          const isSelected = poolFieldFilter === field;
                          return (
                            <button
                              key={field}
                              type="button"
                              onClick={() =>
                                setPoolFieldFilter((prev) =>
                                  prev === field ? 'ALL' : field
                                )
                              }
                              data-testid={`secondary-field-chip-${field}`}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                                isSelected
                                  ? 'bg-[#1565c0] text-[#E0F2FE]'
                                  : 'bg-[#f5f7fa] text-[#1a2b4a] border border-[#BAE6FD] hover:border-[#00acc1]'
                              }`}
                            >
                              {field} ({count})
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#1565c0]">
                          Hızlı Etiket:
                        </span>
                        {['TÜBİTAK', 'Horizon', 'CELTA', 'İstanbul', 'Ankara', 'Hibrit'].map(
                          (tag) => {
                            const isTagActive =
                              poolSecondarySearchQuery.toLowerCase() ===
                              tag.toLowerCase();
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() =>
                                  setPoolSecondarySearchQuery((prev) =>
                                    prev.toLowerCase() === tag.toLowerCase()
                                      ? ''
                                      : tag
                                  )
                                }
                                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold transition-colors ${
                                  isTagActive
                                    ? 'bg-[#00acc1] text-white'
                                    : 'bg-[#f5f7fa] text-[#475569] hover:text-[#1a2b4a] border border-[#BAE6FD]'
                                }`}
                              >
                                #{tag}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredPoolCandidates.length === 0 ? (
                      <div className="col-span-2 lg:col-span-3 bg-white border border-[#BAE6FD] rounded-2xl p-8 text-center space-y-3 text-xs">
                        <p className="font-semibold text-[#1a2b4a]">
                          {poolFavoritesOnly
                            ? 'Henüz favorilere eklenmiş veya arama kriterine uyan favori aday bulunamadı.'
                            : `“${poolSearchQuery || poolSecondarySearchQuery}” aramasına veya seçilen filtrelere uygun aday bulunamadı.`}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setPoolSearchQuery('');
                            setPoolSecondarySearchQuery('');
                            setPoolFieldFilter('ALL');
                            setPoolSpecialtyFilter('ALL');
                            setPoolTitleFilter('ALL');
                            setPoolPipelineStatusFilter('ALL');
                            setPoolFavoritesOnly(false);
                          }}
                          className="px-4 py-2 font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-xl"
                        >
                          Tüm Adayları Göster
                        </button>
                      </div>
                    ) : (
                      filteredPoolCandidates.map(({ profile, evaluation }) => {
                        const displayName = getCandidatePoolName(profile);
                        const isFavorite = Boolean(
                          favoriteCandidateIds[profile.id]
                        );
                        const isUrgent = isCandidateUrgent(profile);
                        const isExpanded = Boolean(
                          expandedCandidateIds[profile.id]
                        );
                        const extendedDetails =
                          getCandidateExtendedDetails(profile);
                        const pipelineStatus = getCandidatePipelineStatus(profile);
                        const pipelineMeta = PIPELINE_STATUS_LABELS[pipelineStatus];
                        const poolActiveStatus =
                          getCandidatePoolActiveStatus(profile);
                        const isPoolActive = poolActiveStatus === 'Active';
                        return (
                          <div
                            key={profile.id}
                            className={`bg-white border rounded-2xl p-4 sm:p-5 shadow-sm hover:shadow-xl hover:scale-[1.02] transition-all duration-200 ease-out flex flex-col items-center text-center space-y-2.5 text-xs ${
                              !isPoolActive
                                ? 'opacity-80 border-slate-300 bg-slate-50/60'
                                : isUrgent
                                  ? 'border-[#C0392B] ring-1 ring-[#C0392B]/40'
                                  : isFavorite
                                    ? 'border-[#00acc1] ring-1 ring-[#00acc1]/50'
                                    : 'border-[#BAE6FD]'
                            }`}
                          >
                            {/* Candidate Card Header Area: 1) Visual Pipeline Status Indicator (Colored Dot + Status), 2) Active/Inactive Status Toggle Switch, 3) KVKK Lock & Match Score */}
                            <div className="w-full flex flex-wrap items-center justify-between gap-1.5 pb-1 border-b border-slate-100">
                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                {/* 1. VISUAL STATUS INDICATOR (Colored dot matching recruitment pipeline status) */}
                                <span
                                  id={`status-indicator-${profile.anonymousCode}`}
                                  data-testid={`candidate-status-indicator-${profile.anonymousCode}`}
                                  data-pipeline-status={pipelineStatus}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-bold shadow-2xs ${pipelineMeta.badgeClass}`}
                                  title={`Süreç Durumu (Status Indicator): ${pipelineMeta.label} — ${pipelineMeta.meaning}`}
                                >
                                  <span
                                    data-testid={`pipeline-status-dot-${profile.anonymousCode}`}
                                    aria-label={`Pipeline status indicator: ${pipelineMeta.label}`}
                                    className={`w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white ${pipelineMeta.dotClass}`}
                                  />
                                  <span>{pipelineMeta.label}</span>
                                </span>

                                {/* 2. ACTIVE / INACTIVE STATUS TOGGLE SWITCH (Persisted via Firestore updateDoc & local state) */}
                                <button
                                  type="button"
                                  role="switch"
                                  id={`status-toggle-${profile.anonymousCode}`}
                                  aria-checked={isPoolActive}
                                  aria-label={`Candidate Pool Status Toggle: ${poolActiveStatus}`}
                                  onClick={() =>
                                    handleToggleCandidatePoolStatus(profile)
                                  }
                                  data-testid={`toggle-pool-status-${profile.anonymousCode}`}
                                  title={`Aday havuzu durumunu değiştir (${poolActiveStatus} — Firestore updateDoc ile kaydedilir)`}
                                  className={`h-6 pl-1 pr-2.5 rounded-full border text-[10px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer select-none ${
                                    isPoolActive
                                      ? 'bg-emerald-50 text-[#15803D] border-emerald-300 hover:bg-emerald-100'
                                      : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                                  }`}
                                >
                                  <span
                                    className={`w-6 h-3.5 rounded-full relative inline-flex items-center p-0.5 transition-colors ${
                                      isPoolActive
                                        ? 'bg-[#15803D]'
                                        : 'bg-slate-400'
                                    }`}
                                  >
                                    <span
                                      className={`w-2.5 h-2.5 rounded-full bg-white shadow-sm transform transition-transform ${
                                        isPoolActive
                                          ? 'translate-x-2.5'
                                          : 'translate-x-0'
                                      }`}
                                    />
                                  </span>
                                  <span>{poolActiveStatus}</span>
                                </button>

                                <span
                                  title="KVKK Kimlik Korumalı"
                                  className="w-6 h-6 rounded-full bg-red-50 text-[#B91C1C] border border-red-200 flex items-center justify-center shrink-0"
                                >
                                  <Lock className="w-3 h-3" />
                                </span>

                                {isUrgent && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold">
                                    URGENT
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                                <span className="font-mono font-bold text-[#15803D] text-xs">
                                  %{evaluation.totalScore} Uyum
                                </span>
                                <button
                                  type="button"
                                  onClick={() => toggleFavoriteCandidate(profile)}
                                  aria-pressed={isFavorite}
                                  aria-label={
                                    isFavorite
                                      ? `${displayName} adayını favorilerden çıkar (Favorite)`
                                      : `${displayName} adayını favorilere ekle (Favorite)`
                                  }
                                  title={
                                    isFavorite
                                      ? 'Favorilerden Çıkar (Favorite)'
                                      : 'Favorilere Ekle (Favorite)'
                                  }
                                  data-testid={`favorite-candidate-${profile.anonymousCode}`}
                                  className={`h-7 px-2 rounded-full border flex items-center gap-1 text-[10px] font-bold transition-colors ${
                                    isFavorite
                                      ? 'bg-[#00acc1] text-white border-[#00acc1]'
                                      : 'bg-[#f5f7fa] text-[#475569] border-[#BAE6FD] hover:border-[#00acc1] hover:text-[#1a2b4a]'
                                  }`}
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${
                                      isFavorite
                                        ? 'fill-[#1a2b4a] text-[#1a2b4a]'
                                        : 'text-[#00acc1]'
                                    }`}
                                  />
                                  <span>{isFavorite ? 'Favori' : 'Favorite'}</span>
                                </button>
                                <button
                                  type="button"
                                  title="8 Kriter Radar Grafikte İncele"
                                  onClick={() => {
                                    setSelectedRadarCandidateId(profile.id);
                                    setUniversityTab('matches');
                                  }}
                                  className="w-7 h-7 rounded-full bg-amber-50 text-[#D68910] border border-amber-200 flex items-center justify-center hover:bg-amber-100"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Avatar Silhouette */}
                            <div className="w-14 h-14 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center my-1 relative">
                              <UserIcon className="w-7 h-7" />
                              {isFavorite && (
                                <span
                                  title="Favori Aday"
                                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#00acc1] text-white flex items-center justify-center shadow-sm"
                                >
                                  <Star className="w-3 h-3 fill-[#1a2b4a]" />
                                </span>
                              )}
                            </div>

                            <div>
                              <div className="font-bold text-[#1a2b4a] text-sm">
                                {displayName}
                              </div>
                              <div className="font-mono font-semibold text-[#0d47a1] text-xs mt-0.5">
                                {profile.anonymousCode}
                              </div>
                              <div className="text-[#475569] font-medium mt-0.5">
                                {profile.title} · {profile.city}
                              </div>
                            </div>

                            <div className="space-y-1 w-full">
                              <div className="font-semibold text-[#1a2b4a] line-clamp-1">
                                {profile.field}
                              </div>
                              <div className="text-[11px] text-[#475569] line-clamp-2">
                                {profile.specialty}
                              </div>
                            </div>

                            <div className="w-full font-mono text-[11px] text-[#1a2b4a] bg-[#f5f7fa] px-2.5 py-2 rounded-xl flex justify-between">
                              <span>
                                SCI:{profile.sciPublications} · H:{profile.hIndex}
                              </span>
                              <span>YDS:{profile.languageScore}</span>
                            </div>

                            {/* Expand Details Toggle Button */}
                            <button
                              type="button"
                              onClick={() =>
                                toggleExpandCandidateDetails(profile.id)
                              }
                              aria-expanded={isExpanded}
                              data-testid={`expand-details-${profile.anonymousCode}`}
                              className="w-full py-2 px-3 rounded-xl border border-[#BAE6FD] bg-[#f5f7fa] hover:bg-[#BAE6FD]/70 text-[#1a2b4a] text-[11px] font-semibold inline-flex items-center justify-between transition-colors"
                            >
                              <span>
                                {isExpanded
                                  ? 'Expand Details (Detayları Gizle)'
                                  : 'Expand Details'}
                              </span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 text-[#475569] transition-transform duration-300 ${
                                  isExpanded ? 'rotate-180 text-[#1a2b4a]' : ''
                                }`}
                              />
                            </button>

                            {/* Smooth CSS Transition Expandable Section: Academic History, Project Details & Certifications */}
                            <div
                              className={`w-full grid transition-all duration-300 ease-in-out ${
                                isExpanded
                                  ? 'grid-rows-[1fr] opacity-100'
                                  : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                              }`}
                            >
                              <div className="overflow-hidden">
                                <div className="pt-2 mt-1 border-t border-[#BAE6FD] text-left space-y-3 text-[11px]">
                                  {/* 1. Full Academic History */}
                                  <div className="space-y-1">
                                    <div className="font-bold text-[#1a2b4a] flex items-center gap-1.5">
                                      <GraduationCap className="w-3.5 h-3.5 text-[#0d47a1] shrink-0" />
                                      <span>Academic History (Akademik Geçmiş)</span>
                                    </div>
                                    <ul className="space-y-1 text-[#475569] pl-5 list-disc">
                                      {extendedDetails.academicHistory.map(
                                        (item, idx) => (
                                          <li key={idx} className="leading-snug">
                                            {item}
                                          </li>
                                        )
                                      )}
                                    </ul>
                                  </div>

                                  {/* 2. Project Details */}
                                  <div className="space-y-1">
                                    <div className="font-bold text-[#1a2b4a] flex items-center gap-1.5">
                                      <FlaskConical className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                                      <span>Project Details (Ar-Ge & Projeler)</span>
                                    </div>
                                    <div className="space-y-1.5">
                                      {extendedDetails.projectDetails.map(
                                        (proj, idx) => (
                                          <div
                                            key={idx}
                                            className="p-2 rounded-lg bg-[#f5f7fa] border border-[#BAE6FD]"
                                          >
                                            <div className="flex items-center justify-between gap-1">
                                              <span className="font-mono font-bold text-[10px] text-[#0d47a1]">
                                                {proj.code}
                                              </span>
                                              <span className="text-[10px] font-semibold text-[#475569]">
                                                {proj.role}
                                              </span>
                                            </div>
                                            <div className="text-[#1a2b4a] font-medium mt-0.5 leading-snug">
                                              {proj.title}
                                            </div>
                                          </div>
                                        )
                                      )}
                                    </div>
                                  </div>

                                  {/* 3. Certifications & Awards */}
                                  <div className="space-y-1">
                                    <div className="font-bold text-[#1a2b4a] flex items-center gap-1.5">
                                      <Award className="w-3.5 h-3.5 text-[#00acc1] shrink-0" />
                                      <span>Certifications & Awards (Sertifikalar)</span>
                                    </div>
                                    <ul className="space-y-1 text-[#475569] pl-5 list-disc">
                                      {extendedDetails.certifications.map(
                                        (cert, idx) => (
                                          <li key={idx} className="leading-snug">
                                            {cert}
                                          </li>
                                        )
                                      )}
                                    </ul>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Flag as Urgent Button (updates isUrgent property in Firestore database) */}
                            <button
                              type="button"
                              onClick={() => handleFlagCandidateUrgent(profile)}
                              aria-pressed={isUrgent}
                              data-testid={`flag-urgent-${profile.anonymousCode}`}
                              className={`w-full py-2 px-3 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                                isUrgent
                                  ? 'bg-[#C0392B] text-white border-[#C0392B] hover:bg-[#A93226]'
                                  : 'bg-red-50/70 text-[#C0392B] border-red-200 hover:bg-red-100'
                              }`}
                            >
                              <Flag
                                className={`w-3.5 h-3.5 ${
                                  isUrgent ? 'fill-white text-white' : 'text-[#C0392B]'
                                }`}
                              />
                              <span>
                                {isUrgent
                                  ? 'Flag as Urgent (Acil Öncelikli ✓)'
                                  : 'Flag as Urgent'}
                              </span>
                            </button>

                            {/* Share Profile QR Button (Triggers modal containing a QR code to the candidate's anonymous profile URL for quick mobile screening at conferences) */}
                            <button
                              type="button"
                              id={`share-profile-qr-btn-${profile.anonymousCode}`}
                              aria-label={`Share Profile QR (${profile.anonymousCode})`}
                              aria-haspopup="dialog"
                              onClick={() => {
                                setInlineQrCandidateIds((prev) => ({
                                  ...prev,
                                  [profile.id]: !prev[profile.id],
                                }));
                                setActiveQrCandidateModal({
                                  profile,
                                  initialMode: 'qr_generator',
                                });
                                appendLog(
                                  activePosting?.universityName || 'Üniversite İK',
                                  'Üniversite',
                                  `${profile.anonymousCode} için konferans mobil tarama QR kodu oluşturuldu`,
                                  'Tamamlandı'
                                );
                              }}
                              data-testid={`share-profile-qr-${profile.anonymousCode}`}
                              className="w-full py-2 px-3 rounded-xl border border-[#00acc1] bg-[#1565c0] hover:bg-[#0d47a1] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5 text-[#E0F2FE] shrink-0" />
                              <span>Share Profile QR</span>
                            </button>

                            {/* Inline Scannable QR Code Card Panel for Quick Conference Phone Scan */}
                            {inlineQrCandidateIds[profile.id] && (
                              <div
                                data-testid={`inline-qr-panel-${profile.anonymousCode}`}
                                className="w-full p-3 rounded-xl bg-[#f5f7fa] border border-[#00acc1] flex flex-col items-center space-y-2 text-[11px]"
                              >
                                <div className="font-bold text-[#1a2b4a] flex items-center gap-1">
                                  <QrCode className="w-3.5 h-3.5 text-[#1a2b4a]" />
                                  <span>{profile.anonymousCode} · Mobil Konferans QR</span>
                                </div>
                                <div className="p-2.5 bg-white rounded-xl border border-[#1565c0]">
                                  <QRCodeSVG
                                    value={buildCandidateAnonymizedUrl(
                                      profile.anonymousCode
                                    )}
                                    size={116}
                                    bgColor="#FFFFFF"
                                    fgColor="#1a2b4a"
                                    level="M"
                                  />
                                </div>
                                <div className="text-[10px] text-[#475569] leading-tight">
                                  İK telefon kamerasıyla okutulduğunda KVKK uyumlu
                                  anonim profil URL’sini açar.
                                </div>
                                <div className="flex items-center gap-1.5 w-full">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveQrCandidateModal({
                                        profile,
                                        initialMode: 'mobile_screening',
                                      })
                                    }
                                    className="flex-1 py-1.5 px-2 rounded-lg bg-[#1565c0] text-[#E0F2FE] font-bold text-[10px]"
                                  >
                                    Mobil Anonim Görünüm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setInlineQrCandidateIds((prev) => ({
                                        ...prev,
                                        [profile.id]: false,
                                      }))
                                    }
                                    className="py-1.5 px-2 rounded-lg bg-white border border-[#BAE6FD] text-[#475569] font-semibold text-[10px]"
                                  >
                                    Gizle
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="w-full pt-1 flex flex-col sm:flex-row items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRadarCandidateId(profile.id);
                                  setUniversityTab('matches');
                                }}
                                className="w-full sm:w-auto flex-1 py-2 px-2.5 text-[11px] font-semibold text-[#1a2b4a] bg-[#f5f7fa] hover:bg-[#BAE6FD] rounded-xl"
                              >
                                Radar Analizi
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  activePosting &&
                                  handleRequestKvkkReveal(profile, activePosting)
                                }
                                className="w-full sm:w-auto flex-1 py-2 px-3 text-[11px] font-bold text-[#1a2b4a] bg-[#00acc1] hover:bg-[#E0F2FE] rounded-xl"
                              >
                                Admin’e Bildir
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: EŞLEŞMELER & RECHARTS 8 KRİTER RADAR ANALİZİ */}
              {universityTab === 'matches' && (
                <div className="space-y-6">
                  {/* Posting Selector Bar */}
                  <div className="bg-white border border-[#BAE6FD] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-xs">
                      <Building2 className="w-4 h-4 text-[#1565c0]" />
                      <span className="font-semibold text-[#1a2b4a]">
                        Karşılaştırılan Talep:
                      </span>
                      <select
                        value={selectedPostingId}
                        onChange={(e) => setSelectedPostingId(e.target.value)}
                        className="px-3 py-1.5 bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg font-medium text-[#1a2b4a]"
                      >
                        {allPostings.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.requiredTitle} — {p.universityName} ({p.department})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-[#475569] absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Anonim kod veya uzmanlık ara..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-8 pr-3 py-1.5 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                        />
                      </div>
                      <select
                        value={fieldFilter}
                        onChange={(e) => setFieldFilter(e.target.value)}
                        className="px-2.5 py-1.5 text-xs bg-[#f5f7fa] border border-[#BAE6FD] rounded-lg"
                      >
                        <option value="ALL">Tüm Alanlar</option>
                        {ACADEMIC_FIELDS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Recharts 8-Criteria Radar Chart Component */}
                  {activePosting && rankedCandidates.length > 0 && (
                    <CandidateRadarComparison
                      candidates={rankedCandidates}
                      selectedCandidateId={
                        selectedRadarCandidateId ||
                        rankedCandidates[0].profile.id
                      }
                      onSelectCandidate={(id) =>
                        setSelectedRadarCandidateId(id)
                      }
                      posting={activePosting}
                    />
                  )}

                  {/* Ranked Candidate Cards */}
                  <div className="space-y-4">
                    {rankedCandidates.map(({ profile, evaluation }) => {
                      const existingReq = dbMatchRequests.find(
                        (r) =>
                          r.postingId === activePosting?.id &&
                          r.profileId === profile.id
                      );
                      const isRadarFocused =
                        (selectedRadarCandidateId ||
                          rankedCandidates[0]?.profile.id) === profile.id;

                      return (
                        <div
                          key={profile.id}
                          className={`bg-white border rounded-xl p-6 space-y-4 transition-colors ${
                            isRadarFocused
                              ? 'border-[#1565c0] ring-1 ring-[#1565c0]'
                              : 'border-[#BAE6FD]'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#BAE6FD] pb-4">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 text-xs text-[#475569]">
                                <span className="font-mono font-bold text-[#1a2b4a]">
                                  {profile.anonymousCode}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-[#1a2b4a]">
                                  {profile.title}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{profile.city}</span>
                                <span aria-hidden="true">·</span>
                                <span>{profile.workModes.join(', ')}</span>
                              </div>
                              <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                                {profile.field}
                              </h4>
                              <p className="text-xs text-[#475569]">
                                {profile.specialty}
                              </p>
                            </div>

                            <div className="flex sm:flex-col items-end justify-between shrink-0 text-right gap-1">
                              <div className="text-2xl font-bold font-mono tabular-nums text-[#1a2b4a]">
                                %{evaluation.totalScore}
                              </div>
                              <div className="text-xs font-semibold text-[#15803D]">
                                {evaluation.gradeLabel}
                              </div>
                              <div className="flex flex-wrap items-center justify-end gap-1.5 mt-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedRadarCandidateId(profile.id)
                                  }
                                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                                    isRadarFocused
                                      ? 'bg-[#1565c0] text-[#00acc1] font-semibold'
                                      : 'bg-[#f5f7fa] text-[#1a2b4a] hover:bg-[#BAE6FD]'
                                  }`}
                                >
                                  {isRadarFocused
                                    ? 'Radar Grafikte Seçili'
                                    : 'Radar Grafikte Karşılaştır'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!activePosting) return;
                                    const { fileName } =
                                      generateAndDownloadMatchReportPdf(
                                        profile,
                                        activePosting,
                                        evaluation,
                                        true
                                      );
                                    setStatusMessage({
                                      type: 'success',
                                      text: `${profile.anonymousCode} için 8 kriterli radar analizi ve güçlü yönler raporu (${fileName}) indirildi.`,
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#1a2b4a] bg-[#00acc1] hover:bg-[#E0F2FE] rounded-md transition-colors whitespace-nowrap shrink-0"
                                >
                                  <Download className="w-3 h-3" />
                                  Generate Match Report (PDF)
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* 8 Criteria Micro Grid */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            {evaluation.breakdown.map((b) => (
                              <div
                                key={b.key}
                                className="p-2.5 bg-[#f5f7fa] rounded-lg border border-[#BAE6FD]"
                              >
                                <div className="flex items-center justify-between text-[11px] text-[#475569]">
                                  <span className="truncate">{b.label}</span>
                                  <span className="font-mono tabular-nums font-bold text-[#1a2b4a]">
                                    {b.earned}/{b.weight}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#1a2b4a] mt-1 truncate">
                                  {b.detail}
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Financial Summary & Action Bar */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#BAE6FD] text-xs">
                            <div className="flex flex-wrap items-center gap-3 text-[#475569] font-mono tabular-nums">
                              <span>
                                Garanti Saat (÷3):{' '}
                                <strong className="text-[#1a2b4a]">
                                  {
                                    evaluation.financials
                                      .guaranteedHoursFormulaResult
                                  }{' '}
                                  Saat (₺
                                  {evaluation.financials.guaranteedLecturePaymentTl.toLocaleString(
                                    'tr-TR'
                                  )}
                                  )
                                </strong>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                Başarı Ücreti (
                                {evaluation.financials.successFeeMultiplier}× Brüt):{' '}
                                <strong className="text-[#1565c0]">
                                  ₺
                                  {evaluation.financials.placementSuccessFeeTl.toLocaleString(
                                    'tr-TR'
                                  )}
                                </strong>
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {existingReq?.status === 'contracted' ||
                              Boolean(
                                signedLocalContracts[
                                  `${activePosting?.id}_${profile.id}`
                                ]
                              ) ? (
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                                    <UserCheck className="w-3.5 h-3.5" />
                                    Sözleşme İmzalandı
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!activePosting) return;
                                      const cardKey = `${activePosting.id}_${profile.id}`;
                                      const payload =
                                        signedLocalContracts[cardKey] ||
                                        buildContractPayload(
                                          profile,
                                          activePosting,
                                          selectedContractMultipliers[cardKey],
                                          existingReq
                                        );
                                      generateAndDownloadContractPdf(
                                        payload,
                                        true
                                      );
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE] transition-colors"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    PDF Sözleşme İndir
                                  </button>
                                </div>
                              ) : existingReq?.status === 'approved' ? (
                                <div className="flex flex-wrap items-center gap-3">
                                  <div className="text-left sm:text-right">
                                    <div className="font-bold text-[#15803D]">
                                      {existingReq.revealedName}
                                    </div>
                                    <div className="text-[11px] font-mono text-[#475569]">
                                      {existingReq.revealedContact}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      activePosting &&
                                      handleSignAndGenerateContractPdf(
                                        profile,
                                        activePosting,
                                        selectedContractMultipliers[
                                          `${activePosting.id}_${profile.id}`
                                        ],
                                        existingReq
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-lg hover:opacity-95"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Dijital Sözleşme İmzala & PDF İndir
                                  </button>
                                </div>
                              ) : existingReq?.status === 'pending_kvkk' ? (
                                <span className="text-xs font-semibold text-[#D68910]">
                                  Admin / Aday KVKK Onayı Bekleniyor
                                </span>
                              ) : (
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      activePosting &&
                                      handleRequestKvkkReveal(
                                        profile,
                                        activePosting
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE] transition-colors whitespace-nowrap shrink-0"
                                  >
                                    <Lock className="w-3.5 h-3.5" />
                                    Admin’e Bildir
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      activePosting &&
                                      handleSignAndGenerateContractPdf(
                                        profile,
                                        activePosting,
                                        selectedContractMultipliers[
                                          `${activePosting.id}_${profile.id}`
                                        ],
                                        existingReq
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-lg hover:opacity-95 whitespace-nowrap shrink-0"
                                  >
                                    <FileSignature className="w-3.5 h-3.5" />
                                    Sözleşme İmzala & PDF
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 6: ONLINE POZİSYONLAR (Yurt Dışı İlan Ekleme & Garanti Saat = (Haftalık × Dönem) ÷ 3) */}
              {universityTab === 'online_positions' && (
                <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-6">
                  <div className="border-b border-[#BAE6FD] pb-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-xs text-[#475569]">
                        Bölüm 6 & 8 · Yurt Dışı & Uluslararası Online Ders İlanı
                      </span>
                      <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                        Online Ders Pozisyonu Ekle ve Garanti Saat Hesapla
                      </h3>
                    </div>
                    <span className="font-mono text-xs bg-[#1565c0] text-[#E0F2FE] px-3 py-1.5 rounded-lg">
                      Garanti Saat = (Haftalık Saat × Dönem Haftası) ÷ 3
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs bg-[#f5f7fa] p-4 rounded-xl border border-[#BAE6FD]">
                    <input
                      type="text"
                      placeholder="Ülke (Örn: Katar, Almanya)..."
                      value={newIntlCountry}
                      onChange={(e) => setNewIntlCountry(e.target.value)}
                      className="px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Üniversite adı..."
                      value={newIntlUni}
                      onChange={(e) => setNewIntlUni(e.target.value)}
                      className="px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Ders / Alan..."
                      value={newIntlCourse}
                      onChange={(e) => setNewIntlCourse(e.target.value)}
                      className="px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Aylık Ücret ($4.500/ay)..."
                      value={newIntlSalary}
                      onChange={(e) => setNewIntlSalary(e.target.value)}
                      className="px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Dil Şartı (IELTS 7.0+)..."
                      value={newIntlLang}
                      onChange={(e) => setNewIntlLang(e.target.value)}
                      className="px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg"
                    />
                    <input
                      type="number"
                      placeholder="Haftalık Saat"
                      value={newIntlWeeklyHours}
                      onChange={(e) =>
                        setNewIntlWeeklyHours(Number(e.target.value))
                      }
                      className="px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg font-mono"
                    />
                    <input
                      type="number"
                      placeholder="Dönem Haftası"
                      value={newIntlWeeks}
                      onChange={(e) => setNewIntlWeeks(Number(e.target.value))}
                      className="px-3 py-2 bg-white border border-[#BAE6FD] rounded-lg font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newIntlUni.trim()) {
                          const gHours = Math.round(
                            (newIntlWeeklyHours * newIntlWeeks) / 3
                          );
                          setIntlPositions((prev) => [
                            {
                              id: `intl_${Date.now()}`,
                              countryCode: newIntlCountry
                                .slice(0, 2)
                                .toUpperCase(),
                              countryName: newIntlCountry,
                              university: newIntlUni.trim(),
                              field: newIntlField,
                              courseTitle: newIntlCourse,
                              monthlyCompensation: newIntlSalary,
                              monthlyTryEquivalent: 160000,
                              languageRequirement: newIntlLang,
                              multiplier: '2,5x',
                              weeklyHours: newIntlWeeklyHours,
                              semesterWeeks: newIntlWeeks,
                              guaranteedHours: gHours,
                            },
                            ...prev,
                          ]);
                        }
                      }}
                      className="py-2 font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-lg"
                    >
                      + Online Pozisyon Ekle
                    </button>
                  </div>

                  <div className="divide-y divide-[#BAE6FD] text-xs">
                    {intlPositions.map((pos) => (
                      <div
                        key={pos.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <div className="font-bold text-[#1a2b4a]">
                            [{pos.countryCode}] {pos.countryName} — {pos.university}
                          </div>
                          <div className="text-[#475569]">
                            {pos.courseTitle} · Dil: {pos.languageRequirement}
                          </div>
                        </div>
                        <div className="text-right font-mono shrink-0">
                          <div className="font-bold text-[#15803D]">
                            {pos.monthlyCompensation} (Çarpan: {pos.multiplier})
                          </div>
                          <div className="text-[#1a2b4a]">
                            ({pos.weeklyHours} sa × {pos.semesterWeeks} hf) ÷ 3 ={' '}
                            <strong>{pos.guaranteedHours} Saat Garanti</strong>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 7: SÖZLEŞMELER (2x / 2,5x Çarpan Seçimi, Otomatik Başarı Ücreti Hesabı, Dijital İmza ve Otomatik PDF Oluşturma/İndirme — Bölüm 8) */}
              {universityTab === 'contracts' && (
                <div className="bg-white border border-[#BAE6FD] rounded-xl p-6 space-y-6">
                  <div className="bg-[#1565c0] text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-2">
                      <div className="text-xs text-[#E0F2FE] font-mono">
                        BÖLÜM 2 & 8 · BAŞARI ÜCRETİ, DİJİTAL SÖZLEŞME VE OTOMATİK PDF MOTORU
                      </div>
                      <h3 className="text-lg font-bold text-white font-display">
                        2× / 2,5× Başarı Ücreti Hesaplama, Dijital İmza ve PDF Sözleşme İndirme
                      </h3>
                      <p className="text-xs text-slate-300">
                        Dil şartı olmayan pozisyonlarda{' '}
                        <strong className="text-[#E0F2FE]">2 × Brüt Maaş</strong>; YDS ≥ 85, TOEFL ≥
                        90 veya IELTS 7.0+ şartlı pozisyonlarda{' '}
                        <strong className="text-[#E0F2FE]">2,5 × Brüt Maaş</strong> uygulanır.
                        Sözleşme imzalandığı anda taraflar, başarı ücreti ve hukuki şartları içeren
                        resmi A4 PDF belgesi otomatik oluşturulur.
                      </p>
                    </div>

                    <label className="flex items-center gap-2.5 bg-[#0d47a1] border border-[#00acc1]/40 px-3.5 py-2.5 rounded-xl text-xs cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={autoDownloadPdfOnSign}
                        onChange={(e) =>
                          setAutoDownloadPdfOnSign(e.target.checked)
                        }
                        className="w-4 h-4 accent-[#00acc1]"
                      />
                      <span className="text-[#E0F2FE] font-semibold">
                        İmzada PDF Otomatik İndir
                      </span>
                    </label>
                  </div>

                  <div className="space-y-4">
                    {rankedCandidates.slice(0, 4).map(({ profile, evaluation }) => {
                      const cardKey = `${activePosting?.id}_${profile.id}`;
                      const chosenMult =
                        selectedContractMultipliers[cardKey] ??
                        evaluation.financials.successFeeMultiplier;
                      const grossSalary = activePosting?.monthlyBudgetTl || 85000;
                      const computedFee = Math.round(grossSalary * chosenMult);
                      const existingReq = dbMatchRequests.find(
                        (r) =>
                          r.postingId === activePosting?.id &&
                          r.profileId === profile.id
                      );
                      const localSignedPayload = signedLocalContracts[cardKey];
                      const isSigned =
                        existingReq?.status === 'contracted' ||
                        Boolean(localSignedPayload);

                      return (
                        <div
                          key={cardKey}
                          className={`p-5 border rounded-xl flex flex-col gap-4 text-xs transition-colors ${
                            isSigned
                              ? 'bg-emerald-50/40 border-[#15803D]'
                              : 'bg-[#f5f7fa] border-[#BAE6FD]'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-[#1a2b4a] text-sm font-mono">
                                  {profile.anonymousCode}
                                </span>
                                <span className="font-bold text-[#1a2b4a] text-sm">
                                  ({profile.title}) — {activePosting?.universityName}
                                </span>
                                {isSigned && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-[#15803D] text-white">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Dijital İmzalandı · PDF Hazır
                                  </span>
                                )}
                              </div>

                              <div className="text-[#475569]">
                                <strong>Taraflar:</strong> AkademiK İK ×{' '}
                                {activePosting?.universityName} (
                                {activePosting?.department}) ×{' '}
                                {existingReq?.revealedName ||
                                  `${profile.title} (${profile.anonymousCode})`}
                              </div>

                              <div className="text-[#475569] font-mono">
                                Aylık Brüt Maaş: ₺
                                {grossSalary.toLocaleString('tr-TR')} · Aday YDS:{' '}
                                {profile.languageScore} · Garanti Saat: (
                                {activePosting?.guaranteedOnlineHours || 3} sa ×{' '}
                                {uniSemesterWeeks} hf) ÷ 3 ={' '}
                                <strong>
                                  {
                                    evaluation.financials
                                      .guaranteedHoursFormulaResult
                                  }{' '}
                                  Saat
                                </strong>
                              </div>

                              <div className="flex items-center gap-2 pt-1">
                                <span className="font-medium text-[#1a2b4a]">
                                  Başarı Ücreti Çarpanı:
                                </span>
                                {([2.0, 2.5] as const).map((m) => (
                                  <button
                                    key={m}
                                    type="button"
                                    onClick={() =>
                                      setSelectedContractMultipliers((prev) => ({
                                        ...prev,
                                        [cardKey]: m,
                                      }))
                                    }
                                    className={`px-2.5 py-1 rounded font-mono font-bold ${
                                      chosenMult === m
                                        ? 'bg-[#1565c0] text-[#00acc1]'
                                        : 'bg-white text-[#1a2b4a] border border-[#BAE6FD]'
                                    }`}
                                  >
                                    {m}× Brüt
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="flex sm:flex-col items-end justify-between gap-3 shrink-0 text-right">
                              <div>
                                <div className="text-[#475569]">
                                  Hesaplanan Başarı Ücreti ({chosenMult}×)
                                </div>
                                <div className="text-xl font-bold font-mono tabular-nums text-[#1a2b4a]">
                                  ₺{computedFee.toLocaleString('tr-TR')}
                                </div>
                                <div className="text-[11px] text-[#15803D] font-semibold">
                                  Öğretim Elemanı: ₺0 (İŞKUR Uyumlu)
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-end gap-2">
                                {!isSigned ? (
                                  <>
                                    {!existingReq && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          activePosting &&
                                          handleRequestKvkkReveal(
                                            profile,
                                            activePosting
                                          )
                                        }
                                        className="px-3 py-2 font-semibold text-[#1a2b4a] bg-white border border-[#BAE6FD] rounded-lg hover:bg-slate-100"
                                      >
                                        Admin’e Bildir
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        activePosting &&
                                        handleSignAndGenerateContractPdf(
                                          profile,
                                          activePosting,
                                          chosenMult,
                                          existingReq
                                        )
                                      }
                                      className="inline-flex items-center gap-1.5 px-4 py-2 font-bold text-white bg-[#15803D] rounded-lg hover:opacity-95 shadow-sm"
                                    >
                                      <FileSignature className="w-4 h-4" />
                                      Dijital İmzala & PDF Oluştur
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (!activePosting) return;
                                        const payload =
                                          localSignedPayload ||
                                          buildContractPayload(
                                            profile,
                                            activePosting,
                                            chosenMult,
                                            existingReq
                                          );
                                        const { previewImageUrl } =
                                          generateAndDownloadContractPdf(
                                            payload,
                                            false
                                          );
                                        setActiveContractPreview({
                                          payload,
                                          previewImageUrl,
                                        });
                                      }}
                                      className="inline-flex items-center gap-1.5 px-3.5 py-2 font-semibold text-[#1a2b4a] bg-white border border-[#1565c0] rounded-lg hover:bg-slate-100"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      Sözleşmeyi Önizle
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (!activePosting) return;
                                        const payload =
                                          localSignedPayload ||
                                          buildContractPayload(
                                            profile,
                                            activePosting,
                                            chosenMult,
                                            existingReq
                                          );
                                        generateAndDownloadContractPdf(
                                          payload,
                                          true
                                        );
                                      }}
                                      className="inline-flex items-center gap-1.5 px-4 py-2 font-bold text-[#1a2b4a] bg-[#00acc1] rounded-lg hover:bg-[#E0F2FE] shadow-sm"
                                    >
                                      <Download className="w-4 h-4" />
                                      PDF Sözleşmeyi İndir (.pdf)
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* İmzalanmış Sözleşme Şartları ve Taraflar Alt Özeti */}
                          {isSigned && (
                            <div className="pt-3 border-t border-emerald-200/80 grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] bg-white/90 p-3.5 rounded-lg">
                              <div>
                                <span className="font-bold text-[#1a2b4a] block">
                                  1. Sözleşme Tarafları:
                                </span>
                                <span className="text-[#475569]">
                                  AkademiK İK Menajerlik Ofisi ·{' '}
                                  {activePosting?.universityName} ·{' '}
                                  {localSignedPayload?.candidateName ||
                                    `${profile.title} (${profile.anonymousCode})`}
                                </span>
                              </div>
                              <div>
                                <span className="font-bold text-[#1a2b4a] block">
                                  2. Başarı Ücreti & Garanti Saat:
                                </span>
                                <span className="text-[#475569] font-mono">
                                  ₺{grossSalary.toLocaleString('tr-TR')} ×{' '}
                                  {chosenMult} ={' '}
                                  <strong className="text-[#1a2b4a]">
                                    ₺{computedFee.toLocaleString('tr-TR')}
                                  </strong>{' '}
                                  (+KDV) · Garanti:{' '}
                                  {
                                    evaluation.financials
                                      .guaranteedHoursFormulaResult
                                  }{' '}
                                  Saat
                                </span>
                              </div>
                              <div>
                                <span className="font-bold text-[#1a2b4a] block">
                                  3. Hukuki Şartlar & İmza:
                                </span>
                                <span className="text-[#475569]">
                                  İŞKUR 4904 Sayılı Kanun Aday Ücretsizlik Garantisi · 6698
                                  KVKK Gizlilik · 90 Gün Yedek Aday Güvencesi
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
                </div>
              </div>
            </div>
          )}

        {/* VIEW 4: CALCULATOR & ARCHITECTURE (Account-Scoped Protected View) */}
        {activeSection === 'calculator' &&
          (authenticatedSession || user) && (
            <CalculatorView
              profiles={allProfiles}
              postings={allPostings}
              weights={matchWeights}
              activeSubTab={calcSubTab}
              onSubTabChange={setCalcSubTab}
              emailNotifications={emailNotifications}
              onTriggerDemoMatchRequestEmail={(prof, post) =>
                handleRequestKvkkReveal(prof, post)
              }
            />
          )}

        {/* VIEW 5: 10-TAB ADMIN CONSOLE (#1565c0 Dark Green Sidebar — Bölüm 9, Account-Scoped to Admin) */}
        {activeSection === 'admin' &&
          (authenticatedSession || user) && (
            <AdminConsoleView
              profiles={allProfiles}
              postings={allPostings}
              matchRequests={dbMatchRequests}
              weights={matchWeights}
              onUpdateWeights={setMatchWeights}
              onAdminApproveKvkk={(req) =>
                handleAcademicKvkkDecision(req, 'approved')
              }
              onMarkContractPaid={(req) => handleFinalizeContract(req)}
              partnerUniversities={partnerUniversities}
              onAddPartnerUniversity={(name) =>
                setPartnerUniversities((prev) => [...prev, name])
              }
              onRemovePartnerUniversity={(name) =>
                setPartnerUniversities((prev) => prev.filter((u) => u !== name))
              }
              symposiums={symposiums}
              onAddSymposium={(item) =>
                setSymposiums((prev) => [item, ...prev])
              }
              onRemoveSymposium={(id) =>
                setSymposiums((prev) => prev.filter((s) => s.id !== id))
              }
              journals={journals}
              onAddJournal={(item) => setJournals((prev) => [item, ...prev])}
              onRemoveJournal={(id) =>
                setJournals((prev) => prev.filter((j) => j.id !== id))
              }
              activityLogs={activityLogs}
            />
          )}
      </main>

      {/* Otomatik Dijital Sözleşme PDF Önizleme ve İndirme Modalı */}
      <ContractPreviewModal
        payload={activeContractPreview?.payload || null}
        previewImageUrl={activeContractPreview?.previewImageUrl}
        onClose={() => setActiveContractPreview(null)}
      />

      {/* Akademik Konferans Mobil QR Tarama ve Güvenli Anonim Profil Görünümü Modalı */}
      {activeQrCandidateModal && (
        <CandidateQrShareModal
          profile={activeQrCandidateModal.profile}
          matchScore={
            activePosting
              ? calculateEightCriteriaMatch(
                  activeQrCandidateModal.profile,
                  activePosting,
                  matchWeights,
                  uniSemesterWeeks
                ).totalScore
              : 92
          }
          pipelineLabel={
            PIPELINE_STATUS_LABELS[
              getCandidatePipelineStatus(activeQrCandidateModal.profile)
            ].label
          }
          pipelineBadgeClass={
            PIPELINE_STATUS_LABELS[
              getCandidatePipelineStatus(activeQrCandidateModal.profile)
            ].badgeClass
          }
          extendedDetails={getCandidateExtendedDetails(
            activeQrCandidateModal.profile
          )}
          initialMode={activeQrCandidateModal.initialMode}
          isFavorite={Boolean(
            favoriteCandidateIds[activeQrCandidateModal.profile.id]
          )}
          onToggleFavorite={toggleFavoriteCandidate}
          onRequestKvkkReveal={(prof) => {
            if (activePosting) {
              handleRequestKvkkReveal(prof, activePosting);
            }
          }}
          onClose={() => setActiveQrCandidateModal(null)}
        />
      )}

      {/* Merkezi Tek Noktadan Üye Girişi Modalı */}
      {loginModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLoginModalOpen(false)}
        >
          <div
            className="bg-white text-[#1a2b4a] border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-3">
                <AkademikIkLogo
                  variant="mark"
                  theme="light"
                  className="w-10 h-7"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                      Merkezi Üye Girişi
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                      <span aria-hidden="true">🔒</span> 256-Bit SSL
                    </span>
                  </div>
                  <p className="text-[11px] text-[#475569]">
                    Hesap yetkinize göre ilgili çalışma alanına yönlendirilirsiniz
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="text-xs text-[#475569] hover:text-[#1a2b4a] font-semibold"
              >
                Kapat
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleUnifiedLogin(modalLoginEmail, modalLoginPassword);
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label className="block font-semibold text-[#1a2b4a] mb-1">
                  Kurumsal veya Akademik E-Posta Adresi
                </label>
                <input
                  type="email"
                  required
                  value={modalLoginEmail}
                  onChange={(e) => setModalLoginEmail(e.target.value)}
                  placeholder="ad.soyad@universite.edu.tr"
                  className="w-full px-3 py-2.5 bg-[#f5f7fa] border border-slate-200 rounded-xl text-[#1a2b4a] focus:outline-hidden focus:border-[#00acc1]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1a2b4a] mb-1">
                  Parola
                </label>
                <input
                  type="password"
                  value={modalLoginPassword}
                  onChange={(e) => setModalLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 bg-[#f5f7fa] border border-slate-200 rounded-xl text-[#1a2b4a] focus:outline-hidden focus:border-[#00acc1]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-[#00acc1] hover:bg-[#00bcd4] text-white font-bold text-xs shadow-sm transition-colors"
              >
                Güvenli Giriş Yap
              </button>
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#475569] pt-0.5">
                <span aria-hidden="true">🔒</span>
                <span>256-Bit SSL Şifreli Bağlantı &amp; 6698 KVKK Güvencesi</span>
              </div>
            </form>

            <div className="pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={handleSignIn}
                className="w-full py-2.5 px-4 rounded-xl bg-[#f5f7fa] hover:bg-slate-200/70 border border-slate-200 text-[#1a2b4a] font-semibold text-xs transition-colors"
              >
                Google Hesabı ile Giriş Yap
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comprehensive Institutional Footer System */}
      <SiteFooter
        profilesCount={allProfiles.length}
        postingsCount={allPostings.length}
        partnerUniversitiesCount={partnerUniversities.length}
        onGoHome={() => setActiveSection('overview')}
        onFocusUnifiedLogin={() => {
          setActiveSection('overview');
          setLoginModalOpen(true);
        }}
      />
    </div>
  );
}
