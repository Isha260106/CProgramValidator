class SemanticAnalyzer {
    constructor() {
        this.scopes = [{}]; // Global scope at the bottom
        this.errors = [];
    }

    get currentScope() {
        return this.scopes[this.scopes.length - 1];
    }

    enterScope() {
        this.scopes.push({});
    }

    exitScope() {
        this.scopes.pop();
    }

    declare(name, metadata) {
        if (this.currentScope[name]) {
            this.errors.push(`Semantic Error: Duplicate declaration of '${name}' in this scope`);
        } else {
            this.currentScope[name] = { ...metadata, declared: true };
        }
    }

    lookup(name) {
        // Search from inner scope to outer (global)
        for (let i = this.scopes.length - 1; i >= 0; i--) {
            if (this.scopes[i][name]) return this.scopes[i][name];
        }
        return null;
    }

    analyze(ast) {
        if (!ast || !ast.statements) return { symbolTable: {}, errors: [] };

        ast.statements.forEach(stmt => {
            this.visit(stmt);
        });

        // For visualization, we'll return a merged view of the symbol table
        // (In a real compiler, this would be more complex)
        const mergedTable = Object.assign({}, ...this.scopes);
        return {
            symbolTable: mergedTable,
            errors: this.errors
        };
    }

    visit(node) {
        if (!node) return;

        switch (node.type) {
            case 'Preprocessor':
                break;
            case 'VarDecl':
                this.visitVarDecl(node);
                break;
            case 'FunctionDecl':
                this.visitFunctionDecl(node);
                break;
            case 'ReturnStmt':
                this.visitReturnStmt(node);
                break;
            case 'Call':
                this.visitCall(node);
                break;
            case 'Assignment':
                this.visitAssignment(node);
                break;
            case 'ExpressionStmt':
                this.visit(node.expression);
                break;
            case 'IfStmt':
                this.visit(node.condition);
                this.visit(node.thenBranch);
                this.visit(node.elseBranch);
                break;
            case 'WhileStmt':
                this.visit(node.condition);
                this.visit(node.body);
                break;
            case 'Block':
                this.enterScope();
                node.statements.forEach(s => this.visit(s));
                this.exitScope();
                break;
            case 'Binary':
                this.visit(node.left);
                this.visit(node.right);
                break;
            case 'Variable':
                this.visitVariable(node);
                break;
            case 'Literal':
                break;
            default:
                break;
        }
    }

    visitVarDecl(node) {
        this.declare(node.name, { dataType: node.dataType, type: 'variable' });
        if (node.init) {
            this.visit(node.init);
        }
    }

    visitFunctionDecl(node) {
        // Functions are declared in the outer scope
        this.declare(node.name, { dataType: node.returnType, type: 'function', parameters: node.parameters });
        
        // Body and parameters are in a new inner scope
        this.enterScope();
        node.parameters.forEach(param => {
            this.declare(param.name, { dataType: param.type, type: 'variable' });
        });

        this.visit(node.body);
        this.exitScope();
    }

    visitReturnStmt(node) {
        if (node.value) {
            this.visit(node.value);
        }
    }

    visitCall(node) {
        const symbol = this.lookup(node.callee);
        if (!symbol) {
            if (!['printf', 'scanf'].includes(node.callee)) {
                this.errors.push(`Semantic Error: Function '${node.callee}' called before declaration`);
            }
        } else if (symbol.type !== 'function') {
            this.errors.push(`Semantic Error: '${node.callee}' is not a function`);
        } else if (symbol.parameters.length !== node.arguments.length) {
            this.errors.push(`Semantic Error: Function '${node.callee}' expects ${symbol.parameters.length} arguments, but got ${node.arguments.length}`);
        }

        node.arguments.forEach(arg => this.visit(arg));
    }

    visitAssignment(node) {
        const symbol = this.lookup(node.name);
        if (!symbol) {
            this.errors.push(`Semantic Error: Variable '${node.name}' used before declaration`);
        }
        this.visit(node.value);
    }

    visitVariable(node) {
        const symbol = this.lookup(node.name);
        if (!symbol) {
            this.errors.push(`Semantic Error: Variable '${node.name}' used before declaration`);
        }
    }
}

function analyzeSemantics(ast) {
    const analyzer = new SemanticAnalyzer();
    return analyzer.analyze(ast);
}

module.exports = { analyzeSemantics };
