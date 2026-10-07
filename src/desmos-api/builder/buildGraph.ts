import { CompileError } from './erorrs';
import { builderState } from './builderState';
import { getVariableIdRecursively } from './scoping';
import { Expression, State } from './types';
import { compilerOptions } from '../../shared/compilerOptions';

export function getShortVarName(variableId: number) {
  return `i_{${variableId}}`;
}

export function buildGraph(): State {
  const expressionList: Expression[] = [];

  if (builderState.currentScope.parentScope !== null) {
    throw new CompileError('The current scope was never closed');
  }

  builderState.expressions.general.forEach((expression, expressionId) => {
    let scope = expression.scope;
    let latexName = '';
    if (expression.name) {
      latexName = getShortVarName(
        getVariableIdRecursively(expression.scope, expression.name),
      );

      const params = expression.params;
      if (params.functionArgumentNames?.length && params.localScope) {
        // Если мы находимся внутри функции, то текущим скоупом становится локальный скоуп функции
        scope = params.localScope;
        latexName += `\\left(${params.functionArgumentNames
          .map((v) => getShortVarName(getVariableIdRecursively(scope, v)))
          .join(',')}\\right)`;
      }

      latexName += '=';
    }

    let latexValue;

    latexValue = expression.parts
      .map((part) => {
        if (typeof part == 'number') {
          return getShortVarName(
            getVariableIdRecursively(scope, expression.variables[part]),
          );
        } else {
          return part;
        }
      })
      .join('');

    expressionList.push({
      type: 'expression',
      id: expressionId.toString(),
      latex: latexName + latexValue,
    });
  });

  return {
    version: 11,
    randomSeed: compilerOptions.randomSeed || randomString(32),
    graph: {
      viewport: {
        xmin: -10,
        ymin: -10,
        xmax: 10,
        ymax: 10,
      },
      showGrid: true,
      showXAxis: true,
      showYAxis: true,
      xAxisNumbers: true,
      yAxisNumbers: true,
      polarNumbers: false,
      userLockedViewport: false,
      squareAxes: true,
    },
    expressions: {
      list: expressionList,
      ticker: undefined,
    },
    includeFunctionParametersInRandomSeed: true,
    doNotMigrateMovablePointStyle: true,
  };
}

function randomString(length: number) {
  let result = '';
  const characters = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const charactersLength = characters.length;
  let counter = 0;
  while (counter < length) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
    counter += 1;
  }
  return result;
}
