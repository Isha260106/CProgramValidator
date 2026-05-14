const { TOKEN_TYPES } = require('./lexer');

class Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.current = 0;
        this.errors = [];
    }

    peek() {
        return this.tokens[this.current];
    }

    previous() {
        return this.tokens[this.current - 1];
    }

    isAtEnd() {
        return this.current >= this.tokens.length;
    }

    advance() {
        if (!this.isAtEnd()) this.current++;
        return this.previous();
    }

    check(type, value = null) {
        if (this.isAtEnd()) return false;
        const token = this.peek();
        if (token.type !== type) return false;
        if (value && token.value !== value) return false;
        return true;
    }

    match(type, value = null) {
        if (this.check(type, value)) {
            this.advance();
            return true;
        }
        return false;
    }

    consume(type, message, value = null) {
        if (this.check(type, value)) return this.advance();
        
        const token = this.peek() || { line: 'end', value: 'EOF' };
        this.error(token, message);
    }

    error(token, message) {
        this.errors.push(`Syntax Error at line ${token.line}: ${message} (found '${token.value}')`);
        // Basic error recovery: skip to next semicolon or brace
        this.synchronize();
    }

    synchronize() {
        this.advance();
        while (!this.isAtEnd()) {
            if (this.previous().value === ';') return;
            
            const next = this.peek().value;
            if (['if', 'while', 'int', 'float', 'return', '{'].includes(next)) return;
            
            this.advance();
        }
    }

    // --- Grammar Rules ---

    parse() {
        const statements = [];
        while (!this.isAtEnd()) {
            statements.push(this.declaration());
        }
        return { statements, errors: this.errors };
    }

    declaration() {
        try {
            if (this.match(TOKEN_TYPES.PREPROCESSOR)) {
                return { type: 'Preprocessor', value: this.previous().value };
            }
            if (this.match(TOKEN_TYPES.KEYWORD, 'int') || this.match(TOKEN_TYPES.KEYWORD, 'float') || this.match(TOKEN_TYPES.KEYWORD, 'void')) {
                return this.functionOrVarDeclaration(this.previous().value);
            }
            return this.statement();
        } catch (err) {
            this.synchronize();
            return null;
        }
    }

    functionOrVarDeclaration(dataType) {
        const name = this.consume(TOKEN_TYPES.IDENTIFIER, "Expect identifier name.");
        
        // Check for function: name(
        if (this.match(TOKEN_TYPES.SYMBOL, '(')) {
            return this.functionDeclaration(dataType, name.value);
        }

        // Variable declaration
        let init = null;
        if (this.match(TOKEN_TYPES.OPERATOR, '=')) {
            init = this.expression();
        }
        this.consume(TOKEN_TYPES.SYMBOL, "Expect ';' after variable declaration.", ';');
        return { type: 'VarDecl', dataType, name: name.value, init };
    }

    functionDeclaration(returnType, name) {
        const parameters = [];
        if (!this.check(TOKEN_TYPES.SYMBOL, ')')) {
            do {
                const paramType = this.consume(TOKEN_TYPES.KEYWORD, "Expect parameter type.");
                const paramName = this.consume(TOKEN_TYPES.IDENTIFIER, "Expect parameter name.");
                parameters.push({ type: paramType.value, name: paramName.value });
            } while (this.match(TOKEN_TYPES.SYMBOL, ','));
        }
        this.consume(TOKEN_TYPES.SYMBOL, "Expect ')' after parameters.", ')');
        
        this.consume(TOKEN_TYPES.SYMBOL, "Expect '{' before function body.", '{');
        const body = this.block();
        
        return { type: 'FunctionDecl', returnType, name, parameters, body };
    }

    statement() {
        if (this.match(TOKEN_TYPES.KEYWORD, 'if')) return this.ifStatement();
        if (this.match(TOKEN_TYPES.KEYWORD, 'while')) return this.whileStatement();
        if (this.match(TOKEN_TYPES.KEYWORD, 'return')) return this.returnStatement();
        if (this.match(TOKEN_TYPES.SYMBOL, '{')) return this.block();
        return this.expressionStatement();
    }

    returnStatement() {
        let value = null;
        if (!this.check(TOKEN_TYPES.SYMBOL, ';')) {
            value = this.expression();
        }
        this.consume(TOKEN_TYPES.SYMBOL, "Expect ';' after return value.", ';');
        return { type: 'ReturnStmt', value };
    }

    ifStatement() {
        this.consume(TOKEN_TYPES.SYMBOL, "Expect '(' after 'if'.", '(');
        const condition = this.expression();
        this.consume(TOKEN_TYPES.SYMBOL, "Expect ')' after if condition.", ')');
        
        const thenBranch = this.statement();
        let elseBranch = null;
        if (this.match(TOKEN_TYPES.KEYWORD, 'else')) {
            elseBranch = this.statement();
        }

        return { type: 'IfStmt', condition, thenBranch, elseBranch };
    }

    whileStatement() {
        this.consume(TOKEN_TYPES.SYMBOL, "Expect '(' after 'while'.", '(');
        const condition = this.expression();
        this.consume(TOKEN_TYPES.SYMBOL, "Expect ')' after while condition.", ')');
        const body = this.statement();
        return { type: 'WhileStmt', condition, body };
    }

    block() {
        const statements = [];
        while (!this.check(TOKEN_TYPES.SYMBOL, '}') && !this.isAtEnd()) {
            statements.push(this.declaration());
        }
        this.consume(TOKEN_TYPES.SYMBOL, "Expect '}' after block.", '}');
        return { type: 'Block', statements };
    }

    expressionStatement() {
        const expr = this.expression();
        this.consume(TOKEN_TYPES.SYMBOL, "Expect ';' after expression.", ';');
        return { type: 'ExpressionStmt', expression: expr };
    }

    // Expressions (Simplified Precedence)
    expression() {
        return this.assignment();
    }

    assignment() {
        const expr = this.equality();

        if (this.match(TOKEN_TYPES.OPERATOR, '=')) {
            const value = this.assignment();
            if (expr.type === 'Variable') {
                return { type: 'Assignment', name: expr.name, value };
            }
            this.error(this.previous(), "Invalid assignment target.");
        }

        return expr;
    }

    equality() {
        let expr = this.comparison();
        while (this.match(TOKEN_TYPES.OPERATOR, '==') || this.match(TOKEN_TYPES.OPERATOR, '!=')) {
            const operator = this.previous().value;
            const right = this.comparison();
            expr = { type: 'Binary', left: expr, operator, right };
        }
        return expr;
    }

    comparison() {
        let expr = this.term();
        while (['<', '>', '<=', '>='].some(op => this.match(TOKEN_TYPES.OPERATOR, op))) {
            const operator = this.previous().value;
            const right = this.term();
            expr = { type: 'Binary', left: expr, operator, right };
        }
        return expr;
    }

    term() {
        let expr = this.factor();
        while (this.match(TOKEN_TYPES.OPERATOR, '+') || this.match(TOKEN_TYPES.OPERATOR, '-')) {
            const operator = this.previous().value;
            const right = this.factor();
            expr = { type: 'Binary', left: expr, operator, right };
        }
        return expr;
    }

    factor() {
        let expr = this.primary();
        while (this.match(TOKEN_TYPES.OPERATOR, '*') || this.match(TOKEN_TYPES.OPERATOR, '/')) {
            const operator = this.previous().value;
            const right = this.primary();
            expr = { type: 'Binary', left: expr, operator, right };
        }
        return expr;
    }

    primary() {
        if (this.match(TOKEN_TYPES.CONSTANT)) return { type: 'Literal', value: this.previous().value };
        if (this.match(TOKEN_TYPES.IDENTIFIER)) {
            const name = this.previous().value;
            if (this.match(TOKEN_TYPES.SYMBOL, '(')) {
                return this.call(name);
            }
            return { type: 'Variable', name };
        }
        
        if (this.match(TOKEN_TYPES.SYMBOL, '(')) {
            const expr = this.expression();
            this.consume(TOKEN_TYPES.SYMBOL, "Expect ')' after expression.", ')');
            return expr;
        }

        throw new Error("Expect expression.");
    }

    call(callee) {
        const args = [];
        if (!this.check(TOKEN_TYPES.SYMBOL, ')')) {
            do {
                args.push(this.expression());
            } while (this.match(TOKEN_TYPES.SYMBOL, ','));
        }
        this.consume(TOKEN_TYPES.SYMBOL, "Expect ')' after arguments.", ')');
        return { type: 'Call', callee, arguments: args };
    }
}

function parse(tokens) {
    const parser = new Parser(tokens);
    return parser.parse();
}

module.exports = { parse };
