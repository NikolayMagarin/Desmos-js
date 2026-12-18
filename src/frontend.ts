import { Identifier, parseAndWalk, walk } from 'oxc-walker';
import { printSync } from 'oxc-codegen';
import {
  Argument,
  ArrowFunctionExpression,
  BinaryExpression,
  BindingIdentifier,
  CallExpression,
  ConditionalExpression,
  Expression,
  ExpressionStatement,
  IdentifierReference,
  LogicalExpression,
  MemberExpression,
  Node,
  StaticMemberExpression,
  UnaryExpression,
  VariableDeclaration,
  VariableDeclarator,
} from '@oxc-project/types';

type DesmosApiCallMethodName =
  | 'define'
  | 'statement'
  | 'variable'
  | 'operator'
  | 'unary'
  | 'condition'
  | 'call'
  | 'function'
  | 'property'
  | 'index';
const DESMOS_API_PROVIDER_NAME = 'desmos';
// const DESMOS_API_PROVIDER_NAME = '__desmos';
// const DESMOS_API_PROVIDER_NAME = '__dm';

const DESMOS_IDENTIFIER_NAME_PREFIX = '$';

const DESMOS_API_CALL_METHOD_NAME_ALIAS: Record<
  DesmosApiCallMethodName,
  string
> = {
  define: 'df',
  statement: 'st',
  variable: 'vr',
  unary: 'un',
  operator: 'op',
  condition: 'if',
  call: 'cl',
  function: 'fn',
  property: 'pr',
  index: 'ix',
};

