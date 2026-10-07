import path from 'path';
import {
  CompilerOptionName,
  CompilerOptions,
  optionNameToArg,
} from './shared/compilerOptions';

export async function compile(
  source: string,
  filepath: string,
  options: CompilerOptions = {},
) {
  const filename = path.basename(filepath);
  const fileDir = path.dirname(filepath);
  if (filename.endsWith('.ts')) {
    const transpiler = new Bun.Transpiler();
    source = await transpiler.transform(source);
  }

  const tmpFilepath = path.join(fileDir, `${Bun.randomUUIDv7()}-${filename}`);
  const tmpFile = Bun.file(tmpFilepath);

  let result;

  try {
    await tmpFile.write(source);

    const cmd = ['bun', tmpFilepath];

    for (const option in options) {
      if (typeof options[option as CompilerOptionName] === 'string')
        cmd.push(
          optionNameToArg.get(option as CompilerOptionName)!,
          options[option as CompilerOptionName]!,
        );
    }

    const { stdout, stderr, pid } = Bun.spawnSync({
      cmd: cmd,
    });

    // result = Bun.JSON5.parse(stdout.toString());
    // result = stdout.toString();
    result = stdout;

    console.error(stderr.toString());
  } catch (e) {
    console.error(e);
    return null;
  } finally {
    tmpFile.delete();
  }

  return result;
}
