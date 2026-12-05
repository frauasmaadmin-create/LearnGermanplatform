const fs = require('fs');
let content = fs.readFileSync('components/dashboard/AdminEditLanding.tsx', 'utf-8');

content = content.replace(
  '<h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">Learning Method</h3>',
  '<h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">{lang === \'fr\' ? \'Méthode d\\\'apprentissage\' : \'Learning Method\'}</h3>'
);

content = content.replace(
  '<label className="block text-sm font-medium text-slate-700 mb-1">Intro Paragraph 1</label>',
  '<label className="block text-sm font-medium text-slate-700 mb-1">{lang === \'fr\' ? \'Paragraphe d\\\'intro 1\' : \'Intro Paragraph 1\'}</label>'
);

content = content.replace(
  '<label className="block text-sm font-medium text-slate-700 mb-1">Intro Paragraph 2</label>',
  '<label className="block text-sm font-medium text-slate-700 mb-1">{lang === \'fr\' ? \'Paragraphe d\\\'intro 2\' : \'Intro Paragraph 2\'}</label>'
);

content = content.replace(
  '<label className="block text-sm font-medium text-slate-700 mb-1">Strengths Title</label>',
  '<label className="block text-sm font-medium text-slate-700 mb-1">{lang === \'fr\' ? \'Titre des points forts\' : \'Strengths Title\'}</label>'
);

content = content.replace(
  '<h4 className="font-semibold text-slate-700 mb-2">Strengths (4 Items)</h4>',
  '<h4 className="font-semibold text-slate-700 mb-2">{lang === \'fr\' ? \'Points forts (4 éléments)\' : \'Strengths (4 Items)\'}</h4>'
);

content = content.replace(
  '<h5 className="font-medium text-slate-600 mb-3 text-sm">Item {idx + 1}</h5>',
  '<h5 className="font-medium text-slate-600 mb-3 text-sm">{lang === \'fr\' ? \'Élément\' : \'Item\'} {idx + 1}</h5>'
);

content = content.replace(
  '<label className="block text-xs font-medium text-slate-500 mb-1">Title</label>',
  '<label className="block text-xs font-medium text-slate-500 mb-1">{lang === \'fr\' ? \'Titre\' : \'Title\'}</label>'
);

content = content.replace(
  '<label className="block text-xs font-medium text-slate-500 mb-1">Description</label>',
  '<label className="block text-xs font-medium text-slate-500 mb-1">{lang === \'fr\' ? \'Description\' : \'Description\'}</label>'
);

fs.writeFileSync('components/dashboard/AdminEditLanding.tsx', content);
