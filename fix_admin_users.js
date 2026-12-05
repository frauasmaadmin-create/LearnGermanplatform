const fs = require('fs');
let content = fs.readFileSync('components/dashboard/AdminManageUsers.tsx', 'utf-8');

// Title
content = content.replace(
  '<h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">\n              <Users className="h-6 w-6 text-blue-600" />\n              Student Database & Users\n            </h2>',
  '<h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">\n              <Users className="h-6 w-6 text-blue-600" />\n              {lang === \'fr\' ? \'Base de données des étudiants et utilisateurs\' : \'Student Database & Users\'}\n            </h2>'
);

// Bug in placeholder
content = content.replace(
  'placeholder="{lang === \'fr\' ? \'Rechercher par nom, e-mail...\' : \'Search by name, email...\'}"',
  'placeholder={lang === \'fr\' ? \'Rechercher par nom, e-mail...\' : \'Search by name, email...\'}'
);

// Loading database...
content = content.replace(
  '                    Loading database...\n                  </td>',
  '                    {lang === \'fr\' ? \'Chargement de la base de données...\' : \'Loading database...\'}\n                  </td>'
);

// Try adjusting your search criteria
content = content.replace(
  '<p className="text-sm">Try adjusting your search criteria.</p>',
  '<p className="text-sm">{lang === \'fr\' ? \'Essayez de modifier vos critères de recherche.\' : \'Try adjusting your search criteria.\'}</p>'
);

// Not enrolled
content = content.replace(
  '<span className="text-slate-400 text-sm italic">Not enrolled</span>',
  '<span className="text-slate-400 text-sm italic">{lang === \'fr\' ? \'Non inscrit\' : \'Not enrolled\'}</span>'
);

// Active / Inactive
content = content.replace(
  "{user.is_active !== false ? 'Active' : 'Inactive'}",
  "{user.is_active !== false ? (lang === 'fr' ? 'Actif' : 'Active') : (lang === 'fr' ? 'Inactif' : 'Inactive')}"
);

// Student / Teacher / Admin roles rendering
content = content.replace(
  "{user.role || 'student'}",
  "{lang === 'fr' ? (user.role === 'admin' ? 'Admin' : user.role === 'teacher' ? 'Professeur' : user.role === 'school' ? 'École' : 'Étudiant') : (user.role || 'student')}"
);

// Select options
content = content.replace(
  '<option value="student">Student</option>',
  '<option value="student">{lang === \'fr\' ? \'Étudiant\' : \'Student\'}</option>'
);
content = content.replace(
  '<option value="teacher">Teacher</option>',
  '<option value="teacher">{lang === \'fr\' ? \'Professeur\' : \'Teacher\'}</option>'
);
content = content.replace(
  '<option value="school">School (B2B)</option>',
  '<option value="school">{lang === \'fr\' ? \'École (B2B)\' : \'School (B2B)\'}</option>'
);

// View Profile
content = content.replace(
  'View Profile',
  '{lang === \'fr\' ? \'Voir le profil\' : \'View Profile\'}'
);

// Title for Edit Role
content = content.replace(
  'title="Edit Role"',
  'title={lang === \'fr\' ? \'Modifier le rôle\' : \'Edit Role\'}'
);

// Title for Save / Cancel
content = content.replace(
  'title="Save"',
  'title={lang === \'fr\' ? \'Enregistrer\' : \'Save\'}'
);
content = content.replace(
  'title="Cancel"',
  'title={lang === \'fr\' ? \'Annuler\' : \'Cancel\'}'
);


fs.writeFileSync('components/dashboard/AdminManageUsers.tsx', content);
