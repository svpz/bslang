const queue = require("./queue");
const { createHash } = require('node:crypto');

function sha256(message) {
    return createHash('sha256').update(message).digest('hex');
}

const executor= {
    // variable: {prop, key, value: {dtype, value}}
    context: [new Map()],
    // mock for now
    saveToScope: function (name, prop) {
        const currentScope = this.context.at(-1);

        if (currentScope.has(name)) {
            throw new Error(`Variable '${name}' already declared`);
        }

        currentScope.set(name, {
            prop: prop,
            key: name,
            value: {
                dtype: undefined,
                value: undefined
            }
        });
    },
    assignVariable: function (name, value, dtype) {
        for (let i = this.context.length - 1; i >= 0; i--) {
            const scope = this.context[i];

            if (scope.has(name)) {
                const variable = scope.get(name);

                variable.value.dtype = dtype;
                variable.value.value = value;

                return;
            }
        }

        throw new Error(`Undefined variable '${name}'`);
    },
    getVariable: function (name) {
        // Search from the innermost scope outward
        for (let i = this.context.length - 1; i >= 0; i--) {
            if (this.context[i].has(name)) {
                return this.context[i].get(name);
            }
        }

        throw new Error(`Undefined variable '${name}'`);
    },
    enterScope: function () {
        this.context.push(new Map());
    },
    exitScope: function () {
        if (this.context.length > 1) {
            this.context.pop();
        }
    },

    // consumers
    consumeUnExpr: function () {
        // UnExpr := ++Expr | --Expr
        if(queue.peek_queue().value === "++") {
            queue.eatOrErr("++");
            const rhs = this.consumeExpr();
            return rhs + 1;
        }
        else if(queue.peek_queue().value === "--") {
            queue.eatOrErr("--");
            const rhs = this.consumeExpr();
            return rhs - 1;
        } else {
            // something wrong, I can feel that
            throw {"message": "Unary: unexpected value"};
        }
    },
    consumeParenExpr: function () {
        // ParenExpr := (Expr)
        queue.eatOrErr("(");
        const lhs = this.consumeExpr();
        queue.eatOrErr(")");
        return lhs;
    },
    consumeBinExpr: function (lhs) {
        // BinExpr := Expr + Expr | Expr - Expr | Expr / Expr | Expr * Expr | Expr % Expr | variable = Expr
        const op = queue.peek_queue().value;
        queue.eatOrErr(op);
        const rhs = this.consumeExpr();

        // supposes all expressions are not of strings
        if(op === "+") {
            return lhs.value + rhs;
        } else if(op === "-") {
            return lhs.value - rhs;
        } else if(op === "*") {
            return lhs.value * rhs;
        } else if(op === "/") {
            return lhs.value / rhs;
        } else if(op === "%") {
            return lhs.value % rhs;
        } else if(op === "=") {
            if(lhs.type === "identifier") {
                this.assignVariable(lhs.var_name, rhs);
            } else {
                throw {"message": "wtf!!! lhs can not be an exprn"};
            }
            return 1;
        }
        else {
            throw {"message": "binary: unexpected operator"};
        }
    },
    consumeStrExpr: function () {
        queue.eatOrErr("\"");
        let strBuilder = "";

        while(queue.peek_queue().value !== "\"") {
            strBuilder += queue.dequeue().value;
        }

        queue.eatOrErr("\"");
        return strBuilder;
    },
    consumeBoolExpr: function () {
        if(queue.peek_queue().value === "true") {
            queue.eatOrErr("true");
            return true;
        } else {
            queue.eatOrErr("false");
            return false;
        }
    },
    consumeNullExpr: function () {
        queue.eatOrErr("null");
        return null;
    },
    consumeArrayExpr: function () {
        queue.eatOrErr("[");
        let arr = [];
        while(queue.peek_queue().value !== "]") {
            // elem1, comma, elem2, comma
            let elem = this.consumeExpr();
            arr.push(elem);
            queue.eat(",");
        }

        queue.eatOrErr("]");
        return arr;
    },
    consumeSymbolExpr: function () {
        const mayBeKey = this.consumeExpr();
        return sha256(mayBeKey);
    },
    consumeMapExpr: function () {
        queue.eatOrErr("{");
        let mp = {};
        while(queue.peek_queue().value !== "}") {
            // key1: val1, key2: val2
            let key = this.consumeSymbolExpr();

            queue.eat(":");

            mp[key] = this.consumeExpr();

            queue.eat(",");
        }

        queue.eatOrErr("}");
        return mp;
    },
    consumeExpr: function () {
        // Expr := number | varName | UnExpr | BinExpr | ParenExpr
        const pkVl = queue.peek_queue();
        let lhs;

        if(pkVl.value === "++" || pkVl.value === "--") {
            lhs = this.consumeUnExpr();
        } else if(pkVl.value === "(") {
            lhs = this.consumeParenExpr();
        } else if(pkVl.value === "(") {
            lhs = this.consumeParenExpr();
        } else if(pkVl.value === "\"") {
            lhs = this.consumeStrExpr();
        } else if(pkVl.value === "[") {
            // array
            lhs = this.consumeArrayExpr();
        } else if(pkVl.value === "{") {
            // map
            lhs = this.consumeMapExpr();
        }
        else if(pkVl.type === "true" || pkVl.type === "false" || pkVl.type === "null") {
            // decl var isActive = true;
            // decl var result = null;
            if(pkVl.value === "true" || pkVl.value === "false") {
                lhs = this.consumeBoolExpr();
            } else if(pkVl.value === "null") {
                lhs = this.consumeNullExpr();
            }
        }
        else if(pkVl.type === "identifier") {
            // this must be a variable
            queue.eatOrErr(pkVl.value);
            lhs = this.getVariable(pkVl.value).value;
        } else if(pkVl.type === "number") {
            queue.eatOrErr(pkVl.value);
            lhs = Number(pkVl.value);
        } else {
            throw {"message": "unexpected operator " + pkVl.type};
        }

        // we have the lhs here
        const nextToken = queue.peek_queue();
        const binOps = ["+", "-", "*", "/", "%", "="];

        if (nextToken && binOps.includes(nextToken.value)) {
            return this.consumeBinExpr({value: lhs, var_name: pkVl.value, type: pkVl.type});
        }

        return lhs;
    },
    consumeVarProps: function () {
        if(queue.peek_queue().value === "const") {
            queue.eatOrErr("const");
            return "const";
        }
        else {
            // it's a var
            queue.eat(["var"]);
            return "var";
        }
    },
    consumeVarDecl: function () {
        // VarDecl := "decl" varProps VarName = Expr
        const varProps = this.consumeVarProps();
        const varNameInst = queue.peek_queue();

        if(varNameInst.type !== "identifier") {
            throw {"message": "varNameInst error " + varNameInst.type};
        }

        this.saveToScope(varNameInst.value, varProps);
        queue.eatOrErr(varNameInst.value);

        if(queue.peek_queue().value === "=") {
            // there is also a initialization here
            queue.eatOrErr("=");
            const exprVal = this.consumeExpr();
            this.assignVariable(varNameInst.value, exprVal);
        }
    },
    consumeDecl: function () {
        // VarDecl := "decl" varProps VarName = Expr
        queue.eatOrErr("decl");
        this.consumeVarDecl();
    },
    consumeSemicolon: function () {
        queue.eatOrErr(";");
    },
    consumeStatement: function () {
        // Statement := VarDecl; | Expr;
        if(queue.peek_queue().value === 'decl') {
            // this is a declaration
            this.consumeDecl();
        } else {
            this.consumeExpr();
        }
        this.consumeSemicolon();
    },
    consumeScope: function () {
        queue.eatOrErr("{");
        this.enterScope();
        while(queue.peek_queue().value !== "}") {
            this.consumeStatement();
        }
        console.log(this.context);
        this.exitScope();
        queue.eatOrErr("}");
    },
    consumeProgram: function () {
        // P -> Statements | Scope
        while(queue.peek_queue()) {
            if(queue.peek_queue().value === "{") {
                this.consumeScope();
            }
            else {
                this.consumeStatement();
            }
        }
    },
    execute: function (tokens) {
        queue.init(tokens);
        this.consumeProgram();
        console.log(this.context);
    }
}

module.exports = executor;