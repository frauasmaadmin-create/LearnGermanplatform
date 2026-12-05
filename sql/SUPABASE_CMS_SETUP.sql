CREATE TABLE IF NOT EXISTS public.landing_page_content (
    language TEXT PRIMARY KEY,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.landing_page_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access on landing_page_content" ON public.landing_page_content;
CREATE POLICY "Allow public read access on landing_page_content"
    ON public.landing_page_content FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Allow admin to update landing_page_content" ON public.landing_page_content;
CREATE POLICY "Allow admin to update landing_page_content"
    ON public.landing_page_content FOR UPDATE
    USING (
      (select role from public.users where id = auth.uid()) = 'admin'
    );

DROP POLICY IF EXISTS "Allow admin to insert landing_page_content" ON public.landing_page_content;
CREATE POLICY "Allow admin to insert landing_page_content"
    ON public.landing_page_content FOR INSERT
    WITH CHECK (
      (select role from public.users where id = auth.uid()) = 'admin'
    );

INSERT INTO public.landing_page_content (language, content)
VALUES (
  'en',
  '{
    "carousel": [
      {
        "title": "Master German with Confidence",
        "subtitle": "Join our supportive community of adult and teenage learners.",
        "image": "https://picsum.photos/seed/german1/1920/1080"
      },
      {
        "title": "Official Exam Prep",
        "subtitle": "Prepare for Goethe, ÖSD, TELC, and ECL certifications.",
        "image": "https://picsum.photos/seed/german2/1920/1080"
      }
    ],
    "courses": {
      "title": "Our German Programs",
      "subtitle": "From absolute beginner to advanced conversation, find the right level for you.",
      "A1": {
        "title": "A1 Beginner",
        "desc": "Start your German journey from scratch. Learn basics and daily communication."
      },
      "A2": {
        "title": "A2 Elementary",
        "desc": "Expand your vocabulary and start speaking with confidence."
      },
      "B1": {
        "title": "B1 Intermediate",
        "desc": "Master grammar and prepare for intermediate certifications."
      },
      "B2": {
        "title": "B2 Upper Intermediate",
        "desc": "Achieve fluency for professional and academic environments."
      },
      "C1": {
        "title": "C1 Advanced",
        "desc": "Refine your language skills to a near-native level."
      },
      "1on1": {
        "title": "1-on-1 Tutoring",
        "desc": "Personalized sessions tailored strictly to your goals and pace."
      }
    },
    "learningMethod": {
      "title": "Our Learning Method",
      "intro1": "To guarantee a fast, natural, and engaging German learning experience...",
      "intro2": "Designed specifically for adults and young adults, this modern method is rooted in the latest findings in learning psychology and neurodidactics.",
      "strengthsTitle": "Key strengths of our method:",
      "strengths": [
        {
          "title": "Emotional learning:",
          "desc": "Grammar and vocabulary are introduced through Storytelling."
        },
        {
          "title": "Visual memorization:",
          "desc": "An integrated visual dictionary (Bildlexikon) allows for much faster word assimilation."
        },
        {
          "title": "Multimedia and interactivity:",
          "desc": "Learning engages all senses thanks to the seamless integration of audio and video."
        },
        {
          "title": "Certification Goal:",
          "desc": "The content is perfectly aligned with the CEFR."
        }
      ]
    },
    "about": {
      "title": "About Frau Asma",
      "text": "Master German with Frau Asma! As an experienced teacher, I offer highly effective in-person and online courses. Over 100 students have already achieved their language goals online using my unique methods. Are you ready to join them?"
    }
  }'::jsonb
) ON CONFLICT (language) DO UPDATE SET content = EXCLUDED.content;

INSERT INTO public.landing_page_content (language, content)
VALUES (
  'fr',
  '{
    "carousel": [
      {
        "title": "Maîtrisez l''allemand avec Confiance",
        "subtitle": "Rejoignez notre communauté bienveillante d''apprenants adultes et adolescents.",
        "image": "https://picsum.photos/seed/german1/1920/1080"
      },
      {
        "title": "Préparation Officielle aux Examens",
        "subtitle": "Préparez-vous aux certifications Goethe, ÖSD, TELC, et ECL.",
        "image": "https://picsum.photos/seed/german2/1920/1080"
      }
    ],
    "courses": {
      "title": "Nos Programmes d''Allemand",
      "subtitle": "De grand débutant à la conversation avancée, trouvez le niveau qui vous convient.",
      "A1": {
        "title": "A1 Débutant",
        "desc": "Commencez votre apprentissage à zéro. Apprenez les bases et la communication quotidienne."
      },
      "A2": {
        "title": "A2 Élémentaire",
        "desc": "Développez votre vocabulaire et commencez à parler avec confiance."
      },
      "B1": {
        "title": "B1 Intermédiaire",
        "desc": "Maîtrisez la grammaire et préparez-vous aux certifications intermédiaires."
      },
      "B2": {
        "title": "B2 Intermédiaire Supérieur",
        "desc": "Atteignez la fluidité pour les environnements professionnels et académiques."
      },
      "C1": {
        "title": "C1 Avancé",
        "desc": "Perfectionnez vos compétences linguistiques à un niveau quasi natif."
      },
      "1on1": {
        "title": "Cours Particuliers",
        "desc": "Sessions personnalisées adaptées strictement à vos objectifs et à votre rythme."
      }
    },
    "learningMethod": {
      "title": "Notre Méthode d''Apprentissage",
      "intro1": "Pour garantir une expérience d''apprentissage de l''allemand rapide, naturelle et engageante...",
      "intro2": "Conçue spécifiquement pour les adultes et les jeunes adultes...",
      "strengthsTitle": "Les points forts de notre méthode :",
      "strengths": [
        {
          "title": "Apprentissage émotionnel :",
          "desc": "La grammaire et le vocabulaire sont introduits par le biais du Storytelling."
        },
        {
          "title": "Mémorisation visuelle :",
          "desc": "Un dictionnaire visuel intégré permet une assimilation beaucoup plus rapide."
        },
        {
          "title": "Multimédia et interactivité :",
          "desc": "L''apprentissage fait appel à tous les sens grâce à l''intégration harmonieuse d''audio et de vidéos."
        },
        {
          "title": "Objectif Certification :",
          "desc": "Le contenu est parfaitement aligné sur le CECRL."
        }
      ]
    },
    "about": {
      "title": "À Propos de Frau Asma",
      "text": "Maîtrisez l''allemand avec Frau Asma ! Enseignante passionnée, je vous accompagne en présentiel ou en ligne. Avec mes méthodes 100 % efficaces, plus de 100 candidats ont déjà atteint leurs objectifs en apprenant l''allemand avec moi. Prêt(e) à les rejoindre ?"
    }
  }'::jsonb
) ON CONFLICT (language) DO UPDATE SET content = EXCLUDED.content;
