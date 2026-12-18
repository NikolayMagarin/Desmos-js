import { buildGraph } from './builder/buildGraph';
import { declareStatement, declareVariable } from './define';
import { binaryExpression } from './expression/binary';
import { unaryExpression } from './expression/unary';
import { callExpression } from './expression/call';
import { conditionalExpression } from './expression/condition';
import { propertyExpression } from './expression/property';
import { functionExpression } from './expression/function';
import { arrayIndexExpression } from './expression/arrayindex';
import { accessVariable } from './variable';
import { withScope } from './builder/scoping';
import { math } from './expression/math';

export const desmos = {
  define: declareVariable,
  statement: declareStatement,
  variable: accessVariable,
  call: callExpression,
  operator: binaryExpression,
  unary: unaryExpression,
  condition: conditionalExpression,
  property: propertyExpression,
  function: functionExpression,
  index: arrayIndexExpression,
  loop: () => {},
  action: () => {},
  math: math,
  scoped: withScope,
};

let ran = false;
process.on('beforeExit', (code) => {
  if (ran) return;
  ran = true;

  const graph = buildGraph();

  process.stdout.write(JSON.stringify(graph) || '');
});
