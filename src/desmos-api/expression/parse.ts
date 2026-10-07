import {
  AccessorValue,
  PrimitiveValue,
  PrimitiveArray,
  PrimitivePoint,
  AccessorOrPrimitive,
} from './types';
import { ParseError } from '../builder/erorrs';
import { isAccessor, valueSymbol } from './accessor';

export function parseValue(value: AccessorOrPrimitive): AccessorValue {
  if (isAccessor(value)) {
    return value[valueSymbol];
  } else {
    return primitiveToValue(value);
  }
}

export function primitiveToValue(primitive: PrimitiveValue): AccessorValue {
  // определить из вида примитива значение для аксессора

  if (primitive === null) {
    return convertNull();
  }

  if (typeof primitive === 'boolean') {
    return convertBoolean(primitive);
  }

  if (typeof primitive === 'number') {
    return convertNumber(primitive);
  }

  if (Array.isArray(primitive)) {
    return convertArray(primitive);
  }

  if (isPrimitivePoint(primitive)) {
    return convertPoint(primitive);
  }

  throw new ParseError(
    `Got unknown primitive: ${`${primitive as any}`.slice(0, 50)}`,
  );
}

export function convertNull(): AccessorValue {
  return { parts: ['\\frac{0}{0}'], variables: [] };
}

export function convertBoolean(primitive: boolean): AccessorValue {
  return { parts: [primitive ? '1' : '0'], variables: [] };
}

export function isPrimitivePoint(
  primitive: Exclude<PrimitiveValue, boolean | null>,
): primitive is PrimitivePoint {
  return (
    primitive !== null &&
    typeof primitive === 'object' &&
    primitive.hasOwnProperty('x') &&
    primitive.hasOwnProperty('y')
  );
}

// convert number to string avoiding using exponential notation
export function convertNumber(value: number): AccessorValue {
  const decimalsPart = value?.toString()?.split('.')?.[1] || '';
  const eDecimals = Number(decimalsPart?.split('e-')?.[1]) || 0;
  const countOfDecimals = decimalsPart.length + eDecimals;
  return { parts: [Number(value).toFixed(countOfDecimals)], variables: [] };
}

export function convertArray(value: PrimitiveArray): AccessorValue {
  const parts: (number | string)[] = ['\\left['];
  const variables: string[] = [];

  value.forEach((el) => {
    const val = isAccessor(el) ? el[valueSymbol] : primitiveToValue(el);

    val.parts.forEach((part) => {
      if (typeof part === 'number') {
        parts.push(variables.length);
        variables.push(val.variables[part]);
      } else {
        parts.push(part);
      }
    });
    parts.push(',');
  });

  if (parts[parts.length - 1] === ',') {
    parts.pop();
  }

  parts.push('\\right]');

  return { parts, variables };
}

export function convertPoint(value: PrimitivePoint): AccessorValue {
  const xVal = isAccessor(value.x)
    ? value.x[valueSymbol]
    : primitiveToValue(value.x as PrimitiveValue);
  const yVal = isAccessor(value.y)
    ? value.y[valueSymbol]
    : primitiveToValue(value.y as PrimitiveValue);

  return {
    parts: (['\\left('] as (string | number)[]).concat(
      xVal.parts,
      [','],
      yVal.parts.map((part) =>
        typeof part === 'number' ? part + xVal.variables.length : part,
      ),
      ['\\right)'],
    ),
    variables: xVal.variables.concat(yVal.variables),
  };
}
