import { parseValue } from './expression/parse';
import {
  Accessor,
  AccessorOrPrimitive,
  PrimitiveValue,
} from './expression/types';
import { builderState } from './builder/builderState';
import { closeScope, openScope, registerVariable } from './builder/scoping';
import { ParsedExpression, Scope } from './builder/types';
import { CompileError } from './builder/erorrs';

export function declareVariable(name: string, val: AccessorOrPrimitive) {
  if (builderState.currentScope.variableId.has(name)) {
    // Дублирование переменной в скоупе
    throw new CompileError(`Variable ${name} has already been defined`);
  } else {
    registerVariable(name);

    const { parts, variables, additionalParams } = parseValue(val);

    // Объявление локальных переменных для функций
    let localScope: Scope | undefined;
    if (additionalParams?.functionArgumentNames?.length) {
      openScope();

      additionalParams.functionArgumentNames.forEach((argName) =>
        registerVariable(argName),
      );

      localScope = builderState.currentScope;

      closeScope();
    }

    const expression: ParsedExpression = {
      scope: builderState.currentScope,
      name: name,
      parts: parts,
      variables: variables,
      params: { ...additionalParams, ...{ localScope } },
    };

    builderState.expressions.general.push(expression);
  }
}

export function declareStatement(expr: AccessorOrPrimitive, settings?: any) {
  const { parts, variables, additionalParams } = parseValue(expr);

  const expression: ParsedExpression = {
    scope: builderState.currentScope,
    name: null,
    parts: parts,
    variables: variables,
    params: { ...additionalParams },
  };

  builderState.expressions.general.push(expression);
}
