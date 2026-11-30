import {
  AcademicProfileRecord,
  JobPostingRecord,
  MatchRequestRecord,
} from './matchingEngine';

export interface EmailNotificationRecord {
  id: string;
  requestId: string;
  triggerEvent: 'firestore.document.onCreate(matchRequests/{requestId})';
  recipientAcademicUserId: string;
  recipientAnonymousCode: string;
  recipientEmail: string;
  recipientTitle: string;
  universityName: string;
  department: string;
  positionTitle: string;
  matchScore: number;
  successFeeTl: number;
  guaranteedOnlineTotalTl: number;
  guaranteedHours: number;
  multiplierLabel: string;
  subject: string;
  plainTextBody: string;
  htmlPreviewBody: string;
  status: 'dispatched' | 'delivered' | 'opened';
  createdAtIso: string;
  createdAtLabel: string;
}

/**
 * Generates an automatic KVKK-compliant email notification payload
 * whenever a new MatchRequest document is created in Firestore (`matchRequests/{requestId}`).
 */
export function buildMatchRequestEmailNotification(
  req: MatchRequestRecord,
  profile?: AcademicProfileRecord,
  posting?: JobPostingRecord,
  fallbackRecipientEmail?: string
): EmailNotificationRecord {
  const now = new Date();
  const createdAtLabel = now.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const recipientTitle = profile?.title || 'Sayın Öğretim Üyesi';
  const department =
    posting?.department || req.positionTitle.split('·')[1]?.trim() || 'İlgili Fakülte';
  const weeklyHours = posting?.guaranteedOnlineHours || 3;
  const semesterWeeks = 16;
  const guaranteedHours = Math.round((weeklyHours * semesterWeeks) / 3);
  const hasLangCondition =
    (posting?.minLanguageScore ?? 85) >= 85 ||
    Boolean(posting?.requiresEnglishTeaching);
  const multiplierLabel = hasLangCondition ? '2,5× Brüt Maaş' : '2,0× Brüt Maaş';

  const recipientEmail =
    fallbackRecipientEmail ||
    `${req.anonymousCode.toLowerCase().replace(/[^a-z0-9]/g, '.')}@akademik-ik.edu.tr`;

  const subject = `[AkademiK İK] Yeni Üniversite Eşleşme Talebi (%${req.matchScore} Uyum) — ${req.universityName}`;

  const plainTextBody = [
    `Sayın ${recipientTitle} (Anonim Kod: ${req.anonymousCode}),`,
    ``,
    `AkademiK İK 8 Kriterli Yapay Zeka Eşleştirme Motoru üzerinden profiliniz ile yeni bir yükseköğretim kadro talebi arasında yüksek uyum tespit edilmiş ve ilgili üniversite tarafından resmi eşleşme talebi oluşturulmuştur.`,
    ``,
    `--- EŞLEŞME TALEBİ ÖZETİ ---`,
    `• Talep Eden Üniversite : ${req.universityName}`,
    `• Kadro / Pozisyon      : ${req.positionTitle}`,
    `• 8 Kriter YZ Uyumu     : %${req.matchScore} / 100`,
    `• Garanti Ders Saati    : (${weeklyHours} Saat × ${semesterWeeks} Hafta) ÷ 3 = ${guaranteedHours} Saat Garanti`,
    `• Garanti Ders Bütçesi  : ₺${req.guaranteedOnlineTotalTl.toLocaleString('tr-TR')}`,
    `• Kurum Başarı Ücreti   : ₺${req.successFeeTl.toLocaleString('tr-TR')} (${multiplierLabel} — Üniversite Öder)`,
    `• Öğretim Elemanı Ücreti: ₺0 (4904 Sayılı İŞKUR Kanunu gereği tamamen ücretsizdir)`,
    ``,
    `--- KVKK KİMLİK GİZLİLİĞİ BİLDİRİMİ ---`,
    `6698 sayılı KVKK kapsamında adınız, soyadınız, telefon numaranız, e-posta adresiniz ve mevcut kurumunuz şu anda ${req.universityName} ile PAYLAŞILMAMIŞTIR.`,
    `Akademisyen Panelinizdeki "01. Gösterge Paneli" veya "08. Mesajlar & E-Posta Bildirimleri" sekmesinden "İletişim Bilgilerimi Aç" butonuna tıklayarak kimlik paylaşımına onay verebilir veya talebi reddedebilirsiniz.`,
    ``,
    `Saygılarımızla,`,
    `AkademiK İK — Akademik İnsan Kaynakları Menajerlik Ofisi`,
    `Tetikleyici: firestore.document('matchRequests/${req.id}').onCreate()`,
  ].join('\n');

  const htmlPreviewBody = `
    <div style="font-family: Inter, -apple-system, sans-serif; color: #1a2b4a; line-height: 1.55;">
      <div style="background: #1a2b4a; color: #FFFFFF; padding: 16px 20px; border-radius: 10px 10px 0 0; border-bottom: 3px solid #00acc1;">
        <div style="font-size: 11px; color: #E0F2FE; letter-spacing: 0.08em; font-family: monospace;">
          FIRESTORE ONCREATE TRIGGER · OTOMATİK KVKK EŞLEŞME BİLDİRİMİ
        </div>
        <div style="font-size: 16px; font-weight: 700; margin-top: 4px;">
          ${req.universityName} — Yeni Akademik Eşleşme Talebi
        </div>
      </div>
      <div style="padding: 18px 20px; background: #FFFFFF; border: 1px solid #BAE6FD; border-top: none; border-radius: 0 0 10px 10px;">
        <p style="margin: 0 0 12px 0; font-size: 13px;">
          Sayın <strong>${recipientTitle}</strong> (<code style="background: #f5f7fa; padding: 2px 6px; border-radius: 4px;">${req.anonymousCode}</code>),
        </p>
        <p style="margin: 0 0 14px 0; font-size: 12.5px; color: #475569;">
          <strong>${req.universityName}</strong> (${req.positionTitle}) pozisyonu için 8 kriterli YZ algoritmasında <strong>%${req.matchScore} uyum</strong> ile eşleşme talebi oluşturdu.
        </p>
        <div style="background: #f5f7fa; border: 1px solid #BAE6FD; border-radius: 8px; padding: 12px 14px; font-size: 12px; margin-bottom: 14px;">
          <div><strong>Pozisyon:</strong> ${req.positionTitle} (${department})</div>
          <div><strong>8 Kriter Uyum Skoru:</strong> <span style="color: #15803D; font-weight: 700;">%${req.matchScore}</span></div>
          <div><strong>Garanti Ders Saati:</strong> (${weeklyHours} sa × ${semesterWeeks} hf) ÷ 3 = <strong>${guaranteedHours} Saat Garanti</strong> (₺${req.guaranteedOnlineTotalTl.toLocaleString('tr-TR')})</div>
          <div><strong>Kurum Başarı Ücreti:</strong> ₺${req.successFeeTl.toLocaleString('tr-TR')} (${multiplierLabel}) · <strong>Aday Ücreti: ₺0 (İŞKUR Uyumlu)</strong></div>
        </div>
        <div style="background: #ECFDF5; border: 1px solid #A7F3D0; color: #065F46; padding: 10px 12px; border-radius: 8px; font-size: 11.5px;">
          <strong>KVKK Güvencesi:</strong> Kimlik ve iletişim bilgileriniz şu anda maskelidir. Akademisyen Panelinden onay verdiğinizde üniversite İK birimine açılacaktır.
        </div>
      </div>
    </div>
  `;

  return {
    id: `email_${req.id}_${now.getTime()}`,
    requestId: req.id,
    triggerEvent: 'firestore.document.onCreate(matchRequests/{requestId})',
    recipientAcademicUserId: req.academicUserId,
    recipientAnonymousCode: req.anonymousCode,
    recipientEmail,
    recipientTitle,
    universityName: req.universityName,
    department,
    positionTitle: req.positionTitle,
    matchScore: req.matchScore,
    successFeeTl: req.successFeeTl,
    guaranteedOnlineTotalTl: req.guaranteedOnlineTotalTl,
    guaranteedHours,
    multiplierLabel,
    subject,
    plainTextBody,
    htmlPreviewBody,
    status: 'delivered',
    createdAtIso: now.toISOString(),
    createdAtLabel,
  };
}

