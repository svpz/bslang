# Expressions in bs

number := (0-9)+
VarName := alphaNumericAndDoesnotStartWithNumber
VarProps := "const" | "var"

start := Program | null
Program := Statement*
Statement := VarDecl;| VarAssmt; | Expr;

VarDecl := "decl" varProps VarName = Expr
VarAssmt := VarName = Expr

Expr := number | varName | UnExpr | BinExpr
UnExpr := ++Expr | --Expr  
BinExpr := Expr + Expr | Expr - Expr | Expr / Expr | Expr * Expr | Expr % Expr | (Expr) 

# Todo Support
1. block scope = {}
2. conditonals
```
if |age >= 18| = {
    io.print|"Adult"|;
}
else if |age >= 18| = {
    io.print|"Adult"|;
}
else = {
    io.print|"Minor"|;
}
```
3. loops
```
while |i <= 5| = {
    io.print|i|;
    i = i + 1;
}
```
4. func
```
decl func add|a,b| = {
    return a + b;
};
```