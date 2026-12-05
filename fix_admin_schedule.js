const fs = require('fs');
let content = fs.readFileSync('components/dashboard/AdminSchedule.tsx', 'utf-8');

// The alert message
content = content.replace(
  'You need to create at least one course before you can schedule a class. Please go to the Courses tab first.',
  '{lang === \'fr\' ? \'Vous devez créer au moins un cours avant de pouvoir programmer une classe. Veuillez d\\\'abord vous rendre dans l\\\'onglet Mes Cours.\' : \'You need to create at least one course before you can schedule a class. Please go to the Courses tab first.\'}'
);

content = content.replace(
  '<label className="block text-sm font-semibold text-slate-700">Course *</label>',
  '<label className="block text-sm font-semibold text-slate-700">{lang === \'fr\' ? \'Cours *\' : \'Course *\'}</label>'
);

content = content.replace(
  '<label className="block text-sm font-semibold text-slate-700">Lesson</label>',
  '<label className="block text-sm font-semibold text-slate-700">{lang === \'fr\' ? \'Leçon\' : \'Lesson\'}</label>'
);

content = content.replace(
  '<option value="">Select a lesson (Optional)</option>',
  '<option value="">{lang === \'fr\' ? \'Sélectionner une leçon (Optionnel)\' : \'Select a lesson (Optional)\'}</option>'
);

content = content.replace(
  '<label className="block text-sm font-semibold text-slate-700">Date *</label>',
  '<label className="block text-sm font-semibold text-slate-700">{lang === \'fr\' ? \'Date *\' : \'Date *\'}</label>'
);

content = content.replace(
  '<label className="block text-sm font-semibold text-slate-700">Time *</label>',
  '<label className="block text-sm font-semibold text-slate-700">{lang === \'fr\' ? \'Heure *\' : \'Time *\'}</label>'
);

content = content.replace(
  '<label className="block text-sm font-semibold text-slate-700">Zoom Link (Optional)</label>',
  '<label className="block text-sm font-semibold text-slate-700">{lang === \'fr\' ? \'Lien Zoom (Optionnel)\' : \'Zoom Link (Optional)\'}</label>'
);

content = content.replace(
  '<p className="text-xs text-slate-500">Leaving this blank marks the class as In-person.</p>',
  '<p className="text-xs text-slate-500">{lang === \'fr\' ? \'Laisser ce champ vide marque le cours comme en présentiel.\' : \'Leaving this blank marks the class as In-person.\'}</p>'
);

content = content.replace(
  'Cancel\n              </button>',
  '{lang === \'fr\' ? \'Annuler\' : \'Cancel\'}\n              </button>'
);

content = content.replace(
  'Save Class\n              </button>',
  '{lang === \'fr\' ? \'Enregistrer le cours\' : \'Save Class\'}\n              </button>'
);

content = content.replace(
  '<p className="text-slate-500 font-medium">No classes scheduled yet.</p>',
  '<p className="text-slate-500 font-medium">{lang === \'fr\' ? \'Aucun cours programmé pour le moment.\' : \'No classes scheduled yet.\'}</p>'
);

fs.writeFileSync('components/dashboard/AdminSchedule.tsx', content);
