import { AccessorValue } from './types';

export function combineTwoExpressions(
  prefix: string,
  leftExpression: AccessorValue,
  middle: string,
  rightExpression: AccessorValue,
  postfix: string,
): AccessorValue {
  const parts: (string | number)[] = [prefix];
  const variables: string[] = [];

  leftExpression.parts.forEach((part) => parts.push(part));
  parts.push(middle);
  rightExpression.parts.forEach((part) =>
    parts.push(
      typeof part === 'number' ? part + leftExpression.variables.length : part,
    ),
  );
  leftExpression.variables.forEach((variable) => variables.push(variable));
  rightExpression.variables.forEach((variable) => variables.push(variable));

  parts.push(postfix);

  return { parts, variables };
}

/**
 * @param repeatLastSeparator Defines the behavior if `separator.length < expressions.length - 1`. If `true` when last separator will be repeated for missing separators, overwise loop back to `separator[0]`
 */
export function combineExpressions(
  prefix: string | null,
  expressions: AccessorValue[],
  postfix: string | null,
  separator: string | string[],
  repeatLastSeparator: boolean = false,
) {
  const parts: (number | string)[] = [];
  const variables: string[] = [];

  if (prefix !== null) {
    parts.push(prefix);
  }

  if (!Array.isArray(separator)) {
    for (let i = 0; i < expressions.length - 1; i++) {
      appendValue(expressions[i], parts, variables);
      parts.push(separator);
    }
  } else if (repeatLastSeparator) {
    for (let i = 0; i < expressions.length - 1; i++) {
      appendValue(expressions[i], parts, variables);
      parts.push(separator[Math.min(i, separator.length - 1)]);
    }
  } else {
    for (let i = 0; i < expressions.length - 1; i++) {
      appendValue(expressions[i], parts, variables);
      parts.push(separator[i % separator.length]);
    }
  }

  appendValue(expressions[expressions.length - 1], parts, variables);

  if (postfix !== null) {
    parts.push(postfix);
  }

  return { parts, variables };
}

function appendValue(
  value: AccessorValue,
  partsToModify: (number | string)[],
  variablesToModify: string[],
) {
  value.parts.forEach((part) => {
    if (typeof part === 'number') {
      partsToModify.push(variablesToModify.length);
      variablesToModify.push(value.variables[part]);
    } else {
      partsToModify.push(part);
    }
  });
}
