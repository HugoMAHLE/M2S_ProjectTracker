const fs = require('fs');
const files = [
  'backend/src/repositories/taskRepository.ts',
  'backend/src/repositories/projectRepository.ts',
  'backend/src/repositories/phaseRepository.ts',
  'backend/src/repositories/activityRepository.ts',
  'backend/src/repositories/activityLogRepository.ts'
];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  // Replace LIMIT ${paramIndex++} with LIMIT $${paramIndex++}
  // We need to find the exact pattern
  content = content.replace(/LIMIT \[\$\{paramIndex\+\+\}\]/g, 'LIMIT [$${paramIndex++}]');
  content = content.replace(/LIMIT \$\{paramIndex\+\+\}/g, 'LIMIT $${paramIndex++}');
  content = content.replace(/OFFSET \$\{paramIndex\+\+\}/g, 'OFFSET $${paramIndex++}');
  fs.writeFileSync(file, content);
  console.log('Fixed:', file);
});
