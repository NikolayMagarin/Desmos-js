import { isAccessorSymbol, valueSymbol } from './accessor';

export type AccessorType = 'number' | 'point';

export interface AccessorValue {
  parts: (number | string)[];
  variables: string[];
  additionalParams?: AdditionalParams;
}

export interface AdditionalParams {
  functionArgumentNames?: string[];
}

export interface Accessor {
  [isAccessorSymbol]: true;
  [valueSymbol]: AccessorValue;
}

export type PrimitiveNumber = number;
export type PrimitivePoint = {
  x: AccessorOrPrimitive;
  y: AccessorOrPrimitive;
};
export type PrimitiveArray = Array<AccessorOrPrimitive>;
export type PrimitiveBoolean = boolean;
export type PrimitiveValue =
  | PrimitiveNumber
  | PrimitivePoint
  | PrimitiveArray
  | PrimitiveBoolean
  | null;

export type AccessorOrPrimitive = Accessor | PrimitiveValue;
