import { createAccessorWithValue } from './accessor';
import { parseValue } from './parse';
import { AccessorOrPrimitive } from './types';

export function functionExpression(
  body: AccessorOrPrimitive,
  ...argNames: string[]
) {
  const bodyValue = parseValue(body);

  return createAccessorWithValue({
    parts: [...bodyValue.parts],
    variables: [...bodyValue.variables],
    additionalParams: {
      functionArgumentNames: argNames,
    },
  });
}
