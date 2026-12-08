const queue = require("./queue");

const executor= {
    context: {}, // variable: {prop, key, value}
    // mock for now
    saveToScope: function (value, prop) {
        if(this.context.hasOwnProperty(value)){
            // for now vars are global; easy to manage
            throw {"message": "can not redeclare variable"};
        }
        this.context[value] = {
            prop: prop,
            key: value,
            value: undefined
        };
        // console.log(`saveToScope: ${value} with ${prop}`);
    },
    assignVariable: function (key, value) {
        if(this.context.hasOwnProperty(key)){
            this.context[key].value = value;
            // console.log(`assignVariable: ${key} with ${value}`);
        } else {
            throw {"message": "can not assign undeclared variables"};
        }
    },
    getVariable: function (key) {
        if(this.context.hasOwnProperty(key)) {
            return this.context[key];
        }
        throw {"message": "variable not found"};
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
        // BinExpr := Expr + Expr | Expr - Expr | Expr / Expr | Expr * Expr | Expr % Expr
        const op = queue.peek_queue().value;
        queue.eatOrErr(op);
        const rhs = this.consumeExpr();

        // supposes all expressions are not of strings
        if(op === "+") {
            return lhs + rhs;
        } else if(op === "-") {
            return lhs - rhs;
        } else if(op === "*") {
            return lhs * rhs;
        } else if(op === "/") {
            return lhs / rhs;
        } else if(op === "%") {
            return lhs % rhs;
        } else {
            throw {"message": "binary: unexpected operator"};
        }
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
        } else if(pkVl.type === "identifier") {
            // this must be a variable
            queue.eatOrErr(pkVl.value);
            lhs = this.getVariable(pkVl.value).value;
        } else if(pkVl.type === "number") {
            queue.eatOrErr(pkVl.value);
            lhs = Number(pkVl.value);
        } else {
            throw {"message": "unexpected operator"};
        }

        // we have the lhs here
        const nextToken = queue.peek_queue();
        const binOps = ["+", "-", "*", "/", "%"];

        if (nextToken && binOps.includes(nextToken.value)) {
            return this.consumeBinExpr(lhs);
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
    consumeProgram: function () {
        // P -> Statements
        while(queue.peek_queue()) {
            this.consumeStatement();
        }
    },
    execute: function (tokens) {
        queue.init(tokens);
        this.consumeProgram();
        console.log(this.context);
    }
}

module.exports = executor;