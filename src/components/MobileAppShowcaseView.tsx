import React, { useState } from 'react';
import {
  AcademicProfileRecord,
  JobPostingRecord,
  MatchRequestRecord,
} from '../lib/matchingEngine';
import {
  EmailNotificationRecord,
  FIRESTORE_EMAIL_TRIGGER_CLOUD_FUNCTION_CODE,
} from '../lib/firestoreEmailTrigger';
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Building2,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Crosshair,
  FileSpreadsheet,
  FileText,
  Filter,
  Fingerprint,
  FolderKanban,
  Lock,
  Mail,
  Menu,
  MessageSquare,
  MoreVertical,
  Paperclip,
  Pencil,
  Plus,
  Send,
  Smartphone,
  Sparkles,
  Star,
  User,
  Users,
  Zap,
} from 'lucide-react';

export type MobileScreenKey =
  | 'home'
  | 'employees'
  | 'clients'
  | 'salary'
  | 'attendance'
  | 'estimates'
  | 'chats'
  | 'projects';

interface MobileAppShowcaseViewProps {
  profiles: AcademicProfileRecord[];
  postings: JobPostingRecord[];
  matchRequests: MatchRequestRecord[];
  emailNotifications: EmailNotificationRecord[];
  onTriggerDemoMatchRequestEmail: (
    profile: AcademicProfileRecord,
    posting: JobPostingRecord
  ) => void;
}

const FLUTTER_FILES: Record<string, { title: string; lines: string; code: string }> = {
  'pubspec.yaml': {
    title: 'pubspec.yaml — Flutter Bağımlılıkları ve Font Tanımları',
    lines: '42 satır',
    code: `name: akademik_ik_flutter
description: AkademiK İK — Akademik İnsan Kaynakları Platformu (iOS & Android)
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.2.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  http: ^1.1.0
  shared_preferences: ^2.2.2
  file_picker: ^6.1.1
  url_launcher: ^6.2.2
  fl_chart: ^0.65.0
  google_fonts: ^6.1.0
  flutter_svg: ^2.0.7
  cloud_firestore: ^5.4.4
  firebase_core: ^3.6.0
  firebase_auth: ^5.3.1

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^3.0.0

flutter:
  uses-material-design: true`,
  },
  'lib/main.dart': {
    title: 'lib/main.dart — MaterialApp, Tema ve Rotalar (/landing, /login, /academic, /university)',
    lines: '68 satır',
    code: `import 'package:flutter/material.dart';
import 'constants.dart';
import 'screens/landing_screen.dart';
import 'screens/login_screen.dart';
import 'screens/academic_dashboard.dart';
import 'screens/university_dashboard.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const AkademikIkApp());
}

class AkademikIkApp extends StatelessWidget {
  const AkademikIkApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'AkademiK İK — Akademik İnsan Kaynakları',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        scaffoldBackgroundColor: AppColors.cream,
        primaryColor: AppColors.hrmsRoyalBlue,
        colorScheme: ColorScheme.fromSeed(
          seedColor: AppColors.hrmsRoyalBlue,
          primary: AppColors.hrmsRoyalBlue,
          secondary: AppColors.gold,
        ),
      ),
      initialRoute: '/landing',
      routes: {
        '/landing': (context) => const LandingScreen(),
        '/login': (context) => const LoginScreen(),
        '/academic': (context) => const AcademicDashboardScreen(),
        '/university': (context) => const UniversityDashboardScreen(),
      },
    );
  }
}`,
  },
  'lib/constants.dart': {
    title: 'lib/constants.dart — AppColors (HRMS Royal Blue #1D2CF3 & Navy #1a2b4a) ve Sabitler',
    lines: '84 satır',
    code: `import 'package:flutter/material.dart';

class AppColors {
  static const Color hrmsRoyalBlue = Color(0xFF1D2CF3);
  static const Color hrmsAccentOrange = Color(0xFFFF9F43);
  static const Color navy = Color(0xFF0D1B2A);
  static const Color navyMid = Color(0xFF1A2E45);
  static const Color gold = Color(0xFFC9A84C);
  static const Color cream = Color(0xFFF8F6F1);
  static const Color green = Color(0xFF1AAB6D);
  static const Color red = Color(0xFFE74C3C);
}

class BusinessFormulas {
  /// Başarı Ücreti: Dil şartı yok -> 2.0x Brüt; YDS >= 85 / TOEFL >= 90 -> 2.5x Brüt
  static double calculateSuccessFee(double grossSalary, {required bool hasLanguageCondition}) {
    return grossSalary * (hasLanguageCondition ? 2.5 : 2.0);
  }

  /// Ders Saatli İstihdam Garanti Saat Formülü: (Haftalık Saat × Dönem Haftası) ÷ 3
  static int calculateGuaranteedHours(int weeklyHours, int semesterWeeks) {
    return ((weeklyHours * semesterWeeks) / 3).round();
  }
}`,
  },
  'lib/widgets/shared.dart': {
    title: 'lib/widgets/shared.dart — CurvedHrmsHeader, AkademikLogo, AppBadge, StatCard',
    lines: '115 satır',
    code: `import 'package:flutter/material.dart';
import '../constants.dart';

class CurvedHrmsHeader extends StatelessWidget {
  final String title;
  final String? subtitle;
  final VoidCallback? onBack;
  final Widget? trailing;

  const CurvedHrmsHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.onBack,
    this.trailing,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 48, 20, 36),
      decoration: const BoxDecoration(
        color: AppColors.hrmsRoyalBlue,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              if (onBack != null)
                GestureDetector(
                  onTap: onBack,
                  child: const CircleAvatar(
                    radius: 16,
                    backgroundColor: Colors.white24,
                    child: Icon(Icons.arrow_back, color: Colors.white, size: 18),
                  ),
                ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  title,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              if (trailing != null) trailing!,
            ],
          ),
          if (subtitle != null) ...[
            const SizedBox(height: 16),
            Text(
              subtitle!,
              style: const TextStyle(color: Colors.white70, fontSize: 13),
            ),
          ],
        ],
      ),
    );
  }
}`,
  },
  'lib/screens/academic_dashboard.dart': {
    title: 'lib/screens/academic_dashboard.dart — 5 Sekmeli BottomNavigationBar (Özet, Yayın, Gizlilik, Online, YZ)',
    lines: '340 satır',
    code: `import 'package:flutter/material.dart';
import '../constants.dart';
import '../widgets/shared.dart';

class AcademicDashboardScreen extends StatefulWidget {
  const AcademicDashboardScreen({super.key});

  @override
  State<AcademicDashboardScreen> createState() => _AcademicDashboardScreenState();
}

class _AcademicDashboardScreenState extends State<AcademicDashboardScreen> {
  int _selectedIndex = 0;
  bool _hidePhone = true;
  bool _hideEmail = true;
  bool _hideInstitution = true;
  bool _withdrawnFromPool = false;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.hrmsRoyalBlue,
      body: Column(
        children: [
          const CurvedHrmsHeader(
            title: 'Akademisyen HRMS',
            subtitle: 'Anonim Kod: AKD-2026-8412 · KVKK Korumalı',
          ),
          Expanded(
            child: Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(32)),
              ),
              child: ListView(
                padding: const EdgeInsets.all(20),
                children: [
                  SwitchListTile(
                    title: const Text('Telefon & E-Posta Gizle (KVKK)'),
                    value: _hidePhone && _hideEmail,
                    activeColor: AppColors.hrmsRoyalBlue,
                    onChanged: (val) => setState(() {
                      _hidePhone = val;
                      _hideEmail = val;
                    }),
                  ),
                  SwitchListTile(
                    title: const Text('Profili Havuzdan Çek'),
                    value: _withdrawnFromPool,
                    activeColor: AppColors.red,
                    onChanged: (val) => setState(() => _withdrawnFromPool = val),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _selectedIndex,
        selectedItemColor: AppColors.hrmsRoyalBlue,
        unselectedItemColor: Colors.grey,
        onTap: (idx) => setState(() => _selectedIndex = idx),
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.grid_view_rounded), label: 'Özet'),
          BottomNavigationBarItem(icon: Icon(Icons.menu_book_rounded), label: 'Yayınlar'),
          BottomNavigationBarItem(icon: Icon(Icons.lock_outline), label: 'Gizlilik'),
          BottomNavigationBarItem(icon: Icon(Icons.language), label: 'Online Ders'),
          BottomNavigationBarItem(icon: Icon(Icons.mail_outline), label: 'Bildirim'),
        ],
      ),
    );
  }
}`,
  },
  'lib/screens/university_dashboard.dart': {
    title: 'lib/screens/university_dashboard.dart — Kadro Sağlığı, Anonim Aday Havuzu, 2x/2.5x Sözleşme & Talep Formu',
    lines: '310 satır',
    code: `import 'package:flutter/material.dart';
import '../constants.dart';
import '../widgets/shared.dart';

class UniversityDashboardScreen extends StatefulWidget {
  const UniversityDashboardScreen({super.key});

  @override
  State<UniversityDashboardScreen> createState() => _UniversityDashboardScreenState();
}

class _UniversityDashboardScreenState extends State<UniversityDashboardScreen> {
  int _selectedIndex = 0;
  double _grossSalary = 85000;
  bool _hasLangCondition = true;

  @override
  Widget build(BuildContext context) {
    final fee = BusinessFormulas.calculateSuccessFee(
      _grossSalary,
      hasLanguageCondition: _hasLangCondition,
    );

    return Scaffold(
      backgroundColor: AppColors.hrmsRoyalBlue,
      body: Column(
        children: [
          const CurvedHrmsHeader(
            title: 'Üniversite HRMS',
            subtitle: 'Anonim Aday Havuzu & 2x/2.5x Sözleşme Motoru',
          ),
          Expanded(
            child: Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(32)),
              ),
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Hesaplanan Başarı Ücreti: ₺\${fee.toStringAsFixed(0)}',
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}`,
  },
};

