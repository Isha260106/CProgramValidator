const mongoose = require('mongoose');

const CompilationSchema = new mongoose.Schema({
    code: { type: String, required: true },
    tokens: [Object],
    syntaxStatus: String,
    semanticStatus: String,
    errors: [String],
    tac: [String],
    symbolTable: Object,
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Compilation', CompilationSchema);