export function compile(source: string, filename: string = 'index.ts') {
  const { program, containsDesmos } = markNodesContainingDesmos(
    source,
    filename,
  );

  // console.log(JSON.stringify(program, null, 2));

  walk(program, {
    enter(node, parent, ctx) {
      if (!containsDesmos.has(node)) {
        return;
      }

      /*
      console.log(
        node.type.padEnd(32, ' '),
        source.substring(node.start, node.end).padEnd(32),
        containsDesmos.has(node),
      );
      */

      switch (node.type) {
        case 'VariableDeclaration':
          if (!isDesmosDeclaration(node)) break;
          this.replace(replaceDesmosDeclaration(node));
          break;

        case 'Identifier':
          if (
            (parent?.type === 'MemberExpression' && ctx.key === 'property') ||
            (parent?.type === 'ArrowFunctionExpression' && ctx.key === 'params')
          ) {
            break;
          }
          this.replace(replaceDesmosVariable(node));
          break;

        case 'BinaryExpression':
        case 'LogicalExpression':
          if (node.operator !== 'in' && node.operator !== 'instanceof') {
            this.replace(
              replaceDesmosBinaryExpression(
                node,
                parent?.type === 'ParenthesizedExpression' &&
                  ctx.key === 'expression',
              ),
            );
          }
          break;

        case 'UnaryExpression':
          if (
            node.operator !== 'delete' &&
            node.operator !== 'typeof' &&
            node.operator !== 'void'
          ) {
            this.replace(
              replaceDesmosUnaryExpression(
                node,
                parent?.type === 'ParenthesizedExpression' &&
                  ctx.key === 'expression',
              ),
            );
          }
          break;

        case 'ConditionalExpression':
          this.replace(replaceDesmosConditionalExpression(node));
          break;

        case 'ExpressionStatement':
          if (isDesmosStatementExpression(node.expression, containsDesmos)) {
            this.replace(replaceDesmosExpressionStatement(node));
          }
          break;

        case 'CallExpression':
          if (
            isDesmosFunctionCall(node) ||
            (containsDesmos.has(node.callee) &&
              isDesmosMemberCallExpression(node))
          ) {
            this.replace(replaceDesmosCallExpression(node));
          }
          break;

        case 'ArrowFunctionExpression':
          if (isDesmosFunctionInitialization(node)) {
            this.replace(replaceDesmosFunctionInitialization(node));
          }
          break;

        case 'MemberExpression':
          if (
            containsDesmos.has(node.object) &&
            isDesmosMemberExpression(node)
          ) {
            this.replace(replaceDesmosMemberExpression(node));
          } else if (isDesmosArrayIndexExpression(node)) {
            this.replace(replaceDesmosArrayIndexExpression(node));
          }
          break;

        case 'AccessorProperty':
        case 'ArrayExpression':
        case 'ArrayPattern':
        case 'AssignmentExpression':
        case 'AssignmentPattern':
        case 'AwaitExpression':
        case 'BlockStatement':
        case 'BreakStatement':
        case 'CatchClause':
        case 'ChainExpression':
        case 'ClassBody':
        case 'ClassDeclaration':
        case 'ClassExpression':
        case 'ContinueStatement':
        case 'DebuggerStatement':
        case 'Decorator':
        case 'DoWhileStatement':
        case 'EmptyStatement':
        case 'ExportAllDeclaration':
        case 'ExportDefaultDeclaration':
        case 'ExportNamedDeclaration':
        case 'ExportSpecifier':
        case 'ForInStatement':
        case 'ForOfStatement':
        case 'ForStatement':
        case 'FunctionDeclaration':
        case 'FunctionExpression':
        case 'Hashbang':
        case 'IfStatement':
        case 'ImportAttribute':
        case 'ImportDeclaration':
        case 'ImportDefaultSpecifier':
        case 'ImportExpression':
        case 'ImportNamespaceSpecifier':
        case 'ImportSpecifier':
        case 'JSXAttribute':
        case 'JSXClosingElement':
        case 'JSXClosingFragment':
        case 'JSXElement':
        case 'JSXEmptyExpression':
        case 'JSXExpressionContainer':
        case 'JSXFragment':
        case 'JSXIdentifier':
        case 'JSXMemberExpression':
        case 'JSXNamespacedName':
        case 'JSXOpeningElement':
        case 'JSXOpeningFragment':
        case 'JSXSpreadAttribute':
        case 'JSXSpreadChild':
        case 'JSXText':
        case 'LabeledStatement':
        case 'Literal':
        case 'MetaProperty':
        case 'MethodDefinition':
        case 'NewExpression':
        case 'ObjectExpression':
        case 'ObjectPattern':
        case 'ParenthesizedExpression':
        case 'PrivateIdentifier':
        case 'Program':
        case 'Property':
        case 'PropertyDefinition':
        case 'RestElement':
        case 'ReturnStatement':
        case 'SequenceExpression':
        case 'SpreadElement':
        case 'StaticBlock':
        case 'Super':
        case 'SwitchCase':
        case 'SwitchStatement':
        case 'TSAbstractAccessorProperty':
        case 'TSAbstractMethodDefinition':
        case 'TSAbstractPropertyDefinition':
        case 'TSAnyKeyword':
        case 'TSArrayType':
        case 'TSAsExpression':
        case 'TSBigIntKeyword':
        case 'TSBooleanKeyword':
        case 'TSCallSignatureDeclaration':
        case 'TSClassImplements':
        case 'TSConditionalType':
        case 'TSConstructSignatureDeclaration':
        case 'TSConstructorType':
        case 'TSDeclareFunction':
        case 'TSEmptyBodyFunctionExpression':
        case 'TSEnumBody':
        case 'TSEnumDeclaration':
        case 'TSEnumMember':
        case 'TSExportAssignment':
        case 'TSExternalModuleReference':
        case 'TSFunctionType':
        case 'TSImportEqualsDeclaration':
        case 'TSImportType':
        case 'TSIndexSignature':
        case 'TSIndexedAccessType':
        case 'TSInferType':
        case 'TSInstantiationExpression':
        case 'TSInterfaceBody':
        case 'TSInterfaceDeclaration':
        case 'TSInterfaceHeritage':
        case 'TSIntersectionType':
        case 'TSIntrinsicKeyword':
        case 'TSJSDocNonNullableType':
        case 'TSJSDocNullableType':
        case 'TSJSDocUnknownType':
        case 'TSLiteralType':
        case 'TSMappedType':
        case 'TSMethodSignature':
        case 'TSModuleBlock':
        case 'TSModuleDeclaration':
        case 'TSNamedTupleMember':
        case 'TSNamespaceExportDeclaration':
        case 'TSNeverKeyword':
        case 'TSNonNullExpression':
        case 'TSNullKeyword':
        case 'TSNumberKeyword':
        case 'TSObjectKeyword':
        case 'TSOptionalType':
        case 'TSParameterProperty':
        case 'TSParenthesizedType':
        case 'TSPropertySignature':
        case 'TSQualifiedName':
        case 'TSRestType':
        case 'TSSatisfiesExpression':
        case 'TSStringKeyword':
        case 'TSSymbolKeyword':
        case 'TSTemplateLiteralType':
        case 'TSThisType':
        case 'TSTupleType':
        case 'TSTypeAliasDeclaration':
        case 'TSTypeAnnotation':
        case 'TSTypeAssertion':
        case 'TSTypeLiteral':
        case 'TSTypeOperator':
        case 'TSTypeParameter':
        case 'TSTypeParameterDeclaration':
        case 'TSTypeParameterInstantiation':
        case 'TSTypePredicate':
        case 'TSTypeQuery':
        case 'TSTypeReference':
        case 'TSUndefinedKeyword':
        case 'TSUnionType':
        case 'TSUnknownKeyword':
        case 'TSVoidKeyword':
        case 'TaggedTemplateExpression':
        case 'TemplateElement':
        case 'TemplateLiteral':
        case 'ThisExpression':
        case 'ThrowStatement':
        case 'TryStatement':
        case 'UpdateExpression':
        case 'V8IntrinsicExpression':
        case 'VariableDeclarator':
        case 'WhileStatement':
        case 'WithStatement':
        case 'YieldExpression':
          break;
        default:
          break;
      }
    },
  });

  const { code } = printSync(program, { ts: filename.endsWith('.ts') });

  return code;
}