export const MobileAppShowcaseView: React.FC<MobileAppShowcaseViewProps> = ({
  profiles,
  postings,
  matchRequests,
  emailNotifications,
  onTriggerDemoMatchRequestEmail,
}) => {
  const [activeMode, setActiveMode] = useState<
    'multi_showcase' | 'interactive_phone' | 'flutter_code' | 'firestore_trigger'
  >('multi_showcase');
  const [activeScreen, setActiveScreen] = useState<MobileScreenKey>('home');
  const [selectedFlutterFile, setSelectedFlutterFile] =
    useState<string>('pubspec.yaml');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  // Interactive Attendance (Punch In / Punch Out) state for Screen 5
  const [attendanceLogs, setAttendanceLogs] = useState<
    { id: string; type: 'Punch In' | 'Punch Out'; course: string; time: string; color: 'blue' | 'orange' }[]
  >([
    {
      id: 'att_1',
      type: 'Punch In',
      course: 'Deep Learning & LLM (Katar Online)',
      time: '10:00:00 AM',
      color: 'blue',
    },
    {
      id: 'att_2',
      type: 'Punch Out',
      course: 'Deep Learning & LLM (Katar Online)',
      time: '11:30:00 AM',
      color: 'orange',
    },
    {
      id: 'att_3',
      type: 'Punch In',
      course: 'Stokastik Optimizasyon (TU Berlin)',
      time: '02:00:00 PM',
      color: 'blue',
    },
    {
      id: 'att_4',
      type: 'Punch Out',
      course: 'Stokastik Optimizasyon (TU Berlin)',
      time: '03:30:00 PM',
      color: 'orange',
    },
  ]);

  const [selectedEmailPreview, setSelectedEmailPreview] =
    useState<EmailNotificationRecord | null>(null);

  const handlePunchAction = (type: 'Punch In' | 'Punch Out') => {
    const nowStr = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setAttendanceLogs((prev) => [
      {
        id: `att_${Date.now()}`,
        type,
        course:
          type === 'Punch In'
            ? 'Canlı Online Ders Oturumu Başlatıldı'
            : 'Canlı Online Ders Oturumu Tamamlandı',
        time: nowStr,
        color: type === 'Punch In' ? 'blue' : 'orange',
      },
      ...prev.slice(0, 4),
    ]);
  };

  const handleCopyCode = (key: string, code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedFile(key);
    setTimeout(() => setCopiedFile(null), 2000);
  };

  const [mobilePoolSearch, setMobilePoolSearch] = useState<string>('');
  const [mobileFavoriteIds, setMobileFavoriteIds] = useState<
    Record<string, boolean>
  >({});

  const MOBILE_DEMO_NAMES: Record<string, string> = {
    'AKD-2026-8412': 'Prof. Dr. Selim Karahan',
    'AKD-2026-5190': 'Doç. Dr. Elif Tekin',
    'AKD-2026-3044': 'Doç. Dr. Murat Aydın',
    'AKD-2026-7721': 'Prof. Dr. Zeynep Yıldırım',
    'AKD-2026-6109': 'Dr. Öğr. Üyesi Hakan Özkan',
  };

  // Sample data adapted from live profiles & postings
  const candidateCards = profiles.slice(0, 6).map((p, idx) => ({
    id: p.id,
    code: p.anonymousCode,
    name: MOBILE_DEMO_NAMES[p.anonymousCode] || `${p.title} (${p.anonymousCode})`,
    title: p.title,
    role: p.field.split(' ')[0] + ' · ' + p.city,
    score: 94 - idx * 3,
    profile: p,
  }));

  const filteredMobileCandidates = candidateCards.filter((c) => {
    if (!mobilePoolSearch.trim()) return true;
    const q = mobilePoolSearch.trim().toLowerCase();
    return (
      c.code.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.id.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      c.role.toLowerCase().includes(q)
    );
  });

  const clientCards = [
    {
      name: 'Boğaziçi Teknoloji...',
      contact: 'Prof. Dr. Kerem A.',
      role: 'Rektör Yardımcısı',
    },
    {
      name: 'Başkent İnovasyon...',
      contact: 'Dr. Selin Demir',
      role: 'İK Direktörü',
    },
    {
      name: 'Qatar Foundation...',
      contact: 'Tariq Al-Mansoor',
      role: 'Dean of Faculty',
    },
    {
      name: 'Khalifa University',
      contact: 'Dr. Omar Rashid',
      role: 'Academic HR Lead',
    },
    {
      name: 'KFUPM Riyad',
      contact: 'Prof. خالد العتيبي',
      role: 'Provost Office',
    },
    {
      name: 'TU Berlin Ortak Prg.',
      contact: 'Prof. Weber',
      role: 'Program Chair',
    },
  ];

  const salarySlips = [
    {
      code: 'AKD-2026-8412',
      role: 'Prof. Dr. · Yapay Zeka',
      amount: '₺120.000',
      dot: 'blue' as const,
    },
    {
      code: 'AKD-2026-5190',
      role: 'Doç. Dr. · Endüstri Müh.',
      amount: '₺85.000',
      dot: 'orange' as const,
    },
    {
      code: 'AKD-2026-3044',
      role: 'Doç. Dr. · Katar Online',
      amount: '$4.200',
      dot: 'blue' as const,
    },
    {
      code: 'AKD-2026-7721',
      role: 'Prof. Dr. · Bilişim Hukuku',
      amount: '₺115.000',
      dot: 'orange' as const,
    },
    {
      code: 'AKD-2026-6109',
      role: 'Dr. Öğr. Üyesi · Robotik',
      amount: '₺78.000',
      dot: 'blue' as const,
    },
    {
      code: 'AKD-2026-9920',
      role: 'Prof. Dr. · BAE Online',
      amount: '$4.800',
      dot: 'orange' as const,
    },
  ];

  const estimateItems = [
    {
      id: '#2154',
      status: 'Accepted' as const,
      uni: 'Boğaziçi Teknoloji Üni. (2,5×)',
      fee: '₺312.500',
      dot: 'blue' as const,
    },
    {
      id: '#1465',
      status: 'Accepted' as const,
      uni: 'Başkent İnovasyon Üni. (2,5×)',
      fee: '₺212.500',
      dot: 'orange' as const,
    },
    {
      id: '#34324',
      status: 'Accepted' as const,
      uni: 'Qatar Foundation (Online ÷3)',
      fee: '₺285.000',
      dot: 'blue' as const,
    },
    {
      id: '#53436',
      status: 'Pending' as const,
      uni: 'Ege Uluslararası Tek. (2,0×)',
      fee: '₺170.000',
      dot: 'orange' as const,
    },
    {
      id: '#43234',
      status: 'Rejected' as const,
      uni: 'Anadolu Vakıf Üni. (2,0×)',
      fee: '₺150.000',
      dot: 'blue' as const,
    },
  ];

  const projectItems = [
    {
      title: 'Yapay Zeka Profesör Kadrosu',
      date: '28 Kas 2026',
      files: 4,
      candidates: 8,
      progress: 85,
      dot: 'blue' as const,
    },
    {
      title: 'Katar & BAE Online Ders Modülü',
      date: '24 Kas 2026',
      files: 6,
      candidates: 12,
      progress: 100,
      dot: 'orange' as const,
    },
    {
      title: 'Endüstri Müh. Doçentlik Ataması',
      date: '19 Kas 2026',
      files: 3,
      candidates: 6,
      progress: 62,
      dot: 'blue' as const,
    },
    {
      title: 'Bilişim Hukuku & KVKK Kürsüsü',
      date: '15 Kas 2026',
      files: 5,
      candidates: 6,
      progress: 74,
      dot: 'orange' as const,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-[#1565c0] text-white rounded-2xl p-6 border border-[#00acc1]/40 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#E0F2FE]">
            <Smartphone className="w-4 h-4" />
            <span>
              AKADEMİK İK MOBİL HRMS (8 EKRAN) & FIRESTORE ONCREATE E-POSTA TETİKLEYİCİSİ
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white font-display">
            Mobil Uygulama Tasarım Vitrini, İnteraktif Simülatör & Firestore Trigger
          </h2>
          <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
            Paylaştığınız Royal Blue (<code className="text-[#E0F2FE]">#1D2CF3</code>) HRMS
            mobil uygulama tasarımındaki 8 ekranın tamamı (<strong>New HRMS 2×2 Grid</strong>,{' '}
            <strong>Employees / Anonim Adaylar</strong>, <strong>Clients / Üniversiteler</strong>,{' '}
            <strong>Employee Salary / Bordro</strong>, <strong>Attendance / Garanti Saat Yoklama</strong>,{' '}
            <strong>Estimates / 2x-2.5x Başarı Ücreti</strong>, <strong>Chats / Firestore Bildirim</strong>,{' '}
            <strong>Projects / Kadro Projeleri</strong>) canlı olarak aşağıda çalışmaktadır.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#0d47a1] rounded-xl border border-slate-700 shrink-0">
          {(
            [
              ['multi_showcase', '8 Ekran Mobil Vitrin (Görseldeki Tasarım)'],
              ['interactive_phone', 'Canlı İnteraktif Telefon'],
              ['firestore_trigger', `Firestore E-Posta Trigger (${emailNotifications.length})`],
              ['flutter_code', 'Flutter 7-Dosya Dart Kodu'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveMode(key)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeMode === key
                  ? 'bg-[#00acc1] text-white'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Firestore Trigger Test Strip */}
      <div className="bg-white border border-[#BAE6FD] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#1D2CF3]/10 text-[#1D2CF3] flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <div className="font-bold text-[#1a2b4a]">
              Firestore Tetikleyicisi: <code className="font-mono text-[#1D2CF3]">onDocumentCreated(&apos;matchRequests/&#123;requestId&#125;&apos;)</code>
            </div>
            <div className="text-[#475569]">
              Üniversite yeni bir eşleşme talebi oluşturduğunda ilgili akademisyene otomatik KVKK
              bildirim e-postası gönderilir ve mobil/web bildirim kutusuna düşer.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            const prof = profiles[0];
            const post = postings[0];
            if (prof && post) {
              onTriggerDemoMatchRequestEmail(prof, post);
            }
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#1D2CF3] hover:bg-[#1622C4] rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0"
        >
          <Zap className="w-4 h-4 text-[#FF9F43]" />
          Yeni Eşleşme Talebi Oluştur & Otomatik E-Posta Tetikle
        </button>
      </div>

      {/* MODE 1: 8-SCREEN MULTI-PHONE STUDIO SHOWCASE (Matches uploaded image_ff2b1fb0.png layout) */}
      {activeMode === 'multi_showcase' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-[#1D2CF3]">
                ROYAL BLUE (#1D2CF3) HRMS MOBİL TASARIM SİSTEMİ · 8 EKRANLI STÜDYO GÖRÜNÜMÜ
              </span>
              <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                Herhangi Bir Ekrana Tıklayarak Tam Boyutlu İnteraktif Telefonda Açabilirsiniz
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {(
                [
                  ['home', '1. New HRMS'],
                  ['employees', '2. Employees'],
                  ['clients', '3. Clients'],
                  ['salary', '4. Salary Slips'],
                  ['attendance', '5. Attendance'],
                  ['estimates', '6. Estimates'],
                  ['chats', '7. Chats'],
                  ['projects', '8. Projects'],
                ] as [MobileScreenKey, string][]
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setActiveScreen(k);
                    setActiveMode('interactive_phone');
                  }}
                  className="px-2.5 py-1 rounded-md bg-white border border-[#BAE6FD] hover:border-[#1D2CF3] text-[#1a2b4a] font-medium"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* 8 Phone Frames Grid styled after the uploaded multi-screen showcase */}
          <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-br from-[#DCEEFF] via-[#EDF2FF] to-[#E5F7F2] border border-blue-200/70">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8 items-start justify-items-center">
              {/* PHONE 1: EMPLOYEES (2-column cards with Red Lock & Amber Pencil + Orange FAB) */}
              <div
                onClick={() => {
                  setActiveScreen('employees');
                  setActiveMode('interactive_phone');
                }}
                className="w-[290px] bg-[#0d47a1] rounded-[36px] p-2.5 shadow-2xl border-4 border-white cursor-pointer hover:-translate-y-1 transition-transform"
              >
                <div className="bg-[#0d47a1] rounded-[28px] overflow-hidden relative">
                  {/* Status Bar */}
                  <div className="px-4 pt-2 pb-1 flex items-center justify-between text-[10px] text-white/90 font-mono">
                    <span>10:56</span>
                    <span>5G · 100%</span>
                  </div>
                  {/* Top Bar */}
                  <div className="px-4 py-3 flex items-center gap-3 text-white">
                    <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-sm font-semibold">Employees (Adaylar)</span>
                  </div>
                  {/* White Rounded Body */}
                  <div className="bg-white rounded-t-[28px] p-3.5 pt-4 min-h-[430px] relative">
                    <div className="grid grid-cols-2 gap-2.5">
                      {candidateCards.map((c) => (
                        <div
                          key={c.id}
                          className="bg-white rounded-2xl p-2.5 shadow-md border border-slate-100 flex flex-col items-center text-center relative"
                        >
                          <div className="w-full flex items-center justify-between mb-1">
                            <span className="w-5 h-5 rounded-full bg-red-50 text-red-500 border border-red-200 flex items-center justify-center">
                              <Lock className="w-2.5 h-2.5" />
                            </span>
                            <span className="w-5 h-5 rounded-full bg-amber-50 text-amber-500 border border-amber-200 flex items-center justify-center">
                              <Pencil className="w-2.5 h-2.5" />
                            </span>
                          </div>
                          <div className="w-11 h-11 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 my-1">
                            <User className="w-6 h-6" />
                          </div>
                          <div className="text-[11px] font-bold text-slate-800 truncate w-full">
                            {c.code}
                          </div>
                          <div className="text-[9.5px] text-slate-400 truncate w-full">
                            {c.title} · %{c.score}
                          </div>
                        </div>
                      ))}
                    </div>
                    {/* Orange Floating Action Button */}
                    <div className="absolute bottom-4 right-4 w-10 h-10 rounded-xl bg-[#FF9F43] text-white shadow-lg flex items-center justify-center">
                      <Plus className="w-5 h-5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* PHONE 2: NEW HRMS HOME (Dark bezel hero phone with 2x2 staggered cards) */}
              <div
                onClick={() => {
                  setActiveScreen('home');
                  setActiveMode('interactive_phone');
                }}
                className="w-[290px] bg-[#1E2229] rounded-[38px] p-3 shadow-2xl border-2 border-slate-700 cursor-pointer hover:-translate-y-1 transition-transform"
              >
                <div className="bg-[#232FD9] rounded-[28px] overflow-hidden relative">
                  {/* Notch */}
                  <div className="w-24 h-3.5 bg-[#1E2229] rounded-b-xl mx-auto" />
                  {/* Top Bar */}
                  <div className="px-4 pt-3 pb-2 flex items-center justify-between text-white">
                    <Menu className="w-4 h-4" />
                    <MoreVertical className="w-4 h-4" />
                  </div>
                  {/* Brand Title */}
                  <div className="px-5 pt-1 pb-6 flex items-center justify-center gap-2.5 text-white">
                    <Crosshair className="w-8 h-8 text-white/90" />
                    <div>
                      <div className="text-lg font-bold tracking-tight">AkademiK HRMS</div>
                      <div className="text-[10px] text-blue-200">KVKK & 8-Kriter YZ Platformu</div>
                    </div>
                  </div>
                  {/* White Curved Body with 2x2 Staggered Cards */}
                  <div className="bg-white rounded-t-[32px] px-4 pt-5 pb-8 min-h-[395px]">
                    <div className="grid grid-cols-2 gap-3.5">
                      {/* Card 1: Projects */}
                      <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate-100 flex flex-col items-center text-center -mt-7">
                        <div className="w-12 h-12 rounded-full border border-[#FF9F43]/50 bg-amber-50/50 text-[#FF9F43] flex items-center justify-center mb-2">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="text-base font-bold text-slate-900">140</div>
                        <div className="text-[11px] font-medium text-slate-600">
                          Projects (İlan)
                        </div>
                      </div>

                      {/* Card 2: Clients */}
                      <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate-100 flex flex-col items-center text-center mt-2">
                        <div className="w-12 h-12 rounded-full border border-[#0d47a1]/40 bg-blue-50/50 text-[#0d47a1] flex items-center justify-center mb-2">
                          <User className="w-5 h-5" />
                        </div>
                        <div className="text-base font-bold text-slate-900">50</div>
                        <div className="text-[11px] font-medium text-slate-600">
                          Clients (Üni.)
                        </div>
                      </div>

                      {/* Card 3: Employees */}
                      <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate-100 flex flex-col items-center text-center -mt-3">
                        <div className="w-12 h-12 rounded-full border border-[#FF9F43]/50 bg-amber-50/50 text-[#FF9F43] flex items-center justify-center mb-2">
                          <Users className="w-5 h-5" />
                        </div>
                        <div className="text-base font-bold text-slate-900">768</div>
                        <div className="text-[11px] font-medium text-slate-600">
                          Employees (Aday)
                        </div>
                      </div>

                      {/* Card 4: Invoices */}
                      <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate-100 flex flex-col items-center text-center mt-3">
                        <div className="w-12 h-12 rounded-full border border-[#0d47a1]/40 bg-blue-50/50 text-[#0d47a1] flex items-center justify-center mb-2">
                          <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div className="text-base font-bold text-slate-900">140</div>
                        <div className="text-[11px] font-medium text-slate-600">
                          Invoices (Sözleşme)
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 p-3 rounded-xl bg-blue-50/80 border border-blue-100 text-[10px] text-slate-700 text-center">
                      Başarı Ücreti: <strong>2× / 2,5× Brüt</strong> · Garanti:{' '}
                      <strong>(Saat×Hafta)÷3</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* PHONE 3: EMPLOYEE SALARY (List of Pay Slips with Green Generate Payslip pill) */}
              <div
                onClick={() => {
                  setActiveScreen('salary');
                  setActiveMode('interactive_phone');
                }}
                className="w-[290px] bg-[#0d47a1] rounded-[36px] p-2.5 shadow-2xl border-4 border-white cursor-pointer hover:-translate-y-1 transition-transform"
              >
                <div className="bg-[#0d47a1] rounded-[28px] overflow-hidden relative">
                  <div className="px-4 pt-2 pb-1 flex items-center justify-between text-[10px] text-white/90 font-mono">
                    <span>10:58</span>
                    <span>5G · 100%</span>
                  </div>
                  <div className="px-4 pt-2 pb-4 text-white">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-sm font-semibold">Employee Salary</span>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-[11px] text-blue-100">List of Pay Slips</span>
                      <Calculator className="w-4 h-4 text-white/90" />
                    </div>
                  </div>
                  <div className="bg-white rounded-t-[28px] p-3.5 pt-4 min-h-[410px] relative">
                    <div className="space-y-2.5 relative before:content-[''] before:absolute before:left-1.5 before:top-3 before:bottom-3 before:w-[1.5px] before:bg-slate-200">
                      {salarySlips.map((slip, i) => (
                        <div key={i} className="flex items-center gap-2.5 relative pl-4">
                          <span
                            className={`w-2.5 h-2.5 rounded-full absolute left-0.5 ${
                              slip.dot === 'blue' ? 'bg-[#0d47a1]' : 'bg-[#FF9F43]'
                            }`}
                          />
                          <div className="flex-1 bg-white rounded-full px-3 py-2 shadow-sm border border-slate-100 flex items-center justify-between gap-1">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-bold text-slate-800 truncate">
                                  {slip.code}
                                </span>
                                <span className="px-1.5 py-0.5 rounded-full bg-[#2ECC71] text-white text-[8px] font-bold whitespace-nowrap">
                                  Generate Payslip
                                </span>
                              </div>
                              <div className="text-[9px] text-slate-400 truncate">
                                {slip.role}
                              </div>
                            </div>
                            <div className="flex items-center text-[10px] font-mono font-semibold text-slate-600 shrink-0">
                              <span>{slip.amount}</span>
                              <ChevronRight className="w-3 h-3 text-[#FF9F43]" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="absolute bottom-4 right-4 w-10 h-10 rounded-xl bg-[#FF9F43] text-white shadow-lg flex items-center justify-center">
                      <Plus className="w-5 h-5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* PHONE 4: ATTENDANCE (Punch In / Punch Out Biometric Cards + Garanti Saat Pill) */}
              <div
                onClick={() => {
                  setActiveScreen('attendance');
                  setActiveMode('interactive_phone');
                }}
                className="w-[290px] bg-[#0d47a1] rounded-[36px] p-2.5 shadow-2xl border-4 border-white cursor-pointer hover:-translate-y-1 transition-transform"
              >
                <div className="bg-[#0d47a1] rounded-[28px] overflow-hidden relative">
                  <div className="px-4 pt-2 pb-1 flex items-center justify-between text-[10px] text-white/90 font-mono">
                    <span>10:58</span>
                    <span>5G · 100%</span>
                  </div>
                  <div className="px-4 pt-2 pb-8 text-white">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-sm font-semibold">Attendance (Online Ders)</span>
                    </div>
                    <div className="text-center text-xs text-blue-100 mt-2">
                      28 November, 2026
                    </div>
                  </div>
                  <div className="bg-white rounded-t-[28px] px-4 pt-4 pb-5 min-h-[395px]">
                    {/* Twin Fingerprint Punch Cards */}
                    <div className="grid grid-cols-2 gap-3 -mt-9 mb-4">
                      <div className="bg-white rounded-2xl p-3 shadow-lg border border-slate-100 flex flex-col items-center text-center">
                        <div className="w-11 h-11 rounded-full border-2 border-[#FF9F43] flex items-center justify-center text-[#0d47a1] relative mb-1.5">
                          <Fingerprint className="w-6 h-6" />
                          <span className="w-3.5 h-3.5 rounded-full bg-[#2ECC71] text-white flex items-center justify-center absolute -top-0.5 -right-0.5 text-[8px]">
                            ✓
                          </span>
                        </div>
                        <div className="text-[11px] font-bold text-slate-800">Punch In</div>
                        <div className="text-[9.5px] font-mono text-slate-400">10:00:00</div>
                      </div>
                      <div className="bg-white rounded-2xl p-3 shadow-lg border border-slate-100 flex flex-col items-center text-center mt-2">
                        <div className="w-11 h-11 rounded-full border-2 border-[#FF9F43] flex items-center justify-center text-[#0d47a1] relative mb-1.5">
                          <Fingerprint className="w-6 h-6" />
                          <span className="w-3.5 h-3.5 rounded-full bg-[#2ECC71] text-white flex items-center justify-center absolute -top-0.5 -right-0.5 text-[8px]">
                            ✓
                          </span>
                        </div>
                        <div className="text-[11px] font-bold text-slate-800">Punch Out</div>
                        <div className="text-[9.5px] font-mono text-slate-400">13:00:00</div>
                      </div>
                    </div>

                    <div className="text-xs font-bold text-slate-800 mb-2">Logs</div>
                    <div className="space-y-2 relative before:content-[''] before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-[1.5px] before:bg-slate-200">
                      {attendanceLogs.slice(0, 4).map((log) => (
                        <div key={log.id} className="flex items-center gap-2.5 relative pl-4">
                          <span
                            className={`w-2.5 h-2.5 rounded-full absolute left-0.5 ${
                              log.color === 'blue' ? 'bg-[#0d47a1]' : 'bg-[#FF9F43]'
                            }`}
                          />
                          <div className="flex-1 bg-white rounded-full px-3.5 py-2 shadow-sm border border-slate-100 flex items-center justify-between text-[10px]">
                            <span className="font-semibold text-slate-700">{log.type}</span>
                            <span className="font-mono font-bold text-slate-800">{log.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 py-2 rounded-full border border-[#FF9F43] text-center text-xs font-semibold text-[#FF9F43]">
                      16:00:00 Garanti Saat ((3×16)÷3)
                    </div>
                  </div>
                </div>
              </div>

              {/* PHONE 5: ESTIMATES (2x / 2.5x Başarı Ücreti Teklifleri) */}
              <div
                onClick={() => {
                  setActiveScreen('estimates');
                  setActiveMode('interactive_phone');
                }}
                className="w-[290px] bg-[#0d47a1] rounded-[36px] p-2.5 shadow-2xl border-4 border-white cursor-pointer hover:-translate-y-1 transition-transform"
              >
                <div className="bg-[#0d47a1] rounded-[28px] overflow-hidden relative">
                  <div className="px-4 pt-2 pb-1 flex items-center justify-between text-[10px] text-white/90 font-mono">
                    <span>10:58</span>
                    <span>5G · 100%</span>
                  </div>
                  <div className="px-4 pt-2 pb-4 text-white">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-sm font-semibold">Estimates (Başarı Ücreti)</span>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-[11px] text-blue-100">List of Estimates (2× / 2,5×)</span>
                      <Calculator className="w-4 h-4 text-white/90" />
                    </div>
                  </div>
                  <div className="bg-white rounded-t-[28px] p-3.5 pt-4 min-h-[395px]">
                    <div className="space-y-3 relative before:content-[''] before:absolute before:left-1.5 before:top-3 before:bottom-3 before:w-[1.5px] before:bg-slate-200">
                      {estimateItems.map((est, i) => (
                        <div key={i} className="flex items-center gap-2.5 relative pl-4">
                          <span
                            className={`w-2.5 h-2.5 rounded-full absolute left-0.5 ${
                              est.dot === 'blue' ? 'bg-[#0d47a1]' : 'bg-[#FF9F43]'
                            }`}
                          />
                          <div className="flex-1 bg-white rounded-full px-3.5 py-2.5 shadow-sm border border-slate-100 flex items-center justify-between gap-1">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10.5px] font-bold text-slate-800">
                                  {est.id}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-white text-[8px] font-bold ${
                                    est.status === 'Accepted'
                                      ? 'bg-[#2ECC71]'
                                      : est.status === 'Pending'
                                      ? 'bg-[#E74C3C]'
                                      : 'bg-[#FF9F43]'
                                  }`}
                                >
                                  {est.status}
                                </span>
                              </div>
                              <div className="text-[9px] text-slate-400 truncate mt-0.5">
                                {est.uni}
                              </div>
                            </div>
                            <div className="flex items-center text-[10px] font-mono font-semibold text-slate-600 shrink-0">
                              <span>{est.fee}</span>
                              <ChevronRight className="w-3 h-3 text-[#FF9F43]" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* PHONE 6: CLIENTS (Üniversiteler 2-Column Grid) */}
              <div
                onClick={() => {
                  setActiveScreen('clients');
                  setActiveMode('interactive_phone');
                }}
                className="w-[290px] bg-[#0d47a1] rounded-[36px] p-2.5 shadow-2xl border-4 border-white cursor-pointer hover:-translate-y-1 transition-transform"
              >
                <div className="bg-[#0d47a1] rounded-[28px] overflow-hidden relative">
                  <div className="px-4 pt-2 pb-1 flex items-center justify-between text-[10px] text-white/90 font-mono">
                    <span>10:57</span>
                    <span>5G · 100%</span>
                  </div>
                  <div className="px-4 py-3 flex items-center gap-3 text-white">
                    <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-sm font-semibold">Clients (Üniversiteler)</span>
                  </div>
                  <div className="bg-white rounded-t-[28px] p-3.5 pt-4 min-h-[410px]">
                    <div className="grid grid-cols-2 gap-2.5">
                      {clientCards.map((cl, i) => (
                        <div
                          key={i}
                          className="bg-white rounded-2xl p-2.5 shadow-md border border-slate-100 flex flex-col items-center text-center"
                        >
                          <div className="w-full flex items-center justify-between mb-1">
                            <span className="w-5 h-5 rounded-full bg-red-50 text-red-500 border border-red-200 flex items-center justify-center">
                              <Lock className="w-2.5 h-2.5" />
                            </span>
                            <span className="w-5 h-5 rounded-full bg-amber-50 text-amber-500 border border-amber-200 flex items-center justify-center">
                              <Pencil className="w-2.5 h-2.5" />
                            </span>
                          </div>
                          <div className="w-11 h-11 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 my-1">
                            <Building2 className="w-5 h-5" />
                          </div>
                          <div className="text-[10.5px] font-bold text-slate-800 truncate w-full">
                            {cl.name}
                          </div>
                          <div className="text-[9px] text-slate-500 truncate w-full">
                            {cl.contact}
                          </div>
                          <div className="text-[8.5px] font-semibold text-slate-400">
                            {cl.role}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* PHONE 7: CHATS & FIRESTORE EMAIL NOTIFICATIONS */}
              <div
                onClick={() => {
                  setActiveScreen('chats');
                  setActiveMode('interactive_phone');
                }}
                className="w-[290px] bg-[#0d47a1] rounded-[36px] p-2.5 shadow-2xl border-4 border-white cursor-pointer hover:-translate-y-1 transition-transform"
              >
                <div className="bg-[#0d47a1] rounded-[28px] overflow-hidden relative">
                  <div className="px-4 pt-2 pb-1 flex items-center justify-between text-[10px] text-white/90 font-mono">
                    <span>10:57</span>
                    <span>5G · 100%</span>
                  </div>
                  <div className="px-4 pt-2 pb-4 text-white">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-sm font-semibold">Chats & E-Posta</span>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-[11px] text-blue-100">
                        List of Chat & Trigger History
                      </span>
                      <MessageSquare className="w-4 h-4 text-white/90" />
                    </div>
                  </div>
                  <div className="bg-white rounded-t-[28px] p-3.5 pt-4 min-h-[395px]">
                    <div className="space-y-3 relative before:content-[''] before:absolute before:left-1.5 before:top-3 before:bottom-3 before:w-[1.5px] before:bg-slate-200">
                      {emailNotifications.slice(0, 5).map((item, i) => (
                        <div key={item.id} className="flex items-center gap-2.5 relative pl-4">
                          <span
                            className={`w-2.5 h-2.5 rounded-full absolute left-0.5 ${
                              i % 2 === 0 ? 'bg-[#0d47a1]' : 'bg-[#FF9F43]'
                            }`}
                          />
                          <div className="flex-1 bg-white rounded-full px-3 py-2 shadow-sm border border-slate-100 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 shrink-0">
                                <Mail className="w-4 h-4 text-[#0d47a1]" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[10px] font-bold text-slate-800 truncate">
                                  {item.universityName}
                                </div>
                                <div className="text-[9px] text-slate-400 truncate">
                                  E-Posta → {item.recipientAnonymousCode} (%{item.matchScore})
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col items-end shrink-0">
                              <span className="px-1.5 py-0.2 rounded-full bg-[#FF9F43] text-white text-[8px] font-bold">
                                1 &gt;
                              </span>
                              <span className="text-[8px] text-slate-400 mt-0.5">
                                {item.createdAtLabel}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* PHONE 8: PROJECTS (Kadro & İlan Projeleri with Mint Progress Bars) */}
              <div
                onClick={() => {
                  setActiveScreen('projects');
                  setActiveMode('interactive_phone');
                }}
                className="w-[290px] bg-[#0d47a1] rounded-[36px] p-2.5 shadow-2xl border-4 border-white cursor-pointer hover:-translate-y-1 transition-transform"
              >
                <div className="bg-[#0d47a1] rounded-[28px] overflow-hidden relative">
                  <div className="px-4 pt-2 pb-1 flex items-center justify-between text-[10px] text-white/90 font-mono">
                    <span>10:56</span>
                    <span>5G · 100%</span>
                  </div>
                  <div className="px-4 pt-2 pb-4 text-white">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-sm font-semibold">Projects (Kadro)</span>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-[11px] text-blue-100">Project List</span>
                      <FolderKanban className="w-4 h-4 text-white/90" />
                    </div>
                  </div>
                  <div className="bg-white rounded-t-[28px] p-3.5 pt-4 min-h-[395px]">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-3 pl-2">
                      <span>Sort</span>
                      <Filter className="w-3.5 h-3.5 text-slate-500" />
                    </div>
                    <div className="space-y-3 relative before:content-[''] before:absolute before:left-1.5 before:top-3 before:bottom-3 before:w-[1.5px] before:bg-slate-200">
                      {projectItems.map((prj, i) => (
                        <div key={i} className="flex items-center gap-2.5 relative pl-4">
                          <span
                            className={`w-2.5 h-2.5 rounded-full absolute left-0.5 ${
                              prj.dot === 'blue' ? 'bg-[#0d47a1]' : 'bg-[#FF9F43]'
                            }`}
                          />
                          <div className="flex-1 bg-white rounded-2xl p-2.5 shadow-sm border border-slate-100 relative overflow-hidden">
                            {/* Mint green progress fill just like the reference image */}
                            <div
                              className="absolute inset-y-0 left-0 bg-[#D4F5E2]/80 pointer-events-none"
                              style={{ width: `${prj.progress}%` }}
                            />
                            <div className="relative z-10">
                              <div className="text-[10.5px] font-bold text-slate-800 truncate">
                                {prj.title}
                              </div>
                              <div className="flex items-center justify-between text-[9px] text-slate-600 mt-1.5">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-2.5 h-2.5" />
                                  {prj.date}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Paperclip className="w-2.5 h-2.5" />
                                  {prj.files}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Users className="w-2.5 h-2.5" />
                                  {prj.candidates}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: INTERACTIVE SINGLE PHONE SIMULATOR + LIVE FIRESTORE TRIGGER FEED */}
      {activeMode === 'interactive_phone' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Screen Selector & Live Actions */}
          <div className="lg:col-span-5 bg-white border border-[#BAE6FD] rounded-2xl p-6 space-y-5">
            <div className="border-b border-[#BAE6FD] pb-4">
              <span className="text-xs font-semibold text-[#1D2CF3]">
                CANLI İNTERAKTİF MOBİL SİMÜLATÖR
              </span>
              <h3 className="text-lg font-bold text-[#1a2b4a] font-display mt-0.5">
                8 Mobil Ekran Arasında Geçiş Yapın ve Özellikleri Test Edin
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {(
                [
                  ['home', '1. Ana Menü (New HRMS)'],
                  ['employees', '2. Aday Havuzu (Employees)'],
                  ['clients', '3. Üniversiteler (Clients)'],
                  ['salary', '4. Maaş & Bordro (Salary)'],
                  ['attendance', '5. Garanti Saat (Attendance)'],
                  ['estimates', '6. Başarı Ücreti (Estimates)'],
                  ['chats', '7. Mesaj & E-Posta (Chats)'],
                  ['projects', '8. Kadro Projeleri (Projects)'],
                ] as [MobileScreenKey, string][]
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setActiveScreen(k)}
                  className={`px-3.5 py-2.5 rounded-xl font-semibold text-left transition-colors ${
                    activeScreen === k
                      ? 'bg-[#0d47a1] text-white shadow-sm'
                      : 'bg-[#f5f7fa] text-[#1a2b4a] hover:bg-[#BAE6FD]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="p-4 bg-[#f5f7fa] border border-[#BAE6FD] rounded-xl space-y-3 text-xs">
              <div className="font-bold text-[#1a2b4a]">
                Mobil Ekranda Canlı Test Edebileceğiniz Aksiyonlar:
              </div>
              <ul className="space-y-1.5 text-[#475569] list-disc pl-4">
                <li>
                  <strong>New HRMS Ana Menü:</strong> 4 büyük karttan herhangi birine tıklayarak ilgili modüle geçin.
                </li>
                <li>
                  <strong>Employees (Adaylar):</strong> Aday kartındaki{' '}
                  <strong className="text-[#0d47a1]">Eşleşme Talebi & E-Posta Tetikle</strong> butonuna basarak Firestore <code className="font-mono">onCreate</code> e-postasını gönderin.
                </li>
                <li>
                  <strong>Attendance (Yoklama):</strong>{' '}
                  <strong className="text-[#FF9F43]">Punch In</strong> veya{' '}
                  <strong className="text-[#FF9F43]">Punch Out</strong> parmak izi kartlarına tıklayarak yeni ders saati kaydı ekleyin.
                </li>
              </ul>
            </div>
          </div>

          {/* Right: Interactive High-Resolution Mobile Phone */}
          <div className="lg:col-span-7 flex justify-center">
            <div className="w-[360px] bg-[#1E2229] rounded-[46px] p-3.5 shadow-2xl border-4 border-slate-700">
              <div className="bg-[#0d47a1] rounded-[36px] overflow-hidden relative min-h-[650px] flex flex-col">
                {/* Notch & Status Bar */}
                <div className="w-28 h-4 bg-[#1E2229] rounded-b-xl mx-auto" />
                <div className="px-6 pt-2 pb-1 flex items-center justify-between text-[11px] text-white/90 font-mono">
                  <span>10:58</span>
                  <span>AkademiK 5G · 100%</span>
                </div>

                {/* Top App Header */}
                <div className="px-5 pt-2 pb-5 text-white flex items-center justify-between">
                  {activeScreen !== 'home' ? (
                    <button
                      type="button"
                      onClick={() => setActiveScreen('home')}
                      className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  ) : (
                    <Menu className="w-5 h-5" />
                  )}
                  <span className="text-sm font-bold tracking-tight">
                    {activeScreen === 'home' && 'AkademiK HRMS'}
                    {activeScreen === 'employees' && 'Employees (Anonim Adaylar)'}
                    {activeScreen === 'clients' && 'Clients (Üniversiteler)'}
                    {activeScreen === 'salary' && 'Employee Salary & Bordro'}
                    {activeScreen === 'attendance' && 'Attendance (Garanti Saat)'}
                    {activeScreen === 'estimates' && 'Estimates (2× / 2,5× Teklif)'}
                    {activeScreen === 'chats' && 'Chats & Firestore E-Posta'}
                    {activeScreen === 'projects' && 'Projects (Kadro İlanları)'}
                  </span>
                  <MoreVertical className="w-4 h-4" />
                </div>

                {/* Screen Content Body */}
                <div className="flex-1 bg-white rounded-t-[34px] p-5 overflow-y-auto relative">
                  {activeScreen === 'home' && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-center gap-3 py-2 text-[#0d47a1]">
                        <Crosshair className="w-8 h-8" />
                        <div>
                          <div className="text-base font-bold text-slate-900">
                            New HRMS · AkademiK İK
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Bir modüle dokunarak ekranı açın
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          type="button"
                          onClick={() => setActiveScreen('projects')}
                          className="bg-white rounded-2xl p-5 shadow-lg border border-slate-100 flex flex-col items-center text-center hover:border-[#0d47a1] transition-all"
                        >
                          <div className="w-12 h-12 rounded-full border border-[#FF9F43] bg-amber-50 text-[#FF9F43] flex items-center justify-center mb-2">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div className="text-xl font-bold text-slate-900">140</div>
                          <div className="text-xs text-slate-600">Projects (İlan)</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveScreen('clients')}
                          className="bg-white rounded-2xl p-5 shadow-lg border border-slate-100 flex flex-col items-center text-center hover:border-[#0d47a1] transition-all mt-3"
                        >
                          <div className="w-12 h-12 rounded-full border border-[#0d47a1] bg-blue-50 text-[#0d47a1] flex items-center justify-center mb-2">
                            <User className="w-5 h-5" />
                          </div>
                          <div className="text-xl font-bold text-slate-900">50</div>
                          <div className="text-xs text-slate-600">Clients (Üniversite)</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveScreen('employees')}
                          className="bg-white rounded-2xl p-5 shadow-lg border border-slate-100 flex flex-col items-center text-center hover:border-[#0d47a1] transition-all -mt-2"
                        >
                          <div className="w-12 h-12 rounded-full border border-[#FF9F43] bg-amber-50 text-[#FF9F43] flex items-center justify-center mb-2">
                            <Users className="w-5 h-5" />
                          </div>
                          <div className="text-xl font-bold text-slate-900">768</div>
                          <div className="text-xs text-slate-600">Employees (Aday)</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveScreen('estimates')}
                          className="bg-white rounded-2xl p-5 shadow-lg border border-slate-100 flex flex-col items-center text-center hover:border-[#0d47a1] transition-all mt-2"
                        >
                          <div className="w-12 h-12 rounded-full border border-[#0d47a1] bg-blue-50 text-[#0d47a1] flex items-center justify-center mb-2">
                            <FileSpreadsheet className="w-5 h-5" />
                          </div>
                          <div className="text-xl font-bold text-slate-900">140</div>
                          <div className="text-xs text-slate-600">Invoices (Sözleşme)</div>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => setActiveScreen('attendance')}
                          className="py-2.5 px-3 rounded-xl bg-blue-50 text-[#0d47a1] text-xs font-bold"
                        >
                          Attendance (Garanti Saat)
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveScreen('chats')}
                          className="py-2.5 px-3 rounded-xl bg-amber-50 text-amber-800 text-xs font-bold"
                        >
                          Chats & E-Posta ({emailNotifications.length})
                        </button>
                      </div>
                    </div>
                  )}

                  {activeScreen === 'employees' && (
                    <div className="space-y-3 pb-12">
                      <input
                        type="search"
                        value={mobilePoolSearch}
                        onChange={(e) => setMobilePoolSearch(e.target.value)}
                        placeholder="İsim veya Anonim ID (AKD-2026-...) ara..."
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0d47a1]"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        {filteredMobileCandidates.map((c) => {
                          const isFav = Boolean(mobileFavoriteIds[c.id]);
                          return (
                            <div
                              key={c.id}
                              className={`bg-white rounded-2xl p-3 shadow-md border flex flex-col items-center text-center ${
                                isFav
                                  ? 'border-amber-400 ring-1 ring-amber-300'
                                  : 'border-slate-100'
                              }`}
                            >
                              <div className="w-full flex items-center justify-between mb-1">
                                <span className="w-5 h-5 rounded-full bg-red-50 text-red-500 border border-red-200 flex items-center justify-center">
                                  <Lock className="w-2.5 h-2.5" />
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMobileFavoriteIds((prev) => ({
                                      ...prev,
                                      [c.id]: !prev[c.id],
                                    }))
                                  }
                                  aria-pressed={isFav}
                                  aria-label="Favorite"
                                  title={isFav ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
                                  className={`h-5 px-1.5 rounded-full border flex items-center gap-0.5 text-[9px] font-bold transition-colors ${
                                    isFav
                                      ? 'bg-amber-400 text-slate-900 border-amber-400'
                                      : 'bg-slate-50 text-slate-500 border-slate-200'
                                  }`}
                                >
                                  <Star
                                    className={`w-2.5 h-2.5 ${
                                      isFav
                                        ? 'fill-slate-900 text-slate-900'
                                        : 'text-amber-500'
                                    }`}
                                  />
                                  <span>{isFav ? 'Favori' : 'Favorite'}</span>
                                </button>
                                <span className="w-5 h-5 rounded-full bg-amber-50 text-amber-500 border border-amber-200 flex items-center justify-center">
                                  <Pencil className="w-2.5 h-2.5" />
                                </span>
                              </div>
                              <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 my-1">
                                <User className="w-6 h-6" />
                              </div>
                              <div className="text-[11px] font-bold text-slate-800 truncate w-full">
                                {c.name}
                              </div>
                              <div className="text-[10px] font-mono font-semibold text-[#0d47a1] truncate w-full">
                                {c.code}
                              </div>
                              <div className="text-[9.5px] text-slate-500 truncate w-full">
                                {c.title} · %{c.score} Uyum
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (postings[0]) {
                                    onTriggerDemoMatchRequestEmail(c.profile, postings[0]);
                                    setActiveScreen('chats');
                                  }
                                }}
                                className="mt-2 w-full py-1.5 px-2 rounded-lg bg-[#0d47a1] text-white text-[10px] font-semibold"
                              >
                                Eşleş & E-Posta Tetikle
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {activeScreen === 'clients' && (
                    <div className="grid grid-cols-2 gap-3">
                      {clientCards.map((cl, i) => (
                        <div
                          key={i}
                          className="bg-white rounded-2xl p-3 shadow-md border border-slate-100 flex flex-col items-center text-center"
                        >
                          <div className="w-full flex items-center justify-between mb-1">
                            <span className="w-5 h-5 rounded-full bg-red-50 text-red-500 border border-red-200 flex items-center justify-center">
                              <Lock className="w-2.5 h-2.5" />
                            </span>
                            <span className="w-5 h-5 rounded-full bg-amber-50 text-amber-500 border border-amber-200 flex items-center justify-center">
                              <Pencil className="w-2.5 h-2.5" />
                            </span>
                          </div>
                          <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 my-1">
                            <Building2 className="w-6 h-6" />
                          </div>
                          <div className="text-xs font-bold text-slate-800 truncate w-full">
                            {cl.name}
                          </div>
                          <div className="text-[10px] text-slate-500">{cl.contact}</div>
                          <div className="text-[9px] font-semibold text-slate-400">
                            {cl.role}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeScreen === 'salary' && (
                    <div className="space-y-3">
                      {salarySlips.map((slip, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <span
                            className={`w-3 h-3 rounded-full shrink-0 ${
                              slip.dot === 'blue' ? 'bg-[#0d47a1]' : 'bg-[#FF9F43]'
                            }`}
                          />
                          <div className="flex-1 bg-white rounded-full px-4 py-2.5 shadow-sm border border-slate-100 flex items-center justify-between">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-800">
                                  {slip.code}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-[#2ECC71] text-white text-[9px] font-bold">
                                  Generate Payslip
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400">{slip.role}</div>
                            </div>
                            <div className="text-xs font-mono font-bold text-slate-700">
                              {slip.amount} &gt;
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeScreen === 'attendance' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => handlePunchAction('Punch In')}
                          className="bg-white rounded-2xl p-3.5 shadow-md border border-slate-100 flex flex-col items-center text-center hover:border-[#0d47a1]"
                        >
                          <div className="w-12 h-12 rounded-full border-2 border-[#FF9F43] flex items-center justify-center text-[#0d47a1] mb-1.5">
                            <Fingerprint className="w-6 h-6" />
                          </div>
                          <div className="text-xs font-bold text-slate-800">
                            Punch In (Ders Başlat)
                          </div>
                          <div className="text-[10px] text-slate-400">Dokun & Kaydet</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePunchAction('Punch Out')}
                          className="bg-white rounded-2xl p-3.5 shadow-md border border-slate-100 flex flex-col items-center text-center hover:border-[#0d47a1]"
                        >
                          <div className="w-12 h-12 rounded-full border-2 border-[#FF9F43] flex items-center justify-center text-[#0d47a1] mb-1.5">
                            <Fingerprint className="w-6 h-6" />
                          </div>
                          <div className="text-xs font-bold text-slate-800">
                            Punch Out (Ders Bitir)
                          </div>
                          <div className="text-[10px] text-slate-400">Dokun & Kaydet</div>
                        </button>
                      </div>

                      <div className="text-xs font-bold text-slate-800">Logs</div>
                      <div className="space-y-2.5">
                        {attendanceLogs.map((log) => (
                          <div key={log.id} className="flex items-center gap-2.5">
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                log.color === 'blue' ? 'bg-[#0d47a1]' : 'bg-[#FF9F43]'
                              }`}
                            />
                            <div className="flex-1 bg-white rounded-full px-4 py-2 shadow-sm border border-slate-100 flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-700">{log.type}</span>
                              <span className="font-mono font-bold text-slate-800">
                                {log.time}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="py-2.5 rounded-full border border-[#FF9F43] text-center text-xs font-bold text-[#FF9F43]">
                        16:00:00 Garanti Saat ((3 Saat × 16 Hafta) ÷ 3)
                      </div>
                    </div>
                  )}

                  {activeScreen === 'estimates' && (
                    <div className="space-y-3">
                      {estimateItems.map((est, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <span
                            className={`w-3 h-3 rounded-full shrink-0 ${
                              est.dot === 'blue' ? 'bg-[#0d47a1]' : 'bg-[#FF9F43]'
                            }`}
                          />
                          <div className="flex-1 bg-white rounded-full px-4 py-2.5 shadow-sm border border-slate-100 flex items-center justify-between">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-800">
                                  {est.id}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-white text-[9px] font-bold ${
                                    est.status === 'Accepted'
                                      ? 'bg-[#2ECC71]'
                                      : est.status === 'Pending'
                                      ? 'bg-[#E74C3C]'
                                      : 'bg-[#FF9F43]'
                                  }`}
                                >
                                  {est.status}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400">{est.uni}</div>
                            </div>
                            <div className="text-xs font-mono font-bold text-slate-700">
                              {est.fee} &gt;
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeScreen === 'chats' && (
                    <div className="space-y-3">
                      <div className="text-[11px] font-semibold text-[#0d47a1]">
                        Firestore onCreate E-Posta & Mesaj Geçmişi ({emailNotifications.length})
                      </div>
                      {emailNotifications.map((item, i) => (
                        <div
                          key={item.id}
                          onClick={() => setSelectedEmailPreview(item)}
                          className="flex items-center gap-2.5 cursor-pointer"
                        >
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              i % 2 === 0 ? 'bg-[#0d47a1]' : 'bg-[#FF9F43]'
                            }`}
                          />
                          <div className="flex-1 bg-white rounded-2xl px-3.5 py-2.5 shadow-sm border border-slate-100 hover:border-[#0d47a1] flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-800 truncate">
                                {item.universityName}
                              </div>
                              <div className="text-[10px] text-slate-500 truncate">
                                Otomatik E-Posta → {item.recipientAnonymousCode} (%{item.matchScore})
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-[#FF9F43] text-white text-[9px] font-bold shrink-0">
                              Aç &gt;
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeScreen === 'projects' && (
                    <div className="space-y-3">
                      {projectItems.map((prj, i) => (
                        <div key={i} className="flex items-center gap-2.5">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              prj.dot === 'blue' ? 'bg-[#0d47a1]' : 'bg-[#FF9F43]'
                            }`}
                          />
                          <div className="flex-1 bg-white rounded-2xl p-3 shadow-sm border border-slate-100 relative overflow-hidden">
                            <div
                              className="absolute inset-y-0 left-0 bg-[#D4F5E2]/80 pointer-events-none"
                              style={{ width: `${prj.progress}%` }}
                            />
                            <div className="relative z-10">
                              <div className="text-xs font-bold text-slate-800">
                                {prj.title}
                              </div>
                              <div className="flex items-center justify-between text-[10px] text-slate-600 mt-1.5">
                                <span>{prj.date}</span>
                                <span>{prj.files} Dosya</span>
                                <span>{prj.candidates} Aday</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Tab Bar inside Interactive Phone */}
                <div className="bg-white border-t border-slate-200 px-3 py-2 flex items-center justify-around text-[10px]">
                  {(
                    [
                      ['home', 'HRMS'],
                      ['employees', 'Adaylar'],
                      ['attendance', 'Yoklama'],
                      ['estimates', 'Teklifler'],
                      ['chats', 'E-Posta'],
                    ] as [MobileScreenKey, string][]
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setActiveScreen(k)}
                      className={`px-2 py-1 rounded-lg font-bold ${
                        activeScreen === k
                          ? 'text-[#0d47a1] bg-blue-50'
                          : 'text-slate-400'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE 3: FIRESTORE ONCREATE EMAIL TRIGGER LOGS & CLOUD FUNCTION CODE */}
      {activeMode === 'firestore_trigger' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Triggered Email Notifications Inbox */}
          <div className="lg:col-span-6 bg-white border border-[#BAE6FD] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-4">
              <div>
                <span className="text-xs font-mono text-[#1D2CF3]">
                  firestore.document(&apos;matchRequests/&#123;requestId&#125;&apos;).onCreate()
                </span>
                <h3 className="text-lg font-bold text-[#1a2b4a] font-display">
                  Tetiklenen Otomatik Akademisyen E-Posta Bildirimleri
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-[#15803D] font-mono text-xs font-bold">
                {emailNotifications.length} Gönderildi
              </span>
            </div>

            <div className="space-y-3 max-h-[540px] overflow-y-auto">
              {emailNotifications.map((mail) => (
                <div
                  key={mail.id}
                  onClick={() => setSelectedEmailPreview(mail)}
                  className={`p-4 rounded-xl border transition-colors cursor-pointer space-y-2 text-xs ${
                    selectedEmailPreview?.id === mail.id
                      ? 'border-[#1D2CF3] bg-blue-50/30'
                      : 'border-[#BAE6FD] bg-[#f5f7fa] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#1D2CF3]">
                      Alıcı: {mail.recipientAnonymousCode} ({mail.recipientEmail})
                    </span>
                    <span className="font-mono text-[11px] text-[#15803D] font-semibold">
                      ✓ {mail.createdAtLabel}
                    </span>
                  </div>
                  <div className="font-bold text-[#1a2b4a]">{mail.subject}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569] font-mono">
                    <span>8 Kriter Uyumu: %{mail.matchScore}</span>
                    <span>Garanti Saat: {mail.guaranteedHours} sa</span>
                    <span>Başarı Ücreti: ₺{mail.successFeeTl.toLocaleString('tr-TR')}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Live HTML Email Preview & Cloud Function Source Code */}
          <div className="lg:col-span-6 space-y-6">
            {selectedEmailPreview || emailNotifications[0] ? (
              <div className="bg-white border border-[#BAE6FD] rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-3">
                  <div>
                    <span className="text-xs text-[#475569]">
                      Akademisyene Gönderilen E-Posta İçeriği
                    </span>
                    <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                      {(selectedEmailPreview || emailNotifications[0]).subject}
                    </h4>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-emerald-50 text-[#15803D] text-xs font-semibold">
                    KVKK Uyumlu
                  </span>
                </div>
                <pre className="text-xs font-mono bg-[#f5f7fa] border border-[#BAE6FD] p-4 rounded-xl whitespace-pre-wrap text-[#1a2b4a] leading-relaxed">
                  {(selectedEmailPreview || emailNotifications[0]).plainTextBody}
                </pre>
              </div>
            ) : null}

            <div className="bg-white border border-[#BAE6FD] rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#475569]">
                    Firebase Cloud Functions v2 (TypeScript)
                  </span>
                  <h4 className="text-base font-bold text-[#1a2b4a] font-display">
                    functions/src/onMatchRequestCreated.ts
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyCode(
                      'cloud_fn',
                      FIRESTORE_EMAIL_TRIGGER_CLOUD_FUNCTION_CODE
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-lg"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedFile === 'cloud_fn' ? 'Kopyalandı!' : 'Kodu Kopyala'}
                </button>
              </div>
              <pre className="text-[11px] font-mono bg-[#1565c0] text-slate-100 p-4 rounded-xl overflow-x-auto max-h-80 leading-relaxed">
                {FIRESTORE_EMAIL_TRIGGER_CLOUD_FUNCTION_CODE}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* MODE 4: FLUTTER 7-FILE ARCHITECTURE INSPECTOR */}
      {activeMode === 'flutter_code' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white border border-[#BAE6FD] rounded-2xl p-5 space-y-3">
            <div className="border-b border-[#BAE6FD] pb-3">
              <span className="text-xs text-[#475569]">
                akademik_ik_flutter (~2.081 satır Dart)
              </span>
              <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                Flutter Mobil Paket Dosyaları
              </h3>
            </div>
            <div className="space-y-1.5">
              {Object.entries(FLUTTER_FILES).map(([fileKey, meta]) => (
                <button
                  key={fileKey}
                  type="button"
                  onClick={() => setSelectedFlutterFile(fileKey)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-mono text-left transition-colors ${
                    selectedFlutterFile === fileKey
                      ? 'bg-[#1565c0] text-[#E0F2FE] font-bold'
                      : 'bg-[#f5f7fa] text-[#1a2b4a] hover:bg-[#BAE6FD]'
                  }`}
                >
                  <span>{fileKey}</span>
                  <span className="text-[10px] opacity-80">{meta.lines}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 bg-white border border-[#BAE6FD] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#BAE6FD] pb-3">
              <div>
                <span className="text-xs font-mono text-[#1D2CF3]">
                  {selectedFlutterFile}
                </span>
                <h3 className="text-base font-bold text-[#1a2b4a] font-display">
                  {FLUTTER_FILES[selectedFlutterFile]?.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopyCode(
                    selectedFlutterFile,
                    FLUTTER_FILES[selectedFlutterFile]?.code || ''
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1a2b4a] bg-[#00acc1] rounded-lg"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedFile === selectedFlutterFile
                  ? 'Kopyalandı!'
                  : 'Dart Kodunu Kopyala'}
              </button>
            </div>
            <pre className="text-xs font-mono bg-[#1565c0] text-slate-100 p-5 rounded-xl overflow-x-auto leading-relaxed">
              {FLUTTER_FILES[selectedFlutterFile]?.code}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
