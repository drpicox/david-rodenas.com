import ts from "typescript";
import { describe, expect, it } from "vitest";
import { sourceFileOf } from "./sourceFileOf";

const kindOf = (statement: ts.Statement) => (ts.isImportDeclaration(statement) ? "import" : ts.isInterfaceDeclaration(statement) ? "interface" : ts.isVariableStatement(statement) ? "constant" : "something else");

describe("a file as the compiler reads it", () => {
  it("is read whole, types and all, into its statements in the order they are written", () => {
    const file = sourceFileOf('import type { A } from "./a";\nexport interface B { a: A }\nexport const c = 1;\n');
    expect(file.statements.map(kindOf)).toEqual(["import", "interface", "constant"]);
  });
});
