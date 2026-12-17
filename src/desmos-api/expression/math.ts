import { ParseError } from '../builder/erorrs';
import { createAccessorWithValue, isAccessor, valueSymbol } from './accessor';
import {
  combineExpressions,
  combineTwoExpressions,
} from './combineExpressions';
import { parseValue } from './parse';
import { Accessor, AccessorOrPrimitive, AccessorValue } from './types';

// prettier-ignore
export const functionNames = [
  'sin','cos','tan','csc','sec','cot','asin','acos','atan','acsc','asec','acot','mean','median','min','max','quartile',
  'quantile','stdev','stdevp','var','varp','mad','cov','covp','corr','spearman','stats','count','total','repeat','join','sort',
  'shuffle','unique','histogram','dotplot','boxplot','normaldist','tdist','poissondist','binomialdist','uniformdist',
  'pdf','cdf','inversecdf','random','ttest','tscore','ittest','exp','ln','log','logn',
  /* производная*/'deriv',/* интеграл */'int',/*суммирование*/'sum',/*произведение*/'prod',
  'sinh','cosh','tanh','csch','sech','coth','rgb','hsv','tone','lcm','gcd','mod','ceil','floor','round','sign','nthroot','nPr',
  'real','imag','conj','arg','modulus',
  'midpoint','distance','polygon',
] as const;

export type FunctionName = (typeof functionNames)[number];

// TODO: manually specify signature for every function
export type FunctionCollector = Record<
  FunctionName,
  (...values: AccessorOrPrimitive[]) => Accessor
>;

export const math = {} as FunctionCollector;

functionNames.forEach((functionName) => {
  math[functionName] = function (...args) {
    return handleFunction(functionName, args);
  };
});

// prettier-ignore
const asIsFunctionNames: Set<FunctionName> = new Set(
  ['sin','cos','tan','csc','sec','cot','min','max','exp','ln','log','sinh','cosh','tanh','coth','gcd','arg']
);
// prettier-ignore
const invertFunctionNames: Set<FunctionName> = new Set(['asin','acos','atan','acsc','asec','acot']);

function handleFunction(
  functionName: FunctionName,
  args: AccessorOrPrimitive[],
): Accessor {
  const argValues = args.map(parseValue);

  if (asIsFunctionNames.has(functionName)) {
    return handleDefault(argValues, functionName, `\\${functionName}`);
  } else if (invertFunctionNames.has(functionName)) {
    return handleDefault(
      argValues,
      functionName,
      `\\${functionName.slice(1)}^{-1}`,
    );
  }

  switch (functionName) {
    case 'deriv':
    case 'int':
    case 'sum':
    case 'prod':
      return handleCumulative(argValues, functionName);
    case 'logn':
      return handleLogn(argValues);
    case 'nthroot':
      return handleNthroot(argValues);
    case 'modulus':
      return handleDefault(argValues, 'modulus', '', true);
    default:
      return handleDefault(
        argValues,
        functionName,
        `\\operatorname{${functionName}}`,
      );
  }
}

function handleLogn(argsValues: AccessorValue[]) {
  if (argsValues.length !== 2) {
    throw new ParseError(
      `Function "logn": Expected 2 arguments, but got ${argsValues.length}`,
    );
  }

  return createAccessorWithValue(
    combineTwoExpressions(
      '\\log_{',
      argsValues[0],
      '}\\left(',
      argsValues[1],
      '\\right)',
    ),
  );
}

function handleNthroot(argsValues: AccessorValue[]) {
  if (argsValues.length !== 2) {
    throw new ParseError(
      `Function "nthroot": Expected 2 arguments, but got ${argsValues.length}`,
    );
  }

  return createAccessorWithValue(
    combineTwoExpressions('\\sqrt[', argsValues[0], ']{', argsValues[1], '}'),
  );
}

function handleDefault(
  argsValues: AccessorValue[],
  functionName: string,
  functionLatex: string,
  modulusBrackets: boolean = false,
) {
  // TODO: specify argument quantity for every function (max and min quantity)
  if (argsValues.length === 0) {
    throw new ParseError(
      `Function "${functionName}": Expected at least 1 argument, but got ${argsValues.length}`,
    );
  }

  let prefix = '';
  let postfix = '';

  if (modulusBrackets) {
    prefix = '\\left|';
    postfix = '\\right|';
  } else {
    prefix = `${functionLatex}\\left(`;
    postfix = '\\right)';
  }

  return createAccessorWithValue(
    combineExpressions(prefix, argsValues, postfix, ','),
  );
}

// TODO: implement
function handleCumulative(
  argsValues: AccessorValue[],
  functionName: 'int' | 'deriv' | 'sum' | 'prod',
) {
  // Тут вроде ничего особенного на самом деле. Добавить имя переменной для локального скоупа, и не забыть всегда заключать в скобки аргумент int, deriv, sum и prod

  // d/dx (или int, sum, prod), но аргументом является функция (FunctionAccessor), либо примитив функции (Например `(x) => x.plus(1)`)
  // Если это функция то нужно написать d/dx(f(x)), a если примитив функции, то d/dx(вставить сюда примитив, если аргумент один и его имя "x")

  // для всех функций на вход поступает функция как для производной так и для интеграла, суммы и произведения

  // для int, prod и sum есть нижний и верхний индекс
  // для prod и sum нижний индекс является присваиванием типа n=1

  return createAccessorWithValue({
    parts: [],
    variables: [],
  });
}
