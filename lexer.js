// my simple lexer
const lexer = {
    KEYWORDS: ["decl", "var", "const", "true", "false","null"],
    isValidNumber: function (token) {
    if (typeof token === 'number') {
        return Number.isFinite(token);
    }
    if (typeof token !== 'string' || token.trim() === '') {
        return false;
    }
    return Number.isFinite(Number(token));
},
    isOperator: function (op) {
    return (["+", "-", "*", "/", "%", "\"", "\'", "=", ";", ":", "(", ")", "[", "]", "{", "}", ","].includes(op));
},
    isDualOperator: function (op, prevOp) {
    // assume that op is obv an operator
    let prevOpVal = prevOp["value"];
    return (this.isOperator(prevOpVal) && op === prevOpVal && (op === "-" || op === "+"));
},
    passesIdentifierRule: function (val) {
    return typeof val === 'string' && val.trim().length > 0 && !/^\d/.test(val.trim());
},
    detectTokenType: function (token) {
    // check if keyword
    if(this.KEYWORDS.includes(token)) {
        return this.KEYWORDS[this.KEYWORDS.findIndex((cc) => cc === token)];
    }

    // check if number
    if(this.isValidNumber(token)) {
        return "number";
    }

    // else identifier (should obey identifier rule)
    if(this.passesIdentifierRule(token)) {
        return "identifier";
    }

    // else unknown - might be used for string construction later
    return "unknown";
},
    tokenize: function (line) {
        let tokens = [];
        let tokenCurr = "";

        const pushToken = (tok, type) => {
            const detected_type = type ?? this.detectTokenType(tok);
            tokens.push({value: tok, type: detected_type});
        }

        const putAndCleanToken = () => {
            if(tokenCurr !== "") {
                pushToken(tokenCurr);
            }
            tokenCurr = "";
        }

        for (let i = 0; i < line.length; i++) {
            const char = line.charAt(i);

            if (this.isOperator(char)) {
                putAndCleanToken();
                // check if dual operator
                if(i !== 0 && this.isDualOperator(char, tokens[tokens.length - 1])) {
                    tokens[tokens.length - 1]["value"] += char;
                }
                else {
                    pushToken(char, "operator");
                }
            } else if(char === " ") {
                putAndCleanToken();
            }  else if(char === "\n" || char === "\r" || char === "\t") {
                putAndCleanToken();
            }
            else {
                // keyword, identifiers, strings here
                // form the data first, breaks at space
                tokenCurr += char;
            }
        }

        putAndCleanToken();
        return tokens;
    },
};

module.exports = lexer;