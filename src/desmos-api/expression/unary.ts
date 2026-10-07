import { ParseError } from '../builder/erorrs';
import { createAccessorWithValue } from './accessor';
import { parseValue } from './parse';
import { Accessor, AccessorOrPrimitive } from './types';

export type OperatorName = '+' | '-' | '!' | '~';

export function unaryExpression(
  operator: OperatorName,
  argument: AccessorOrPrimitive,
  parenthesized: boolean = false,
): Accessor {
  const argValue = parseValue(argument);

  let prefix = '';
  let postfix = '';

  if (parenthesized) {
    prefix += '\\left(';
    postfix += '\\right)';
  }

  switch (operator) {
    case '+':
    case '-':
      prefix += operator;
      break;

    case '!':
      prefix += '\\left\\{';
      postfix = '=0,0\\right\\}' + postfix;
      break;

    case '~':
    default:
      throw new ParseError('Unsupported operator: ' + operator);
  }

  const parts = [prefix, ...argValue.parts, postfix];
  const variables = [...argValue.variables];

  return createAccessorWithValue({ parts, variables });
}
