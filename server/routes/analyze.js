const express = require('express');
const router = express.Router();
const { tokenize } = require('../analyzers/lexer');
const { parse } = require('../analyzers/parser');
const { analyzeSemantics } = require('../analyzers/semantic');
const { generateTAC } = require('../analyzers/tacGenerator');
const Compilation = require('../models/Compilation');

router.post('/analyze', async (req, res) => {
    const { code } = req.body;

    if (!code) {
        return res.status(400).json({ error: 'No code provided' });
    }

    try {
        // Phase 1: Lexical Analysis
        const tokens = tokenize(code);

        // Phase 2: Syntax Analysis
        const { statements, errors: syntaxErrors } = parse(tokens);
        const syntaxStatus = syntaxErrors.length === 0 ? "Valid" : "Invalid";

        // Phase 3: Semantic Analysis
        let semanticStatus = "Skipped (Syntax Errors)";
        let semanticErrors = [];
        let symbolTable = {};

        if (syntaxErrors.length === 0) {
            const semanticResult = analyzeSemantics({ statements });
            semanticStatus = semanticResult.errors.length === 0 ? "Valid" : "Invalid";
            semanticErrors = semanticResult.errors;
            symbolTable = semanticResult.symbolTable;
        }

        // Phase 4: TAC Generation
        let tac = [];
        if (syntaxErrors.length === 0 && semanticErrors.length === 0) {
            tac = generateTAC({ statements });
        }

        // Save to DB (Optional: Don't block if DB is not connected)
        try {
            const compilation = new Compilation({
                code,
                tokens,
                syntaxStatus,
                semanticStatus,
                errors: [...syntaxErrors, ...semanticErrors],
                tac,
                symbolTable
            });
            await compilation.save();
        } catch (dbErr) {
            console.warn('Database save failed (History not recorded):', dbErr.message);
        }

        res.json({
            tokens,
            syntaxStatus,
            semanticStatus,
            symbolTable,
            errors: [...syntaxErrors, ...semanticErrors],
            tac
        });
    } catch (err) {
        console.error('Analysis error:', err);
        res.status(500).json({ error: 'Internal compiler error', details: err.message });
    }
});

router.get('/history', async (req, res) => {
    try {
        const history = await Compilation.find().sort({ createdAt: -1 }).limit(10);
        res.json(history);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch history' });
    }
});

module.exports = router;

