# Expressions in bs

number := (0-9)+
VarName := alphaNumericAndDoesnotStartWithNumber
VarProps := "const" | "var"

start := Program | null
Program := Statement*
Statement := VarDecl; | Expr;

VarDecl := "decl" varProps VarName = Expr

Expr := number | varName | UnExpr | BinExpr
UnExpr := ++Expr | --Expr  
BinExpr := Expr + Expr | Expr - Expr | Expr / Expr | Expr * Expr | Expr % Expr | (Expr) 

