import { createAccessorWithValue } from './accessor';
import { combineTwoExpressions } from './combineExpressions';
import { parseValue } from './parse';
import { AccessorOrPrimitive } from './types';

export function arrayIndexExpression(
  index: AccessorOrPrimitive,
  array: AccessorOrPrimitive,
) {
  return createAccessorWithValue(
    combineTwoExpressions(
      '',
      parseValue(array),
      '\\left[',
      parseValue(index),
      '\\right]',
    ),
  );
}
