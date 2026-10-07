import { CompileError } from './erorrs';
import { builderState } from './builderState';
import { Scope } from './types';

export function registerVariable(varName: string) {
  builderState.currentScope.variableId.set(
    varName,
    builderState.variableCounter,
  );
  builderState.variableCounter++;
}

export function openScope() {
  builderState.currentScope = {
    parentScope: builderState.currentScope,
    variableId: new Map(),
  };
}

export function closeScope() {
  if (builderState.currentScope.parentScope !== null) {
    builderState.currentScope = builderState.currentScope.parentScope;
  } else {
    // Нельзя закрыть корневой скоуп
    throw new CompileError('The root scope cannot be closed');
  }
}

export function withScope(expressions: () => void) {
  const scope = {
    parentScope: builderState.currentScope,
    variableId: new Map(),
  };
  builderState.currentScope = scope;

  expressions();

  builderState.currentScope = scope.parentScope;
}

export function getVariableIdRecursively(
  scope: Scope,
  varName: string,
): number {
  let curScope = scope;
  let result = curScope.variableId.get(varName);

  while (typeof result === 'undefined' && curScope.parentScope !== null) {
    curScope = curScope.parentScope;
    result = curScope.variableId.get(varName);
  }

  if (typeof result === 'undefined') {
    // Переменная не найдена
    throw new CompileError(`${varName} is not defined`);
  }

  return result;
}
