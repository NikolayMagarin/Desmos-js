import { createAccessorWithValue } from './accessor';
import { combineExpressions } from './combineExpressions';
import { parseValue } from './parse';
import { Accessor, AccessorOrPrimitive } from './types';

export function conditionalExpression(
  condition: AccessorOrPrimitive,
  consequent: AccessorOrPrimitive,
  alternate: AccessorOrPrimitive,
): Accessor {
  const conditionValue = parseValue(condition);
  const consequentValue = parseValue(consequent);
  const alternateValue = parseValue(alternate);

  return createAccessorWithValue(
    combineExpressions(
      '\\left\\{',
      [conditionValue, consequentValue, alternateValue],
      '\\right\\}',
      ['=1:', ','],
    ),
  );
}
