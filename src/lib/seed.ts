import type { Client, InStatement } from '@libsql/client';
import { hashPassword } from './password';
import { addDays, cairoInstant, dateKey, diffDays, startOfDay, todayKey } from './dates';
import type { TagKey } from './types';

const DAY = 86_400_000;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface BranchSeed {
  code: string;
  nameAr: string;
  nameEn: string;
  cityAr: string;
  cityEn: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  openedDaysAgo: number;
  bias: number;
  trend: number;
  volume: number;
  serviceMod: { speed: number; staff: number; availability: number; cleanliness: number };
}

const BRANCHES: BranchSeed[] = [
  {
    code: 'ZAM',
    nameAr: 'HMR الزمالك',
    nameEn: 'HMR Zamalek',
    cityAr: 'القاهرة',
    cityEn: 'Cairo',
    addressAr: '18 شارع البرازيل، الزمالك',
    addressEn: '18 Brazil St, Zamalek',
    phone: '+20 2 2735 8821',
    openedDaysAgo: 230,
    bias: 4.55,
    trend: 0.14,
    volume: 3.2,
    serviceMod: { speed: 0.1, staff: 0.15, availability: 0.05, cleanliness: 0.15 },
  },
  {
    code: 'MOH',
    nameAr: 'HMR المهندسين',
    nameEn: 'HMR Mohandessin',
    cityAr: 'الجيزة',
    cityEn: 'Giza',
    addressAr: '42 شارع جامعة الدول العربية، المهندسين',
    addressEn: '42 Gameat El Dowal St, Mohandessin',
    phone: '+20 2 3303 4410',
    openedDaysAgo: 240,
    bias: 4.35,
    trend: 0.06,
    volume: 3.8,
    serviceMod: { speed: 0.05, staff: 0.1, availability: 0.0, cleanliness: 0.05 },
  },
  {
    code: 'HEL',
    nameAr: 'HMR مصر الجديدة',
    nameEn: 'HMR Heliopolis',
    cityAr: 'القاهرة',
    cityEn: 'Cairo',
    addressAr: '75 شارع الحجاز، مصر الجديدة',
    addressEn: '75 El Hegaz St, Heliopolis',
    phone: '+20 2 2690 1174',
    openedDaysAgo: 210,
    bias: 4.12,
    trend: -0.08,
    volume: 3.4,
    serviceMod: { speed: -0.25, staff: 0.05, availability: 0.0, cleanliness: 0.1 },
  },
  {
    code: 'TAG',
    nameAr: 'HMR التجمع الخامس',
    nameEn: 'HMR New Cairo',
    cityAr: 'القاهرة',
    cityEn: 'Cairo',
    addressAr: 'شارع التسعين الشمالي، التجمع الخامس',
    addressEn: 'North 90th St, Fifth Settlement',
    phone: '+20 2 2618 7740',
    openedDaysAgo: 190,
    bias: 4.45,
    trend: 0.12,
    volume: 3.0,
    serviceMod: { speed: 0.1, staff: 0.1, availability: 0.1, cleanliness: -0.05 },
  },
  {
    code: 'ALX',
    nameAr: 'HMR سموحة',
    nameEn: 'HMR Smouha',
    cityAr: 'الإسكندرية',
    cityEn: 'Alexandria',
    addressAr: '33 شارع فوزي معاذ، سموحة',
    addressEn: '33 Fawzy Moaz St, Smouha',
    phone: '+20 3 4291 5508',
    openedDaysAgo: 170,
    bias: 3.98,
    trend: 0.08,
    volume: 2.8,
    serviceMod: { speed: 0.0, staff: 0.05, availability: -0.2, cleanliness: -0.3 },
  },
  {
    code: 'SHZ',
    nameAr: 'HMR الشيخ زايد',
    nameEn: 'HMR Sheikh Zayed',
    cityAr: 'الجيزة',
    cityEn: 'Giza',
    addressAr: 'محور 26 يوليو، الشيخ زايد',
    addressEn: '26th of July Corridor, Sheikh Zayed',
    phone: '+20 2 3850 6620',
    openedDaysAgo: 72,
    bias: 4.6,
    trend: 0.1,
    volume: 2.7,
    serviceMod: { speed: 0.1, staff: 0.15, availability: 0.05, cleanliness: 0.2 },
  },
  {
    code: 'MAA',
    nameAr: 'HMR المعادي',
    nameEn: 'HMR Maadi',
    cityAr: 'القاهرة',
    cityEn: 'Cairo',
    addressAr: '12 شارع 105، المعادي',
    addressEn: '12 Road 105, Maadi',
    phone: '+20 2 2527 3390',
    openedDaysAgo: 150,
    bias: 3.72,
    trend: -0.16,
    volume: 2.5,
    serviceMod: { speed: -0.3, staff: -0.35, availability: -0.4, cleanliness: -0.2 },
  },
];

