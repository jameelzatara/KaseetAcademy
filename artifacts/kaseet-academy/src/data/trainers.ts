/**
 * ⑫ بيانات المدرّبين الأربعة — مصدر الحقيقة الوحيد
 */

export interface Trainer {
  slug:        string;
  name:        string;
  nameEn:      string;
  title:       string;
  titleEn:     string;
  bio:         string;             // فقرة موجزة (80-100 كلمة)
  fullBio:     string;             // صفحة المدرّب الكاملة
  bioEn:       string;
  fullBioEn:   string;
  avatar?:     string;             // مسار الصورة (import)
  avatarColor: string;             // لون avatar الاحتياطي
  courses:     string[];           // مسارات slugs
  specialties: string[];
  specialtiesEn: string[];
  social?: {
    instagram?: string;
    linkedin?:  string;
  };
}

// ملاحظة: صور المدرّبين تُستورد في ملف الصفحة مباشرةً لتجنّب تعقيدات الـbundle
export const TRAINERS: Trainer[] = [
  {
    slug:        "yasar-abdo",
    name:        "يسار عبده",
    nameEn:      "Yasar Abdo",
    title:       "مدرّبة أداء صوتي ومذيعة",
    bio:         "مدرّبة صوتية متخصّصة في الأداء التعليقي والإذاعي. سبق لها أن حصدت جوائز على مستوى إقليمي في الأداء الصوتي. تُدرّب دورات أساسيات التعليق وأونلاين LIVE في كاسيت أكاديمي.",
    fullBio:     `يسار عبده مدرّبة صوتية ومذيعة متميّزة، تحمل خبرة واسعة في مجال الأداء التعليقي والإذاعي. حصلت على جوائز إقليمية معتبرة تكريمًا لمستوى أدائها الصوتي المحترف.

تُدرّس يسار في كاسيت أكاديمي دورات «أساسيات التعليق والأداء الصوتي» بنمطيها الحضوري والمباشر تفاعليًا (Online LIVE). تتميّز بأسلوب تدريبي يجمع بين العلمية والدفء، مما يجعل كل طالب يشعر بالثقة ويبدأ رحلته الصوتية بخطى ثابتة.`,
    avatarColor: "#4F3B78",
    courses:     ["voiceover", "voiceover-live"],
    specialties: ["الأداء التعليقي", "التعليق الإذاعي", "تطوير الصوت"],
    titleEn:     "Voice performance trainer and broadcaster",
    bioEn:       "A voice trainer specialising in voice-over and radio performance, with regional awards for her voice work. She teaches the Voice-over Fundamentals and Live online courses at Kaseet Academy.",
    fullBioEn:   `Yasar Abdo is an accomplished voice trainer and broadcaster with wide experience in voice-over and radio performance. She has received notable regional awards in recognition of her professional voice work.

At Kaseet Academy, Yasar teaches "Voice-over & Voice Performance Fundamentals" both in person and live online (Online LIVE). Her teaching blends method with warmth, so every student feels confident and starts their voice journey on solid ground.`,
    specialtiesEn: ["Voice-over performance", "Radio voice-over", "Voice development"],
    social:      {},
  },
  {
    slug:        "rana-azzam",
    name:        "رنا العزام",
    nameEn:      "Rana Al-Azzam",
    title:       "إعلامية ومدربة أداء ومختصة بالتحرير اللغوي",
    bio:         "معدة ومقدمة برامج فضائية وإذاعية وبودكاست معتمدة، تنقلت بين قناة رؤيا وقناة صاد وإذاعة حياة FM، وعملت محررة ومدققة لغوية في مجمع اللغة العربية.",
    fullBio:     `الإعلامية رنا محمد العزام معدة ومقدمة برامج فضائية وإذاعية وبودكاست معتمدة. تنقلت بين كبرى المؤسسات الإعلامية مثل: قناة رؤيا الفضائية وقناة صاد وإذاعة حياة FM. عملت لسنوات محررة ومدققة لغوية في مجمع اللغة العربية ومذيعة في إذاعة المجمع. قدمت برامج تدريبية متخصصة لطلبة الإعلام في جامعة البترا ولمؤسسات حكومية كبرى، وحازت لأفضل إنتاج إعلامي حول المرأة العربية.`,
    avatarColor: "#C2453C",
    courses:     ["presenter", "arabic-language"],
    specialties: ["تقديم برامج", "اللغة العربية الفصحى", "الحضور التلفزيوني"],
    titleEn:     "Broadcaster, performance trainer and Arabic language editor",
    bioEn:       "An accredited producer and presenter of TV, radio and podcast programmes who has worked at Roya TV, Saad TV and Hayat FM, and as an editor and proofreader at the Arabic Language Academy.",
    fullBioEn:   `Broadcaster Rana Mohammad Al-Azzam is an accredited producer and presenter of television, radio and podcast programmes. She has worked with leading media organisations including Roya TV, Saad TV and Hayat FM. For years she was an editor and proofreader at the Arabic Language Academy and a presenter on its radio station. She has delivered specialist training for media students at the University of Petra and for major government institutions, and won an award for the best media production about Arab women.`,
    specialtiesEn: ["Programme presenting", "Standard Arabic", "On-screen presence"],
    social:      {},
  },
  {
    slug:        "omar-darabkeh",
    name:        "عمر الدرابكة",
    nameEn:      "Omar Al-Darabkeh",
    title:       "معلّق صوتي محترف ومدرّب",
    bio:         "معلّق صوتي محترف تجاوزت مسيرته 12 عاماً في تعليق الإعلانات والأفلام الوثائقية وبرامج التلفزيون. يُدرّس دورات أساسيات التعليق عبر الأونلاين في كاسيت، ويُشغّله شغف حقيقي بصناعة أجيال من المعلّقين.",
    fullBio:     `عمر الدرابكة معلّق صوتي محترف بخبرة تتخطّى 12 عاماً، عمل فيها على تعليق إعلانات ووثائقيات وبرامج متنوّعة. يؤمن عمر بأن التعليق الصوتي حرفة تُبنى بالمران والصبر والأسلوب العلمي.

يُقدّم عمر في كاسيت أكاديمي دورات «أساسيات التعليق» عبر الأونلاين LIVE، ويحرص على أن يخرج كل طالب بمواد قابلة للاحتراف وفهم متكامل لسوق تعليق الصوت.`,
    avatarColor: "#1B4F72",
    courses:     ["voiceover-live"],
    specialties: ["تعليق الإعلانات", "الوثائقيات", "تعليق الأفلام"],
    titleEn:     "Professional voice-over artist and trainer",
    bioEn:       "A professional voice-over artist with more than 12 years voicing commercials, documentaries and TV programmes. He teaches the live online Voice-over Fundamentals courses at Kaseet, driven by a real passion for training new generations of voice artists.",
    fullBioEn:   `Omar Al-Darabkeh is a professional voice-over artist with more than 12 years of experience voicing commercials, documentaries and a wide range of programmes. Omar believes voice-over is a craft built through practice, patience and a methodical approach.

At Kaseet Academy, Omar teaches the "Voice-over Fundamentals" courses live online (Online LIVE), making sure every student leaves with professional-grade material and a complete understanding of the voice-over market.`,
    specialtiesEn: ["Commercial voice-over", "Documentaries", "Film voice-over"],
    social:      {},
  },
];

export function getTrainer(slug: string): Trainer | undefined {
  return TRAINERS.find((t) => t.slug === slug);
}
