import { createAccessorWithValue } from './accessor';
import { parseValue } from './parse';
import { Accessor, AccessorOrPrimitive } from './types';

export function propertyExpression(
  properyName: string,
  object: AccessorOrPrimitive,
): Accessor {
  const objectValue = parseValue(object);

  return createAccessorWithValue({
    parts: [
      ...objectValue.parts,
      properyName === 'x' || properyName === 'y'
        ? `.${properyName}`
        : `.\\operatorname{${properyName}}`,
    ],
    variables: [...objectValue.variables],
  });
}
