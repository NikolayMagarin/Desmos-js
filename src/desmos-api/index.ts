import { buildGraph } from './builder/buildGraph';
import { declareVariable } from './define';
import { binaryExpression } from './expression/binary';
import { unaryExpression } from './expression/unary';
import { callExpression } from './expression/call';
import { conditionalExpression } from './expression/condition';
import { propertyExpression } from './expression/property';
import { functionExpression } from './expression/function';
import { arrayIndexExpression } from './expression/arrayindex';
import { accessVariable } from './variable';
import { withScope } from './builder/scoping';

export const desmos = {
  define: declareVariable,
  variable: accessVariable,
  call: callExpression,
  operator: binaryExpression,
  unary: unaryExpression,
  condition: conditionalExpression,
  property: propertyExpression,
  function: functionExpression,
  index: arrayIndexExpression,
  loop: () => {}, // "for" lists. Обрати внимание, что в for будут объявления переменных. Там будет localScope или типа того, как в функциях (но тщательно перепроверь, как работает localScope, я уже не помню). Причем в for можно объявить несколько переменных. Причем одна из переменных может быть параметрической (0 < t < 1)
  math: {
    sin() {},
    cos() {},
  },
  scoped: withScope,
};

let ran = false;
process.on('beforeExit', (code) => {
  if (ran) return;
  ran = true;

  const graph = buildGraph();

  process.stdout.write(JSON.stringify(graph) || '');
});
