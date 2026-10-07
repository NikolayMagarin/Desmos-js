import { Accessor, AccessorValue } from './types';

export const isAccessorSymbol = Symbol('isAccessor');
export const valueSymbol = Symbol('value');
export const lastOperatorSymbol = Symbol('lastOperator');

export function createVariableAccessor(name: string): Accessor {
  return {
    [valueSymbol]: {
      parts: [0],
      variables: [name],
    },
    [isAccessorSymbol]: true,
  };
}

export function createAccessorWithValue(value: AccessorValue): Accessor {
  return {
    [valueSymbol]: value,
    [isAccessorSymbol]: true,
  };
}

export function isAccessor(obj: any): obj is Accessor {
  return (
    typeof obj === 'object' && obj !== null && obj[isAccessorSymbol] === true
  );
}
