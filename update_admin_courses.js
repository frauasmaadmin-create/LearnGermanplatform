const fs = require('fs');
let content = fs.readFileSync('components/dashboard/AdminCourses.tsx', 'utf-8');

// Add handleChange and getInputValue functions
const helpers = `
  const getInputValue = (field: string, isMarketing = true) => {
    if (editLang === 'en') {
      if (!isMarketing) return (formData as any)[field];
      return (formData.marketing_details as any)[field] || '';
    } else {
      if (!isMarketing) return formData.marketing_details.translations?.fr?.[field] || '';
      return formData.marketing_details.translations?.fr?.[field] || '';
    }
  };

  const handleInputChange = (field: string, value: string, isMarketing = true) => {
    if (editLang === 'en') {
      if (!isMarketing) {
        setFormData(prev => ({ ...prev, [field]: value }));
      } else {
        setFormData(prev => ({ ...prev, marketing_details: { ...prev.marketing_details, [field]: value } }));
      }
    } else {
      setFormData(prev => {
        const frTrans = prev.marketing_details.translations?.fr || {};
        return {
          ...prev,
          marketing_details: {
            ...prev.marketing_details,
            translations: {
              ...(prev.marketing_details.translations || {}),
              fr: { ...frTrans, [field]: value }
            }
          }
        };
      });
    }
  };
`;

content = content.replace("  const handleAddNew = () => {", helpers + "\n  const handleAddNew = () => {");

// Update handleAddNew
content = content.replace(
  "hours: '', duration: '', classesPerWeek: '', classDuration: '', scheduleInfo: '', capacity: '', nextStartingDate: '', material: '', remarks: '', goodToKnow: ''",
  "hours: '', duration: '', classesPerWeek: '', classDuration: '', scheduleInfo: '', capacity: '', nextStartingDate: '', material: '', remarks: '', goodToKnow: '', translations: { fr: { title: '', description: '', hours: '', duration: '', classesPerWeek: '', classDuration: '', scheduleInfo: '', capacity: '', nextStartingDate: '', material: '', remarks: '', goodToKnow: '' } }"
);

// Update handleEdit
content = content.replace(
  "marketing_details: course.marketing_details || {",
  "marketing_details: { translations: { fr: {} }, ...(course.marketing_details || {}), "
);

// Update input values and onChange
content = content.replace(/value=\{formData\.title\}/g, "value={getInputValue('title', false)}");
content = content.replace(/onChange=\{\(e\) => setFormData\(\{\.\.\.formData, title: e\.target\.value\}\)\}/g, "onChange={(e) => handleInputChange('title', e.target.value, false)}");

content = content.replace(/value=\{formData\.description\}/g, "value={getInputValue('description', false)}");
content = content.replace(/onChange=\{\(e\) => setFormData\(\{\.\.\.formData, description: e\.target\.value\}\)\}/g, "onChange={(e) => handleInputChange('description', e.target.value, false)}");

const marketingFields = ['hours', 'duration', 'classesPerWeek', 'classDuration', 'scheduleInfo', 'capacity', 'nextStartingDate', 'material', 'goodToKnow', 'remarks'];

for (const field of marketingFields) {
  const valueRegex = new RegExp(`value=\\{formData\\.marketing_details\\.${field}\\}`, 'g');
  const onChangeRegex = new RegExp(`onChange=\\{\\(e\\) => setFormData\\(\\{\\.\\.\\.formData, marketing_details: \\{\\.\\.\\.formData\\.marketing_details, ${field}: e\\.target\\.value\\}\\}\\)\\}`, 'g');
  
  content = content.replace(valueRegex, `value={getInputValue('${field}')}`);
  content = content.replace(onChangeRegex, `onChange={(e) => handleInputChange('${field}', e.target.value)}`);
}

// Add the tab bar
const tabBar = `
            <h3 className="font-bold text-lg text-slate-900 mb-4">
              {editingId ? (lang === 'fr' ? 'Modifier le cours' : 'Edit Course') : (lang === 'fr' ? 'Créer un nouveau cours' : 'Create New Course')}
            </h3>
            
            <div className="flex border-b border-slate-200 mb-6">
              <button
                onClick={() => setEditLang('en')}
                className={\`px-4 py-2 font-medium text-sm border-b-2 transition-colors \${editLang === 'en' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}\`}
              >
                English Details
              </button>
              <button
                onClick={() => setEditLang('fr')}
                className={\`px-4 py-2 font-medium text-sm border-b-2 transition-colors \${editLang === 'fr' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}\`}
              >
                French Details
              </button>
            </div>
`;

content = content.replace(
  /<h3 className="font-bold text-lg text-slate-900 mb-4">[\s\S]*?<\/h3>/,
  tabBar
);

fs.writeFileSync('components/dashboard/AdminCourses.tsx', content);
