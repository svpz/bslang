// First version supports just expressions grammar in specs/expressions.md
// COPYRIGHT 2026-dec-8 @author svpz
// JUST REPL
const readline = require("readline");
const lexer = require("./lexer");
const executor = require("./executor");

function evaluate(line) {
    const tokens = lexer.tokenize(line);
    executor.execute(tokens);
}

// starts the execution here
function execute() {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    rl.question("REPL> ", (input) => {
        evaluate(input);
        rl.close();
    });
}

execute();