// First version supports just expressions grammar in specs/expressions.md
// COPYRIGHT 2026-dec-8 @author svpz
// JUST REPL
const fs = require("fs");
const lexer = require("./lexer");
const executor = require("./executor");

function evaluate(line) {
    const tokens = lexer.tokenize(line);
    executor.execute(tokens);
}

// starts the execution here
function execute() {
    const filename = process.argv[2];
    if(!filename) {
        throw {"message": "please add filename"};
    }
    const source = fs.readFileSync(filename, "utf8");
    evaluate(source);
}

execute();