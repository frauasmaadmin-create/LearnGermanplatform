const fs = require('fs');
let content = fs.readFileSync('components/dashboard/AdminEditLanding.tsx', 'utf-8');

content = content.replace(
  '<h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">Sign in Page</h3>',
  '<h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">{lang === \'fr\' ? \'Page de connexion\' : \'Sign in Page\'}</h3>'
);

fs.writeFileSync('components/dashboard/AdminEditLanding.tsx', content);