/**
 * Production Firebase Cloud Functions v2 Firestore Trigger source code
 * (`functions/src/onMatchRequestCreated.ts`) for deployment with `firebase deploy --only functions`.
 */
export const FIRESTORE_EMAIL_TRIGGER_CLOUD_FUNCTION_CODE = `// functions/src/onMatchRequestCreated.ts
// Firebase Cloud Functions v2 — Firestore onDocumentCreated Trigger
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import * as admin from 'firebase-admin';
import * as nodemailer from 'nodemailer';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// SMTP / SendGrid / Kurumsal E-Posta Aktarım Yapılandırması
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.sendgrid.net',
  port: Number(process.env.SMTP_PORT || 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || 'apikey',
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Bir üniversite yeni bir eşleşme talebi (matchRequests/{requestId}) oluşturduğunda
 * ilgili akademisyenin izole PII kasasından (/academicProfiles/{profileId}/privateInfo/main)
 * e-posta adresini güvenli şekilde okur ve KVKK uyumlu otomatik bildirim e-postası gönderir.
 */
export const onMatchRequestCreatedSendEmail = onDocumentCreated(
  {
    document: 'matchRequests/{requestId}',
    region: 'europe-west1',
  },
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) return;

    const matchReq = snapshot.data();
    const requestId = event.params.requestId;

    // 1. Akademisyenin izole KVKK PII kasasından gerçek e-posta adresini al
    // (Üniversite bu alt koleksiyonu okuyamaz; yalnızca Admin SDK erişebilir)
    const piiSnap = await db
      .doc(\`academicProfiles/\${matchReq.profileId}/privateInfo/main\`)
      .get();

    const recipientEmail = piiSnap.exists
      ? piiSnap.data()?.email
      : \`\${String(matchReq.anonymousCode).toLowerCase()}@akademik-ik.edu.tr\`;

    const recipientName = piiSnap.exists
      ? piiSnap.data()?.fullName
      : \`Sayın Öğretim Üyesi (\${matchReq.anonymousCode})\`;

    // 2. E-posta konu ve KVKK bilgilendirme içeriğini oluştur
    const subject = \`[AkademiK İK] Yeni Üniversite Eşleşme Talebi (%\${matchReq.matchScore} Uyum) — \${matchReq.universityName}\`;

    const html = \`
      <div style="font-family: Inter, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #BAE6FD; border-radius: 12px; overflow: hidden;">
        <div style="background: #1a2b4a; color: #FFFFFF; padding: 20px 24px; border-bottom: 3px solid #00acc1;">
          <span style="font-size: 11px; color: #E0F2FE; font-family: monospace;">AKADEMİK İK · KVKK EŞLEŞME BİLDİRİMİ</span>
          <h2 style="margin: 6px 0 0 0; font-size: 18px;">\${matchReq.universityName} Eşleşme Talebi Oluşturdu</h2>
        </div>
        <div style="padding: 24px; color: #1a2b4a; font-size: 14px; line-height: 1.6;">
          <p>Sayın <strong>\${recipientName}</strong> (Anonim Kod: <code>\${matchReq.anonymousCode}</code>),</p>
          <p>
            <strong>\${matchReq.universityName}</strong> tarafından açılan <strong>\${matchReq.positionTitle}</strong>
            kadrosu ile profiliniz arasında 8 kriterli YZ algoritmasında <strong>%\${matchReq.matchScore} uyum</strong>
            tespit edilmiş ve üniversite sizinle görüşmek üzere Admin onaylı eşleşme talebi oluşturmuştur.
          </p>
          <ul style="background: #f5f7fa; padding: 16px 20px; border-radius: 8px; list-style: none;">
            <li><strong>Pozisyon:</strong> \${matchReq.positionTitle}</li>
            <li><strong>8 Kriter YZ Uyumu:</strong> %\${matchReq.matchScore}</li>
            <li><strong>Garanti Ders Ücreti:</strong> ₺\${Number(matchReq.guaranteedOnlineTotalTl || 0).toLocaleString('tr-TR')}</li>
            <li><strong>Öğretim Elemanı Ücreti:</strong> ₺0 (İŞKUR 4904 Sayılı Kanun Güvencesi)</li>
          </ul>
          <p style="font-size: 12px; color: #64748B;">
            6698 sayılı KVKK uyarınca kimlik bilgileriniz şu anda üniversiteye kapalıdır.
            Akademisyen Panelinize giriş yaparak iletişim paylaşımına onay verebilirsiniz.
          </p>
        </div>
      </div>
    \`;

    // 3. E-postayı gönder ve durumu kaydet
    await transporter.sendMail({
      from: '"AkademiK İK Menajerlik Ofisi" <bildirim@akademik-ik.com.tr>',
      to: recipientEmail,
      subject,
      html,
    });

    await snapshot.ref.update({
      emailNotificationSent: true,
      emailNotificationSentAt: admin.firestore.FieldValue.serverTimestamp(),
      notifiedRecipientMasked: recipientEmail.replace(/(.{2}).+(@.+)/, '$1***$2'),
    });
  }
);`;