const HOUR_WEIGHTS: [number, number][] = [
  [9, 0.45],
  [10, 0.85],
  [11, 1.1],
  [12, 1.2],
  [13, 1.15],
  [14, 0.8],
  [15, 0.55],
  [16, 0.7],
  [17, 0.95],
  [18, 1.15],
  [19, 1.25],
  [20, 1.2],
  [21, 1.0],
  [22, 0.65],
];
const HOUR_LIST = HOUR_WEIGHTS;
const WEEKDAY_MULT = [0.95, 0.9, 1.0, 1.0, 1.05, 1.2, 1.15]; // Sun..Sat

type Commentary = { text: string; tags: TagKey[] };

const POSITIVE: Commentary[] = [
  { text: 'سرعة الخدمة ممتازة والفريق متعاون جدًا.', tags: ['speed', 'staff'] },
  { text: 'دائمًا أجد الدواء المطلوب، شكرًا لكم.', tags: ['availability'] },
  { text: 'الفرع نظيف ومرتب والرائحة منعشة.', tags: ['cleanliness'] },
  { text: 'تعامل الصيادلة راقٍ والاستشارة كانت مفيدة جدًا.', tags: ['staff', 'consultation'] },
  { text: 'انتظرت دقائق قليلة فقط والخدمة سريعة.', tags: ['speed'] },
  { text: 'خدمة ممتازة وأسعار عادلة مقارنة بالجودة.', tags: ['pricing', 'staff'] },
  { text: 'الصيدلي شرح لي طريقة الاستخدام بالتفصيل، ممتن جدًا.', tags: ['consultation', 'staff'] },
  { text: 'الفرع منظم والأدوية متوفرة دائمًا.', tags: ['cleanliness', 'availability'] },
  { text: 'أفضل صيدلية في المنطقة، تجربة مريحة.', tags: ['staff', 'cleanliness'] },
  { text: 'خدمة التوصيل سريعة والطلب وصل بحالة ممتازة.', tags: ['speed', 'digital'] },
  { text: 'المكان مكيّف ونظيف والانتظار قصير.', tags: ['cleanliness', 'waiting'] },
  { text: 'توفر الدواء النادر كان مفاجأة سعيدة، شكرًا.', tags: ['availability'] },
  { text: 'التعامل محترم جدًا والخصوصية في الاستشارة محفوظة.', tags: ['staff', 'consultation'] },
  { text: 'تجربة رائعة من الاستقبال حتى الاستلام.', tags: ['staff', 'speed'] },
  { text: 'الأسعار واضحة والفاتورة مفصلة.', tags: ['pricing'] },
  { text: 'مواعيد العمل مناسبة جدًا وخدمة الحجز أونلاين مريحة.', tags: ['digital'] },
  { text: 'شكرًا للفريق على المساعدة السريعة.', tags: ['staff', 'speed'] },
  { text: 'دائمًا متوفر لديهم البديل المناسب بسعر أقل.', tags: ['availability', 'pricing'] },
  { text: 'أقدّر الاهتمام بالتفاصيل ونظافة مكان الانتظار.', tags: ['cleanliness'] },
  { text: 'الاستشارة الصيدلية ساعدتني كثيرًا في اختيار العلاج المناسب.', tags: ['consultation'] },
  { text: 'خدمة راقية وسريعة، استمروا على هذا المستوى.', tags: ['speed', 'staff'] },
  { text: 'فريق محترف ومتعاون، شكرًا على الاهتمام.', tags: ['staff'] },
];

