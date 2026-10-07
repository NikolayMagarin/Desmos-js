import { createVariableAccessor } from './expression/accessor';

export function accessVariable(name: string) {
  return createVariableAccessor(name);
}
