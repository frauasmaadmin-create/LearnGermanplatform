const fs = require('fs');
let content = fs.readFileSync('components/dashboard/AdminEditLanding.tsx', 'utf-8');

content = content.replace(
  '<h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">About Frau Asma</h3>',
  '<h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">{lang === \'fr\' ? \'À propos de Frau Asma\' : \'About Frau Asma\'}</h3>'
);

content = content.replace(
  '<label className="block text-sm font-medium text-slate-700 mb-1">Section Title</label>',
  '<label className="block text-sm font-medium text-slate-700 mb-1">{lang === \'fr\' ? \'Titre de la section\' : \'Section Title\'}</label>'
);

content = content.replace(
  '<label className="block text-sm font-medium text-slate-700 mb-1">Presentation Text</label>',
  '<label className="block text-sm font-medium text-slate-700 mb-1">{lang === \'fr\' ? \'Texte de présentation\' : \'Presentation Text\'}</label>'
);

fs.writeFileSync('components/dashboard/AdminEditLanding.tsx', content);
