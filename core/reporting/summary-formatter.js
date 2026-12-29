// Cucumber v10 loads custom formatters via native import(), which does not
// accept .ts paths directly. Register tsx so the typed TS formatter and
// shared Winston Logger are reused without duplicating code.
require('tsx/cjs');
module.exports = require('./summary-formatter.ts').default;
