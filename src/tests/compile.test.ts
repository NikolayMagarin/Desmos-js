import { test, describe, expect } from 'bun:test';
import { compile as compileFrontend } from '../frontend';
import { compile as compileBackend } from '../backend';
import path from 'node:path';
import testcases from './tests.json';
import { CompilerOptions } from '../shared/compilerOptions';

describe('compiles', async () => {
  const filepath = './input.js';
  const filename = path.basename(filepath);

  const compilerOptions: CompilerOptions = { randomSeed: '123' };

  testcases.forEach(([label, inputSource, expectGraph]) => {
    test(label, async () => {
      inputSource = compileFrontend(inputSource, filename);
      const graph = await compileBackend(
        inputSource,
        filepath,
        compilerOptions,
      );

      expect(graph?.toString()).toBe(expectGraph);
    });
  });
});
