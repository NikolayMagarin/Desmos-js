import { createAccessorWithValue } from './accessor';
import { combineExpressions } from './combineExpressions';
import { parseValue } from './parse';
import { AccessorOrPrimitive } from './types';

export function callExpression(
  callee: AccessorOrPrimitive,
  ...args: AccessorOrPrimitive[]
) {
  return createAccessorWithValue(
    combineExpressions(
      '',
      [parseValue(callee), ...args.map(parseValue)],
      '\\right)',
      ['\\left(', ','],
      true,
    ),
  );
}
