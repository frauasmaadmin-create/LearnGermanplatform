const fs = require('fs');
let content = fs.readFileSync('components/dashboard/AdminEditLanding.tsx', 'utf-8');

content = content.replace(
  '<h3 className="text-lg font-semibold text-slate-800">Carousel Slides</h3>',
  '<h3 className="text-lg font-semibold text-slate-800">{lang === \'fr\' ? \'Diapositives du carrousel\' : \'Carousel Slides\'}</h3>'
);

content = content.replace(
  '                    + Add Slide',
  '                    + {lang === \'fr\' ? \'Ajouter une diapositive\' : \'Add Slide\'}'
);

content = content.replace(
  '<h4 className="font-semibold text-slate-700">Slide {idx + 1}</h4>',
  '<h4 className="font-semibold text-slate-700">{lang === \'fr\' ? \'Diapositive\' : \'Slide\'} {idx + 1}</h4>'
);

content = content.replace(
  '                          Remove\n                        </button>',
  '                          {lang === \'fr\' ? \'Supprimer\' : \'Remove\'}\n                        </button>'
);

content = content.replace(
  '<label className="block text-sm font-medium text-slate-700 mb-1">Title</label>',
  '<label className="block text-sm font-medium text-slate-700 mb-1">{lang === \'fr\' ? \'Titre\' : \'Title\'}</label>'
);

content = content.replace(
  '<label className="block text-sm font-medium text-slate-700 mb-1">Subtitle</label>',
  '<label className="block text-sm font-medium text-slate-700 mb-1">{lang === \'fr\' ? \'Sous-titre\' : \'Subtitle\'}</label>'
);

fs.writeFileSync('components/dashboard/AdminEditLanding.tsx', content);
