export interface CompilerOptions {
  randomSeed?: string;
}

export type CompilerOptionName = keyof CompilerOptions;

const argNameToOption = new Map<string, CompilerOptionName>(
  Object.entries({
    '--seed': 'randomSeed',
  }),
);

export const optionNameToArg = new Map(
  [...argNameToOption.entries()].map(([k, v]) => [v, k]),
);

export const compilerOptions: CompilerOptions = parseOptions();

function parseOptions(): CompilerOptions {
  const options: CompilerOptions = {};

  let optionName: CompilerOptionName | null = null;
  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg.startsWith('--')) {
      if (optionName) {
        options[optionName] = 'true';
        optionName = null;
      }

      optionName = argNameToOption.get(arg) || null;
    } else if (optionName) {
      options[optionName] = arg;
      optionName = null;
    }
  }

  if (optionName) {
    options[optionName] = 'true';
  }

  return options;
}