function isDesmosName(name: string) {
  return name.startsWith(DESMOS_IDENTIFIER_NAME_PREFIX);
}

function markNodesContainingDesmos(source: string, filename: string) {
  const containsDesmos = new Set<Node>();
  const stack: Node[] = [];

  const { program } = parseAndWalk(source, filename, {
    enter(node) {
      stack.push(node);

      if (node.type === 'Identifier' && isDesmosName(node.name)) {
        containsDesmos.add(node);
        for (let i = stack.length - 2; i > 0; i--) {
          const ancestor = stack[i];
          if (!containsDesmos.has(ancestor)) {
            containsDesmos.add(ancestor);
          } else {
            break;
          }
        }
      }
    },

    leave() {
      stack.pop();
    },
  });

  return { containsDesmos, program };
}

interface DesmosVariableDeclarator extends VariableDeclarator {
  id: BindingIdentifier;
}

interface DesmosVariableDeclaration extends VariableDeclaration {
  declarations: [DesmosVariableDeclarator];
  kind: 'const';
}

function isDesmosDeclaration(
  declaration: VariableDeclaration,
): declaration is DesmosVariableDeclaration {
  if (declaration.declarations.length === 0) {
    return false;
  }

  const desmosDeclarators = declaration.declarations.filter((declarator) => {
    if (declarator.id.type === 'Identifier') {
      return isDesmosName(declarator.id.name);
    } else {
      // "ArrayPattern" | "AssignmentPattern" | "ObjectPattern"

      // ignore complex declarations for now
      return false;
    }
  });

  if (desmosDeclarators.length > 1) {
    // only single declarations per line for now
    throw new Error('Only single desmos declarations are supported');
  }

  if (desmosDeclarators.length === declaration.declarations.length) {
    if (declaration.kind === 'const') {
      return true;
    }
    // Ignore not 'const' declarations
    return false;
  } else if (desmosDeclarators.length > 0) {
    // only desmos declarations per line for now
    throw new Error('Mixing javascript declarations and desmos declarations');
  }

  return false;
}

