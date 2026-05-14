class TACGenerator {
    constructor() {
        this.tac = [];
        this.tempCount = 0;
        this.labelCount = 0;
    }

    newTemp() {
        return `t${++this.tempCount}`;
    }

    newLabel() {
        return `L${++this.labelCount}`;
    }

    emit(instr) {
        this.tac.push(instr);
    }

    generate(ast) {
        if (!ast || !ast.statements) return [];
        
        ast.statements.forEach(stmt => {
            this.visit(stmt);
        });

        return this.tac;
    }

    visit(node) {
        if (!node) return null;

        switch (node.type) {
            case 'Preprocessor':
                return null;
            case 'VarDecl':
                if (node.init) {
                    const val = this.visit(node.init);
                    this.emit(`${node.name} = ${val}`);
                }
                return node.name;

            case 'FunctionDecl':
                this.emit(`${node.name}:`);
                this.visit(node.body);
                this.emit(`return`);
                return null;

            case 'ReturnStmt':
                const retVal = this.visit(node.value);
                this.emit(`return ${retVal || ''}`);
                return null;

            case 'Call':
                const args = node.arguments.map(arg => this.visit(arg));
                const callTemp = this.newTemp();
                this.emit(`${callTemp} = ${node.callee}(${args.join(', ')})`);
                return callTemp;

            case 'Assignment':
                const val = this.visit(node.value);
                this.emit(`${node.name} = ${val}`);
                return node.name;

            case 'ExpressionStmt':
                return this.visit(node.expression);

            case 'Binary':
                const left = this.visit(node.left);
                const right = this.visit(node.right);
                const temp = this.newTemp();
                this.emit(`${temp} = ${left} ${node.operator} ${right}`);
                return temp;

            case 'Literal':
                return node.value;

            case 'Variable':
                return node.name;

            case 'IfStmt':
                const lThen = this.newLabel();
                const lEnd = this.newLabel();
                
                const cond = this.visit(node.condition);
                this.emit(`if ${cond} goto ${lThen}`);
                this.emit(`goto ${lEnd}`);
                
                this.emit(`${lThen}:`);
                this.visit(node.thenBranch);
                
                if (node.elseBranch) {
                    const lElseEnd = this.newLabel();
                    this.emit(`goto ${lElseEnd}`);
                    this.emit(`${lEnd}:`);
                    this.visit(node.elseBranch);
                    this.emit(`${lElseEnd}:`);
                } else {
                    this.emit(`${lEnd}:`);
                }
                return null;

            case 'WhileStmt':
                const lStart = this.newLabel();
                const lBody = this.newLabel();
                const lExit = this.newLabel();

                this.emit(`${lStart}:`);
                const wCond = this.visit(node.condition);
                this.emit(`if ${wCond} goto ${lBody}`);
                this.emit(`goto ${lExit}`);
                
                this.emit(`${lBody}:`);
                this.visit(node.body);
                this.emit(`goto ${lStart}`);
                
                this.emit(`${lExit}:`);
                return null;

            case 'Block':
                node.statements.forEach(s => this.visit(s));
                return null;

            default:
                return null;
        }
    }
}

function generateTAC(ast) {
    const generator = new TACGenerator();
    return generator.generate(ast);
}

module.exports = { generateTAC };
