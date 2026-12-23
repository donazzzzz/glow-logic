import { readFile, writeFile } from 'node:fs/promises';
import ts from 'typescript';

const localEnvironmentPath = new URL(
  '../src/environments/environment.ts',
  import.meta.url,
);
const fallbackEnvironmentPath = new URL(
  '../src/environments/environment.development.ts',
  import.meta.url,
);

async function readEnvironment(path) {
  let source;
  try {
    source = await readFile(path, 'utf8');
  } catch {
    return {};
  }

  const file = ts.createSourceFile(
    path.pathname,
    source,
    ts.ScriptTarget.Latest,
    true,
  );

  for (const statement of file.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (
        !ts.isIdentifier(declaration.name) ||
        declaration.name.text !== 'environment' ||
        !declaration.initializer ||
        !ts.isObjectLiteralExpression(declaration.initializer)
      ) {
        continue;
      }

      const values = {};
      for (const property of declaration.initializer.properties) {
        if (
          !ts.isPropertyAssignment(property) ||
          !ts.isIdentifier(property.name) ||
          !ts.isStringLiteral(property.initializer)
        ) {
          continue;
        }
        values[property.name.text] = property.initializer.text;
      }
      return values;
    }
  }

  throw new Error(`Could not read the environment object from ${path.pathname}.`);
}

const [localEnvironment, fallbackEnvironment] = await Promise.all([
  readEnvironment(localEnvironmentPath),
  readEnvironment(fallbackEnvironmentPath),
]);

const supabaseUrl =
  process.env.SUPABASE_URL?.trim() ||
  localEnvironment.supabaseUrl ||
  fallbackEnvironment.supabaseUrl ||
  'https://your-project.supabase.co';
const supabaseAnonKey =
  process.env.SUPABASE_ANON_KEY?.trim() ||
  process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
  localEnvironment.supabaseAnonKey ||
  fallbackEnvironment.supabaseAnonKey ||
  'your-supabase-anon-key';
const configured =
  !supabaseUrl.includes('your-project') &&
  !supabaseAnonKey.includes('your-supabase');

for (const [file, production] of [
  ['environment.development.generated.ts', false],
  ['environment.production.generated.ts', true],
]) {
  const contents = `export const environment = {
  production: ${production},
  supabaseUrl: ${JSON.stringify(supabaseUrl)},
  supabaseAnonKey: ${JSON.stringify(supabaseAnonKey)}
};
`;
  await writeFile(new URL(`../src/environments/${file}`, import.meta.url), contents);
}

console.log(
  `Supabase environment files prepared (${configured ? 'configured' : 'placeholders'}).`,
);