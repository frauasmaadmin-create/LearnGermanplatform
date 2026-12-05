const fs = require('fs');
let content = fs.readFileSync('lib/translations.ts', 'utf-8');

// Replace EN
content = content.replace("levelOneOnOne: 'Exam Preparation',", "levelOneOnOne: 'One-on-one classes',");
content = content.replace("levelOneOnOneDesc: 'Intensive preparation for Goethe, ÖSD, TELC, and ECL exams.',", "levelOneOnOneDesc: 'Intensive preparation and customized one-on-one sessions.',");
content = content.replace("title: 'Exam Preparation (Goethe, ÖSD, TELC, ECL)',", "title: 'One-on-one classes',");
content = content.replace("description: 'Achieve your desired score with our intensive exam preparation courses. We cover all sections: Reading, Listening, Writing, and Speaking with authentic exam materials.',", "description: 'Achieve your goals with our customized one-on-one classes. We cover all sections based on your specific needs.',");
content = content.replace("exam: 'Exam Preparation (Focused preparation for a specific certification)',", "exam: 'One-on-one classes (Focused preparation for your specific needs)',");

// Replace FR
content = content.replace("levelOneOnOne: 'Préparation aux Examens',", "levelOneOnOne: 'Cours particuliers',");
content = content.replace("levelOneOnOneDesc: 'Préparation intensive aux examens Goethe, ÖSD, TELC et ECL.',", "levelOneOnOneDesc: 'Préparation intensive et sessions individuelles personnalisées.',");
content = content.replace("title: 'Préparation aux Examens (Goethe, ÖSD, TELC, ECL)',", "title: 'Cours particuliers',");
content = content.replace("description: 'Obtenez le score souhaité avec nos cours de préparation intensive. Nous couvrons toutes les sections : Compréhension écrite, Compréhension orale, Production écrite et Production orale avec des documents d\\'examen authentiques.',", "description: 'Atteignez vos objectifs avec nos cours particuliers sur mesure. Nous couvrons toutes les sections selon vos besoins spécifiques.',");
content = content.replace("exam: 'Préparation aux examens (Préparation ciblée pour une certification spécifique)',", "exam: 'Cours particuliers (Préparation ciblée pour vos besoins spécifiques)',");

fs.writeFileSync('lib/translations.ts', content);
