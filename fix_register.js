const fs = require('fs');
let content = fs.readFileSync('components/dashboard/AdminEditLanding.tsx', 'utf-8');

content = content.replace(
  '<h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">Register Form Steps</h3>',
  '<h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">{lang === \'fr\' ? \'Étapes du formulaire d\\\'inscription\' : \'Register Form Steps\'}</h3>'
);

content = content.replace(
  'idx === 0 ? \'Step 1: Welcoming\' :',
  'idx === 0 ? (lang === \'fr\' ? \'Étape 1 : Bienvenue\' : \'Step 1: Welcoming\') :'
);

content = content.replace(
  'idx === 1 ? \'Step 2: Personal Information\' :',
  'idx === 1 ? (lang === \'fr\' ? \'Étape 2 : Informations personnelles\' : \'Step 2: Personal Information\') :'
);

content = content.replace(
  'idx === 2 ? \'Step 3: Proficiency & Goals\' :',
  'idx === 2 ? (lang === \'fr\' ? \'Étape 3 : Niveau et objectifs\' : \'Step 3: Proficiency & Goals\') :'
);

content = content.replace(
  '\'Step 4: Learning Preferences\'}',
  '(lang === \'fr\' ? \'Étape 4 : Préférences d\\\'apprentissage\' : \'Step 4: Learning Preferences\')}'
);

fs.writeFileSync('components/dashboard/AdminEditLanding.tsx', content);
