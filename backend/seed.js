const sequelize = require('./src/config/database');
const User = require('./src/models/User');
const Product = require('./src/models/Product');
const { v4: uuidv4 } = require('uuid');

/** Texte engagement qualité / certifications (ISO 9001, ISO 22716, Ecocert en cours) — toutes langues produit. */
const QUALITY_ENGAGEMENT = {
  fr:
    "Une formule sûre et testée qui garantit un maximum de bienfaits grâce à des ingrédients bruts et naturels. Notre engagement qualité s’appuie sur les certifications ISO 9001 et ISO 22716 ; la certification Ecocert est en cours.",
  ar:
    "صيغة آمنة ومختبرة تضمن أقصى قدر من الفوائد بفضل مكونات خام وطبيعية. التزامنا بالجودة يستند إلى شهادات ISO 9001 و ISO 22716؛ وجاري الحصول على شهادة Ecocert.",
  en:
    "A safe, tested formula that delivers maximum benefits thanks to raw, natural ingredients. Our quality commitment is backed by ISO 9001 and ISO 22716 certifications; Ecocert certification is in progress.",
  nl:
    "Een veilige, geteste formule die maximaal voordeel biedt dankzij ruwe, natuurlijke ingrediënten. Onze kwaliteitsbelofte steunt op ISO 9001- en ISO 22716-certificeringen; Ecocert-certificering is aan de gang.",
  de:
    "Eine sichere, geprüfte Formel, die durch rohe, natürliche Inhaltsstoffe maximalen Nutzen bietet. Unser Qualitätsengagement stützt sich auf die Zertifizierungen ISO 9001 und ISO 22716; die Ecocert-Zertifizierung läuft.",
  es:
    "Una fórmula segura y probada que garantiza el máximo beneficio gracias a ingredientes naturales en crudo. Nuestro compromiso de calidad se apoya en las certificaciones ISO 9001 e ISO 22716; la certificación Ecocert está en curso.",
  it:
    "Una formula sicura e testata che garantisce il massimo dei benefici grazie a ingredienti grezzi e naturali. Il nostro impegno per la qualità si basa sulle certificazioni ISO 9001 e ISO 22716; la certificazione Ecocert è in corso.",
};

const seed = async () => {
  try {
    await sequelize.sync({ force: true });
    console.log('Connected to MySQL for seeding...');

    // 1. Create Admin User
    await User.create({
      username: 'admin',
      password: 'password123',
      role: 'admin'
    });

    // 2. Create Initial Products with Valid UUIDs
    const id1 = uuidv4();
    const id2 = uuidv4();

    await Product.create({
      id: id1,
      name: {
        fr: 'Gommage aux noyaux de Datte : Éclat & Renaissance',
        ar: 'مقشر نوى التمر: إشراقة وتجدد',
        en: 'Date Seed Scrub: Radiance & Rebirth'
      },
      description: {
        fr: 'Exfoliation douce et naturelle issue des pépins de dattes de Tozeur. Lisse la texture de la peau et resserre les pores.',
        ar: 'تقشير ناعم وطبيعي مستخلص من نوى تمر توزر. ينعم ملمس البشرة ويشد المسام.',
        en: 'Gentle and natural exfoliation from Tozeur date seeds. Smoothes skin texture and tightens pores.'
      },
      usage: {
        fr: 'Appliquer sur peau humide, masser 2 à 3 minutes, rincer à l’eau tiède.',
        ar: 'يوضع على بشرة مبللة، يدلك لمدة 2 إلى 3 دقائق، ثم يشطف بالماء الفاتر.',
        en: 'Apply to damp skin, massage for 2 to 3 minutes, rinse with lukewarm water.'
      },
      qualityEngagement: QUALITY_ENGAGEMENT,
      category: 'Cosmétique Naturelle',
      isActive: true,
      qrCodeId: 'qr-gommage-001'
    });

    await Product.create({
      id: id2,
      name: {
        fr: "L'Or Vert des Oasis",
        ar: 'ذهب الواحات الأخضر',
        en: 'The Green Gold of the Oasis'
      },
      description: {
        fr: 'Régénération intense grâce à la vitamine E. Hydratation profonde sans effet gras.',
        ar: 'تجديد مكثف بفضل فيتامين E. ترطيب عميق بدون أثر دهني.',
        en: 'Intense regeneration thanks to vitamin E. Deep hydration without greasy effect.'
      },
      usage: {
        fr: 'Visage: 2-3 gouttes matin/soir. Cheveux: bain d’huile 30min.',
        ar: 'الوجه: 2-3 قطرات صباحاً ومساءً. الشعر: حمام زيت لمدة 30 دقيقة.',
        en: 'Face: 2-3 drops morning/evening. Hair: oil bath for 30min.'
      },
      qualityEngagement: QUALITY_ENGAGEMENT,
      category: 'Huiles Essentielles',
      isActive: true,
      qrCodeId: 'qr-huile-002'
    });

    console.log('Seeding finished with valid UUIDs:');
    console.log('Product 1 ID:', id1);
    console.log('Product 2 ID:', id2);

    await sequelize.close();
  } catch (error) {
    console.error('Seeding error:', error);
  }
};

seed();
