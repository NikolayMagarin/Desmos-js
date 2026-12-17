import Bun from 'bun';
import { compile as compileFrontend } from './frontend';
import { compile as compileBackend } from './backend';
import { compilerOptions } from './shared/compilerOptions';
import path from 'path';

(async () => {
  const filepath = process.argv[2];
  const filename = path.basename(filepath);
  const dirname = path.dirname(filepath);

  let source = await Bun.file(filepath).text();

  source = compileFrontend(source, filename);

  Bun.file(path.join(dirname, 'out-' + filename)).write(source);

  const graph = await compileBackend(source, filepath, compilerOptions);

  if (graph) {
    Bun.file(path.join(dirname, 'out-graph.json')).write(graph);
  }
})();