function replaceDesmosDeclaration(node: DesmosVariableDeclaration) {
  const varName = node.declarations[0].id.name.slice(1);
  if (node.declarations[0].init === null) {
    throw new Error('Empty init');
  }

  const value = node.declarations[0].init;

  const desmosDefinitionNode: ExpressionStatement = {
    type: 'ExpressionStatement',
    expression: createDesmosApiCall('define', [
      {
        type: 'Literal',
        value: varName,
        raw: `"${varName}"`,
        start: 0,
        end: 0,
      },
      value,
    ]),
    directive: null,
    start: 0,
    end: 0,
  };

  return desmosDefinitionNode;
}

function replaceDesmosVariable(node: Identifier) {
  const varName = node.name.slice(1);
  const desmosDefinitionNode = createDesmosApiCall('variable', [
    {
      type: 'Literal',
      value: varName,
      raw: `"${varName}"`,
      start: 0,
      end: 0,
    },
  ]);

  return desmosDefinitionNode;
}

function replaceDesmosBinaryExpression(
  node: BinaryExpression | LogicalExpression,
  parenthesized: boolean = false,
) {
  const params: Argument[] = [
    {
      type: 'Literal',
      value: node.operator,
      raw: `"${node.operator}"`,
      start: 0,
      end: 0,
    },
    node.left,
    node.right,
  ];
  if (parenthesized) {
    params.push({
      type: 'Literal',
      value: true,
      raw: 'true',
      start: 0,
      end: 0,
    });
  }
  return createDesmosApiCall('operator', params);
}

function replaceDesmosUnaryExpression(
  node: UnaryExpression,
  parenthesized: boolean = false,
) {
  const params: Argument[] = [
    {
      type: 'Literal',
      value: node.operator,
      raw: `"${node.operator}"`,
      start: 0,
      end: 0,
    },
    node.argument,
  ];
  if (parenthesized) {
    params.push({
      type: 'Literal',
      value: true,
      raw: 'true',
      start: 0,
      end: 0,
    });
  }
  return createDesmosApiCall('unary', params);
}

function replaceDesmosConditionalExpression(node: ConditionalExpression) {
  return createDesmosApiCall('condition', [
    node.test,
    node.consequent,
    node.alternate,
  ]);
}

function replaceDesmosExpressionStatement(
  node: ExpressionStatement,
): ExpressionStatement {
  return {
    type: 'ExpressionStatement',
    expression: createDesmosApiCall('statement', [node.expression]),
    directive: null,
    start: 0,
    end: 0,
  };
}

const DESMOS_STATEMENT_ONLY_METHODS = new Set([
  'define',
  'statement',
  'scoped',
  'action',
  'loop',
]);

function isDesmosStatementExpression(
  expression: Expression,
  containsDesmos: Set<Node>,
): boolean {
  switch (expression.type) {
    case 'Identifier':
      return isDesmosName(expression.name);
    case 'BinaryExpression':
    case 'LogicalExpression':
    case 'UnaryExpression':
    case 'ConditionalExpression':
    case 'MemberExpression':
    case 'ChainExpression':
    case 'ArrayExpression':
    case 'ObjectExpression':
    case 'ParenthesizedExpression':
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSNonNullExpression':
      return true;
    case 'CallExpression':
      return isDesmosValueCallExpression(expression, containsDesmos);
    default:
      return false;
  }
}

function isDesmosValueCallExpression(
  node: CallExpression,
  containsDesmos: Set<Node>,
): boolean {
  if (isDesmosFunctionCall(node)) {
    return true;
  }

  if (!isDesmosMemberCallExpression(node)) {
    return false;
  }

  const callee = node.callee;

  if (isDesmosApiCall(callee)) {
    return !DESMOS_STATEMENT_ONLY_METHODS.has(callee.property.name);
  }

  return containsDesmos.has(callee);
}

