import { ParseError } from '../builder/erorrs';
import { createAccessorWithValue } from './accessor';
import { combineTwoExpressions } from './combineExpressions';
import { parseValue } from './parse';
import { Accessor, AccessorOrPrimitive } from './types';

// prettier-ignore
export type OperatorName = '!=' | '!==' | '%' | '&' | '&&' | '*' | '**' | '+' | '-' | '/' | '<' | '<<' | '<=' | '==' | '===' | '>' | '>=' | '>>' | '>>>' | '??' | '^' | '|' | '||';

export function binaryExpression(
  operator: OperatorName,
  left: AccessorOrPrimitive,
  right: AccessorOrPrimitive,
  parenthesized: boolean = false,
): Accessor {
  const leftValue = parseValue(left);
  const rightValue = parseValue(right);

  let prefix = '';
  let postfix = '';
  let middle = '';

  if (parenthesized) {
    prefix += '\\left(';
    postfix += '\\right)';
  }

  switch (operator) {
    case '+':
    case '-':
      middle = operator;
      break;

    case '*':
      middle = '\\cdot ';
      break;

    case '>':
    case '<':
      prefix += '\\left\\{';
      middle = operator;
      postfix = ',0\\right\\}' + postfix;
      break;

    case '<=':
      prefix += '\\left\\{';
      middle = '\\le ';
      postfix = ',0\\right\\}' + postfix;
      break;

    case '>=':
      prefix += '\\left\\{';
      middle = '\\ge ';
      postfix = ',0\\right\\}' + postfix;
      break;

    case '/':
      prefix += '\\frac{';
      middle = '}{';
      postfix = '}' + postfix;
      break;

    case '**':
      middle = '^{';
      postfix = '}' + postfix;
      break;

    case '%':
      prefix += '\\operatorname{mod}\\left(';
      middle += ',';
      postfix = '\\right)' + postfix;
      break;

    case '==':
    case '===':
      prefix += '\\left\\{';
      middle = '=';
      postfix = ',0\\right\\}' + postfix;
      break;

    case '!=':
    case '!==':
      prefix += '\\left\\{';
      middle = '=';
      postfix = ':0,1\\right\\}' + postfix;
      break;

    case '&&':
      prefix += '\\left\\{';
      middle = '+';
      postfix = '=2,0\\right\\}' + postfix;
      break;

    case '||':
      prefix += '\\left\\{';
      middle = '+';
      postfix = '>0,0\\right\\}' + postfix;
      break;

    case '&':
    case '|':
    case '^':
    case '??':
    case '>>>':
    case '>>':
    case '<<':
    default:
      throw new ParseError('Unsupported operator: ' + operator);
  }

  return createAccessorWithValue(
    combineTwoExpressions(prefix, leftValue, middle, rightValue, postfix),
  );
}
