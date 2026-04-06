const fs = require('fs');
const path = require('path');

const modelsDir = '/var/www/man.vyise.com/public_html/vyiseman/backend/models';
const files = fs.readdirSync(modelsDir);

files.forEach(file => {
    if (file === 'index.js' || file === 'Organization.js' || !file.endsWith('.js')) return;

    const filePath = path.join(modelsDir, file);
    let content = fs.readFileSync(filePath, 'utf8');

    if (!content.includes('organizationId')) {
        // Find the place after the id definition or at the end of definitions
        // Usually, definitions look like: id: { ... }, field: { ... }
        // We'll insert it at the end of the define object.
        
        // Match the last field definition before the closing } of the define literal.
        // It's a bit tricky with regex, so we'll look for the last field and append.
        
        const lines = content.split('\n');
        let lastFieldIndex = -1;
        for (let i = lines.length - 1; i >= 0; i--) {
            if (lines[i].includes('});') && i > 0) {
                lastFieldIndex = i - 1;
                break;
            }
        }

        if (lastFieldIndex !== -1) {
            // Find the last comma or add one
            if (!lines[lastFieldIndex].trim().endsWith(',')) {
                lines[lastFieldIndex] += ',';
            }
            const indent = lines[lastFieldIndex].match(/^\s*/)[0];
            const newField = `\n${indent}organizationId: {\n${indent}    type: Sequelize.INTEGER,\n${indent}    allowNull: true\n${indent}}`;
            lines.splice(lastFieldIndex + 1, 0, newField);
            
            const newContent = lines.join('\n');
            fs.writeFileSync(filePath, newContent);
            console.log(`Updated ${file}`);
        }
    }
});
