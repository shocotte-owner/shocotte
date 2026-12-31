const { mkdirSync, writeFileSync, appendFileSync } = require('node:fs');

const [exitCode, delay, className] = JSON.parse(process.argv[2]);
mkdirSync('.next/static/css', { recursive: true });
writeFileSync('.next/BUILD_ID', 'candidate-build');
writeFileSync('.next/static/css/theme.css', `.${className}{display:flex}`);
writeFileSync('next-env.d.ts', '// candidate types\n');
appendFileSync('tsconfig.json', '\n');
writeFileSync('.shocotte-theme-reload', 'candidate-marker');
writeFileSync('src/registry.generated.ts', '// candidate registry\n');
console.log('Candidate build started');
setTimeout(() => process.exit(exitCode), delay);
