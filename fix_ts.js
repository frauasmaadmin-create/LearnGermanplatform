const fs = require('fs');
let content = fs.readFileSync('components/dashboard/AdminCourses.tsx', 'utf-8');

content = content.replace(
  "      if (!isMarketing) return formData.marketing_details.translations?.fr?.[field] || '';\n      return formData.marketing_details.translations?.fr?.[field] || '';",
  "      const frTrans = (formData.marketing_details.translations as any)?.fr || {};\n      return frTrans[field] || '';"
);

fs.writeFileSync('components/dashboard/AdminCourses.tsx', content);
