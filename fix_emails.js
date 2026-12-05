const fs = require('fs');
let content = fs.readFileSync('components/dashboard/AdminEditLanding.tsx', 'utf-8');

content = content.replace(
  '<h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">Automated Emails</h3>',
  '<h3 className="text-lg font-semibold text-slate-800 mb-4 pb-2 border-b border-slate-100">{lang === \'fr\' ? \'Emails automatiques\' : \'Automated Emails\'}</h3>'
);

content = content.replace(
  '<h4 className="font-semibold text-blue-900 text-lg">Admin Notification: New Student (Sent to Admin when a student signs up)</h4>',
  '<h4 className="font-semibold text-blue-900 text-lg">{lang === \'fr\' ? \'Notification Admin : Nouvel étudiant (Envoyé à l\\\'admin lors d\\\'une inscription)\' : \'Admin Notification: New Student (Sent to Admin when a student signs up)\'}</h4>'
);

content = content.replace(
  '<p className="text-xs text-blue-700 mb-2">Available variables:',
  '<p className="text-xs text-blue-700 mb-2">{lang === \'fr\' ? \'Variables disponibles :\' : \'Available variables:\'}'
);

content = content.replace(
  '<p className="text-xs text-blue-700 mb-2">Available variables:',
  '<p className="text-xs text-blue-700 mb-2">{lang === \'fr\' ? \'Variables disponibles :\' : \'Available variables:\'}'
); // doing twice just in case, or let's use regex

content = content.replace(
  /<label className="block text-sm font-medium text-blue-800 mb-1">Email Subject<\/label>/g,
  '<label className="block text-sm font-medium text-blue-800 mb-1">{lang === \'fr\' ? \'Sujet de l\\\'email\' : \'Email Subject\'}</label>'
);

content = content.replace(
  /<label className="block text-sm font-medium text-blue-800 mb-1">Email Body \(HTML supported\)<\/label>/g,
  '<label className="block text-sm font-medium text-blue-800 mb-1">{lang === \'fr\' ? \'Corps de l\\\'email (HTML supporté)\' : \'Email Body (HTML supported)\'}</label>'
);

content = content.replace(
  '<h4 className="font-semibold text-blue-900 text-lg">Admin Notification: New B2B / School (Sent to Admin when a school signs up)</h4>',
  '<h4 className="font-semibold text-blue-900 text-lg">{lang === \'fr\' ? \'Notification Admin : Nouveau B2B / École (Envoyé à l\\\'admin lors d\\\'une inscription)\' : \'Admin Notification: New B2B / School (Sent to Admin when a school signs up)\'}</h4>'
);

content = content.replace(
  '<h4 className="font-semibold text-slate-800 text-lg">Student: Account Approval / Password Setup (Sent when Admin approves a registration)</h4>',
  '<h4 className="font-semibold text-slate-800 text-lg">{lang === \'fr\' ? \'Étudiant : Approbation du compte / Configuration du mot de passe (Envoyé lorsque l\\\'Admin approuve une inscription)\' : \'Student: Account Approval / Password Setup (Sent when Admin approves a registration)\'}</h4>'
);

content = content.replace(
  /<p className="text-xs text-slate-500 mb-2">Available variables:/g,
  '<p className="text-xs text-slate-500 mb-2">{lang === \'fr\' ? \'Variables disponibles :\' : \'Available variables:\'}'
);

content = content.replace(
  /<label className="block text-sm font-medium text-slate-700 mb-1">Email Subject<\/label>/g,
  '<label className="block text-sm font-medium text-slate-700 mb-1">{lang === \'fr\' ? \'Sujet de l\\\'email\' : \'Email Subject\'}</label>'
);

content = content.replace(
  /<label className="block text-sm font-medium text-slate-700 mb-1">Email Body \(HTML supported\)<\/label>/g,
  '<label className="block text-sm font-medium text-slate-700 mb-1">{lang === \'fr\' ? \'Corps de l\\\'email (HTML supporté)\' : \'Email Body (HTML supported)\'}</label>'
);

content = content.replace(
  '<h4 className="font-semibold text-slate-800 text-lg">Student: Registration Confirmation (Sent immediately when a student signs up)</h4>',
  '<h4 className="font-semibold text-slate-800 text-lg">{lang === \'fr\' ? \'Étudiant : Confirmation d\\\'inscription (Envoyé immédiatement lorsqu\\\'un étudiant s\\\'inscrit)\' : \'Student: Registration Confirmation (Sent immediately when a student signs up)\'}</h4>'
);

content = content.replace(
  '<h4 className="font-semibold text-slate-800 text-lg">B2B: School Partnership Confirmation (Sent immediately when a school registers)</h4>',
  '<h4 className="font-semibold text-slate-800 text-lg">{lang === \'fr\' ? \'B2B : Confirmation de partenariat scolaire (Envoyé immédiatement lorsqu\\\'une école s\\\'inscrit)\' : \'B2B: School Partnership Confirmation (Sent immediately when a school registers)\'}</h4>'
);

fs.writeFileSync('components/dashboard/AdminEditLanding.tsx', content);