const NEUTRAL: Commentary[] = [
  { text: 'الخدمة جيدة لكن وقت الانتظار كان طويلًا اليوم.', tags: ['waiting'] },
  { text: 'الفرع مزدحم دائمًا، يُفضّل زيادة عدد الصيادلة.', tags: ['waiting', 'staff'] },
  { text: 'توفر الأدوية جيد لكن الأسعار مرتفعة قليلًا.', tags: ['availability', 'pricing'] },
  { text: 'التعامل جيد، لكن أحتاج انتظارًا أطول للاستشارة.', tags: ['consultation', 'waiting'] },
  { text: 'المكان نظيف لكن يحتاج تهوية أفضل.', tags: ['cleanliness'] },
  { text: 'الخدمة مقبولة، أتمنى سرعة أكبر في الصيدلية.', tags: ['speed'] },
  { text: 'التطبيق يحتاج تحسينًا في متابعة الطلبات.', tags: ['digital'] },
  { text: 'جيد عمومًا، وأتمنى توفر المزيد من المستحضرات.', tags: ['availability'] },
  { text: 'التجربة عادية، لا شيء مميز ولا شيء سيئ.', tags: [] },
  { text: 'الأسعار مناسبة لكن الانتظار أطول من المتوقع.', tags: ['pricing', 'waiting'] },
];

const NEGATIVE: Commentary[] = [
  { text: 'انتظرت أكثر من 20 دقيقة رغم وجود عدد قليل من العملاء.', tags: ['waiting', 'speed'] },
  { text: 'الدواء الذي أحتاجه غير متوفر للمرة الثانية.', tags: ['availability'] },
  { text: 'تعامل أحد الموظفين كان غير لائق.', tags: ['staff'] },
  { text: 'الفرع يحتاج نظافة أكبر، خاصة منطقة الانتظار.', tags: ['cleanliness'] },
  { text: 'الأسعار مبالغ فيها مقارنة بصيدليات أخرى.', tags: ['pricing'] },
  { text: 'لم أجد من يشرح لي طريقة استخدام الدواء.', tags: ['consultation', 'staff'] },
  { text: 'الخدمة بطيئة جدًا في أوقات الذروة.', tags: ['speed', 'waiting'] },
  { text: 'طُلِب مني بديل أغلى دون توضيح الفرق.', tags: ['pricing', 'consultation'] },
  { text: 'حجزت أونلاين ووصلت فلم أجد الطلب جاهزًا.', tags: ['digital', 'waiting'] },
  { text: 'لم يحترم الموظف خصوصية الحديث أمام الآخرين.', tags: ['consultation', 'staff'] },
  { text: 'المكان مزدحم وغير منظم في المساء.', tags: ['cleanliness', 'waiting'] },
  { text: 'قيل لي إن الدواء متوفر ثم اكتشفت العكس عند الوصول.', tags: ['availability', 'staff'] },
  { text: 'الفاتورة كانت أعلى من السعر المعلن.', tags: ['pricing'] },
  { text: 'تأخر تجهيز الروشتة كثيرًا.', tags: ['speed', 'waiting'] },
  { text: 'الفرع يحتاج تنظيمًا أفضل للطوابير.', tags: ['waiting', 'cleanliness'] },
  { text: 'لا يوجد متابعة بعد الشراء للاستفسار عن العلاج.', tags: ['consultation', 'digital'] },
  { text: 'الموظف كان مشغولًا بالهاتف ولم يهتم بالعميل.', tags: ['staff'] },
  { text: 'أرفف الأدوية غير مرتبة وبعض الأصناف منتهية.', tags: ['availability', 'cleanliness'] },
];