function isDesmosApiCall(node: DesmosMemberExpression): boolean {
  let object: Expression | null = node.object;
  while (object && object.type === 'MemberExpression') {
    object = object.object as Expression;
  }
  if (
    object?.type === 'ParenthesizedExpression' ||
    object?.type === 'ChainExpression'
  ) {
    object = object.expression as Expression;
  }
  return object?.type === 'Identifier' && object.name === DESMOS_API_PROVIDER_NAME;
}

function isDesmosFunctionCall(
  node: CallExpression,
): node is CallExpression & { callee: IdentifierReference } {
  return node.callee.type === 'Identifier' && isDesmosName(node.callee.name);
}

function replaceDesmosCallExpression(
  node: CallExpression & {
    callee: IdentifierReference | DesmosMemberExpression;
  },
) {
  return createDesmosApiCall('call', [node.callee, ...node.arguments]);
}

interface DesmosFunctionInitialization extends ArrowFunctionExpression {
  body: Expression;
  expression: true;
  params: Identifier[];
}

function isDesmosFunctionInitialization(
  node: ArrowFunctionExpression,
): node is DesmosFunctionInitialization {
  return (
    node.body.type !== 'BlockStatement' &&
    node.expression &&
    node.params.every((p) => p.type === 'Identifier' && isDesmosName(p.name))
  );
}

function replaceDesmosFunctionInitialization(
  node: DesmosFunctionInitialization,
) {
  const params: Argument[] = node.params.map((p) => {
    const paramName = p.name.slice(1);
    return {
      type: 'Literal',
      value: paramName,
      raw: `"${paramName}"`,
      start: 0,
      end: 0,
    };
  });
  return createDesmosApiCall('function', [node.body, ...params]);
}

type DesmosMemberExpression = StaticMemberExpression;

function isDesmosMemberExpression(
  node: MemberExpression,
): node is DesmosMemberExpression {
  return (
    !node.optional && node.property.type === 'Identifier' && !node.computed
  );
}

function isDesmosMemberCallExpression(
  node: CallExpression,
): node is CallExpression & { callee: DesmosMemberExpression } {
  return (
    node.callee.type === 'MemberExpression' &&
    isDesmosMemberExpression(node.callee)
  );
}

function replaceDesmosMemberExpression(node: DesmosMemberExpression) {
  const propertyName = node.property.name;
  return createDesmosApiCall('property', [
    {
      type: 'Literal',
      value: propertyName,
      raw: `"${propertyName}"`,
      start: 0,
      end: 0,
    },
    node.object,
  ]);
}

function isDesmosArrayIndexExpression(node: MemberExpression) {
  return node.computed;
}

function replaceDesmosArrayIndexExpression(
  node: MemberExpression & { computed: true },
) {
  return createDesmosApiCall('index', [node.property, node.object]);
}

function createDesmosApiCall(
  methodName: DesmosApiCallMethodName,
  args: CallExpression['arguments'],
) {
  const node: CallExpression = {
    type: 'CallExpression',
    callee: {
      type: 'MemberExpression',
      object: {
        type: 'Identifier',
        decorators: [],
        name: DESMOS_API_PROVIDER_NAME,
        optional: false,
        typeAnnotation: null,
        start: 0,
        end: 0,
      },
      property: {
        type: 'Identifier',
        decorators: [],
        // name: DESMOS_API_CALL_METHOD_NAME_ALIAS[methodName],
        name: methodName,
        optional: false,
        typeAnnotation: null,
        start: 0,
        end: 0,
      },
      optional: false,
      computed: false,
      start: 0,
      end: 0,
    },
    typeArguments: null,
    arguments: args,
    optional: false,
    start: 0,
    end: 0,
  };

  return node;
}
