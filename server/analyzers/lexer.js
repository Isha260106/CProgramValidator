const TOKEN_TYPES = {
    KEYWORD: 'KEYWORD',
    IDENTIFIER: 'IDENTIFIER',
    OPERATOR: 'OPERATOR',
    CONSTANT: 'CONSTANT',
    SYMBOL: 'SYMBOL',
    DELIMITER: 'DELIMITER',
    PREPROCESSOR: 'PREPROCESSOR',
    UNKNOWN: 'UNKNOWN'
};

const KEYWORDS = ['int', 'float', 'if', 'else', 'while', 'return', 'void'];
const OPERATORS = ['+', '-', '*', '/', '=', '==', '!=', '<', '>', '<=', '>=', '&&', '||'];
const SYMBOLS = [';', ',', '(', ')', '{', '}', '[', ']'];

/**
 * Tokenizes C code string into an array of token objects.
 */
function tokenize(code) {
    const tokens = [];
    let current = 0;
    let line = 1;

    // Define regex patterns
    const patterns = [
        { type: TOKEN_TYPES.PREPROCESSOR, regex: /^#.*/ }, // Preprocessor directives
        { type: TOKEN_TYPES.CONSTANT, regex: /^\d+(\.\d+)?/ }, // Numbers (int/float)
        { type: TOKEN_TYPES.IDENTIFIER, regex: /^[a-zA-Z_]\w*/ }, // IDs and Keywords
        { type: TOKEN_TYPES.OPERATOR, regex: /^(==|!=|<=|>=|&&|\|\||[+\-*\/=<>!])/ }, // Operators
        { type: TOKEN_TYPES.SYMBOL, regex: /^[;,\(\)\{\}\[\]]/ }, // Symbols
        { type: 'WHITESPACE', regex: /^\s+/ } // Whitespace and newlines
    ];

    while (current < code.length) {
        let match = null;
        let substring = code.slice(current);

        // Check for newlines to track line number
        if (substring.startsWith('\n')) {
            line++;
        }

        for (const pattern of patterns) {
            match = substring.match(pattern.regex);
            if (match) {
                const value = match[0];
                
                if (pattern.type !== 'WHITESPACE') {
                    let type = pattern.type;
                    
                    // Distinguish Keywords from Identifiers
                    if (type === TOKEN_TYPES.IDENTIFIER && KEYWORDS.includes(value)) {
                        type = TOKEN_TYPES.KEYWORD;
                    }

                    tokens.push({
                        type,
                        value,
                        line,
                        position: current
                    });
                }
                
                current += value.length;
                break;
            }
        }

        if (!match) {
            // Unrecognized character
            tokens.push({
                type: TOKEN_TYPES.UNKNOWN,
                value: code[current],
                line,
                position: current
            });
            current++;
        }
    }

    return tokens;
}

module.exports = { tokenize, TOKEN_TYPES };