function weightedPick<T>(rand: () => number, items: [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [item, w] of items) {
    r -= w;
    if (r <= 0) return item;
  }
  return items[items.length - 1][0];
}

export async function seedDatabase(db: Client): Promise<void> {
  const rand = mulberry32(20260214);
  const normal = () => {
    // Box–Muller
    const u = Math.max(rand(), 1e-9);
    const v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  const now = new Date();
  const nowMs = now.getTime();
  const today = todayKey(now);
  const nowIso = now.toISOString();

  const demoHash = hashPassword('Sana@2026');
  const monthAgo = new Date(nowMs - 62 * DAY).toISOString();
  await db.batch(
    [
      {
        sql: 'INSERT INTO users (name, email, password_hash, role, is_active, last_login, created_at) VALUES (?, ?, ?, ?, 1, ?, ?)',
        args: ['د. كريم فؤاد', 'admin@sana-pharmacy.com', demoHash, 'admin', new Date(nowMs - 2 * 3_600_000).toISOString(), monthAgo],
      },
      {
        sql: 'INSERT INTO users (name, email, password_hash, role, is_active, last_login, created_at) VALUES (?, ?, ?, ?, 1, ?, ?)',
        args: ['منى عبد الرحمن', 'manager@sana-pharmacy.com', demoHash, 'manager', new Date(nowMs - 26 * 3_600_000).toISOString(), monthAgo],
      },
      {
        sql: 'INSERT INTO users (name, email, password_hash, role, is_active, last_login, created_at) VALUES (?, ?, ?, ?, 1, ?, ?)',
        args: ['يوسف الشريف', 'viewer@sana-pharmacy.com', demoHash, 'viewer', null, monthAgo],
      },
    ],
    'write',
  );

  const insertBranch = `INSERT INTO branches (code, name_ar, name_en, city_ar, city_en, address_ar, address_en, phone, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`;
  const insertFeedback = `INSERT INTO feedback (branch_id, overall, speed, staff, availability, cleanliness, comment, tags, status, source, session_token, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'kiosk', NULL, ?)`;

  for (const [idx, b] of BRANCHES.entries()) {
    const created = new Date(nowMs - b.openedDaysAgo * DAY).toISOString();
    const info = await db.execute({
      sql: insertBranch,
      args: [
        b.code,
        b.nameAr,
        b.nameEn,
        b.cityAr,
        b.cityEn,
        b.addressAr,
        b.addressEn,
        b.phone,
        created,
        created,
      ],
    });
    const branchId = Number(info.lastInsertRowid);
    const startKey = addDays(today, -Math.min(180, b.openedDaysAgo));
    const feedbackStatements: InStatement[] = [];

    for (let day = startKey; day <= today; day = addDays(day, 1)) {
      const daysAgo = diffDays(day, today);
      const progress = 1 - Math.min(daysAgo, 180) / 180; // 0 → 1 (now)
      const weekday = new Date(day + 'T12:00:00Z').getUTCDay();
      const ramp = clamp((b.openedDaysAgo - daysAgo) / 45 + 0.3, 0.3, 1);
      const growth = 0.8 + 0.32 * progress;
      const expected = b.volume * growth * ramp * WEEKDAY_MULT[weekday];
      let count = Math.round(expected * (0.6 + rand() * 0.85));
      if (rand() < 0.12) count += 1;
      if (day === today) count = Math.max(1, Math.round(count * 0.6));

      const dayBias = b.bias + b.trend * (progress - 0.5) * 2;

      for (let i = 0; i < count; i++) {
        const hour = weightedPick(rand, HOUR_LIST);
        const minute = Math.floor(rand() * 60);
        const ts = cairoInstant(day, hour, minute).getTime();
        if (ts > nowMs - 60_000) continue;
        const createdAt = new Date(ts).toISOString();

        // Most visits happen at peak hours; a slightly higher bias on calmer hours
        const latent = clamp(dayBias + normal() * 0.62 + (i === 0 && rand() < 0.2 ? 0.3 : 0), 1, 5);
        const overall = clamp(Math.round(latent), 1, 5) as 1 | 2 | 3 | 4 | 5;

        const rate = (mod: number) => clamp(Math.round(overall + mod + normal() * 0.42), 1, 5) as 1 | 2 | 3 | 4 | 5;
        const speed = rate(b.serviceMod.speed);
        const staff = rate(b.serviceMod.staff);
        const availability = rate(b.serviceMod.availability);
        const cleanliness = rate(b.serviceMod.cleanliness);

        // comment + tags
        let comment: string | null = null;
        let tags: TagKey[] = [];
        const commentChance = overall >= 4 ? 0.36 : overall === 3 ? 0.45 : 0.72;
        if (rand() < commentChance) {
          const pool = overall >= 4 ? POSITIVE : overall === 3 ? NEUTRAL : NEGATIVE;
          const c = weightedPick(rand, pool.map((p) => [p, 1] as [Commentary, number]));
          comment = c.text;
          tags = c.tags;
          // occasionally add the topic naturally linked to the weakest or strongest service
          if (rand() < 0.3) {
            const extra: TagKey =
              overall >= 4
                ? (['staff', 'speed', 'cleanliness', 'availability', 'consultation'] as TagKey[])[
                    Math.floor(rand() * 5)
                  ]
                : (['waiting', 'staff', 'availability', 'pricing', 'cleanliness'] as TagKey[])[
                    Math.floor(rand() * 5)
                  ];
            if (!tags.includes(extra)) tags = [...tags, extra];
          }
        }

        // status workflow
        let status: string;
        if (daysAgo <= 2) {
          status = weightedPick(rand, [
            ['new', 0.72],
            ['reviewed', 0.18],
            ['flagged', overall <= 2 ? 0.22 : 0.03],
            ['resolved', 0.05],
          ] as [string, number][]);
        } else if (daysAgo <= 7) {
          status = weightedPick(rand, [
            ['new', 0.22],
            ['reviewed', 0.46],
            ['flagged', overall <= 2 ? 0.24 : 0.03],
            ['resolved', 0.2],
          ] as [string, number][]);
        } else {
          status = weightedPick(rand, [
            ['new', 0.08],
            ['reviewed', 0.3],
            ['flagged', overall <= 2 ? 0.27 : 0.025],
            ['resolved', 0.42],
          ] as [string, number][]);
        }

        feedbackStatements.push({
          sql: insertFeedback,
          args: [
            branchId,
            overall,
            speed,
            staff,
            availability,
            cleanliness,
            comment,
            JSON.stringify(tags),
            status,
            createdAt,
          ],
        });
        if (feedbackStatements.length >= 250) {
          await db.batch(feedbackStatements, 'write');
          feedbackStatements.length = 0;
        }
      }
    }
    if (feedbackStatements.length) await db.batch(feedbackStatements, 'write');
    void idx;
  }

  await db.batch(
    [
      {
        sql: 'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        args: ['kiosk_inactivity_seconds', '45'],
      },
      {
        sql: 'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        args: ['kiosk_thankyou_seconds', '8'],
      },
    ],
    'write',
  );
}

/** Used by the reset script. */
export async function isDbEmpty(db: Client): Promise<boolean> {
  const result = await db.execute('SELECT COUNT(*) AS c FROM branches');
  return Number(result.rows[0]?.c ?? 0) === 0;
}

export { startOfDay, dateKey };
