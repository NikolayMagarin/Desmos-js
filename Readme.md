# Desmos-js

A compiler and JavaScript API for generating [Desmos](https://www.desmos.com/calculator) graphs from JavaScript/TypeScript code.

## How it works

The project has two stages: a **frontend** that rewrites ordinary JS/TS code into calls to the `desmos` API, and a **backend** that executes the rewritten code and builds a Desmos `state` JSON (graph) object.

```
source.js
   │  src/frontend.ts      rewrite $identifiers and their expressions into desmos.* calls
   ▼
out-source.js               (plain JS, imports the desmos API bundle)
   │  src/backend.ts       execute the bundle in a child bun process
   ▼
state JSON                  (Desmos graph, printed to stdout; saved to out-graph.json by bin.ts)
```

### Project structure

| Path | Purpose |
| --- | --- |
| `src/bin.ts` | CLI entry point: compiles a JS/TS file with both the frontend and backend and writes `out-<file>` and `out-graph.json` next to it. |
| `src/frontend.ts` | AST walker (oxc) that finds `$`-prefixed (desmos) declarations/expressions and rewrites them to calls like `desmos.define(...)`, `desmos.operator(...)`, etc. |
| `src/backend.ts` | Spawns a child bun process to execute the compiled file and returns the graph JSON printed by the API bundle. |
| `src/desmos-api/index.ts` | Public `desmos` API object. Registers a `beforeExit` hook that prints the built graph to stdout. |
| `src/desmos-api/define.ts` | Variable declarations (`define`) and unnamed statements (`declareStatement`). |
| `src/desmos-api/expression/` | Building blocks for LaTeX values: `accessor.ts` (accessor wrapper), `parse.ts` (primitives → values), `combineExpressions.ts` (concatenate values), `binary.ts`, `unary.ts`, `condition.ts`, `function.ts`, `call.ts`, `property.ts`, `arrayindex.ts`, `math.ts` (built-in Desmos functions). |
| `src/desmos-api/builder/` | Graph builder: `builderState.ts` (global state), `scoping.ts` (scopes and variable ids), `buildGraph.ts` (renders parsed expressions to Desmos state), `types.ts` (Desmos state/expression types), `erorrs.ts` (`ParseError`, `CompileError`). |
| `src/shared/compilerOptions.ts` | CLI/compiler options (currently `--seed <randomSeed>`). |
| `src/tests/` | `compile.test.ts` end-to-end tests driven by `tests.json`. |
| `examples/` | Example scripts. |

### Key concepts

- **Accessor / AccessorValue.** Every value produced by the API is an `Accessor` (`src/desmos-api/expression/types.ts`). Internally an `AccessorValue` is `{ parts, variables }`: `parts` is a list of raw LaTeX fragments and indices into `variables`, which hold *names* of user variables. Names are resolved to unique Desmos names only in `buildGraph.ts` (e.g. variable `a` gets a unique name like `i_{3}`), which prevents collisions between scopes.
- **Scopes.** Each variable gets an integer id per scope (`scoping.ts`). Lookups fall back through parent scopes. `desmos.scoped(() => { ... })` opens a nested scope.
- **Functions.** A function value carries `additionalParams.functionArgumentNames`; `define` creates a local scope with those argument names so the body can reference them.
- **Frontend rewriting.** Only expressions that contain a `$`-prefixed identifier are touched (`markNodesContainingDesmos`). `$a` becomes `desmos.variable("a")`, `const $a = ...` becomes `desmos.define("a", ...)`, binary/unary/conditional/call/member/index expressions become the corresponding `desmos.*` calls.

## Build & commands

Requires [Bun](https://bun.sh/).

```sh
bun install

# build the API bundle used by compiled scripts
npm run api-bundle        # -> dist/desmos-api-bundle.js

# compile a script
bun src/bin.ts examples/test/main.js   # writes out-main.js and out-graph.json

# run tests
bun test
```

Compiler options are passed as flags to the API bundle / backend, e.g. `--seed 123` to make the `randomSeed` deterministic.

## User documentation

Write normal JavaScript/TypeScript, but prefix Desmos variables, functions and expressions with `$`. Everything else is ordinary JS and does not affect the graph.

To execute the result, import the API bundle in your script:

```js
import { desmos } from '../../dist/desmos-api-bundle.js';
```

When the script finishes, the graph JSON is printed to stdout.

### Variables

```js
const $a = 5;            // number
const $b = $a + 3;       // expression using another variable
const $p = { x: 1, y: 2 }; // point
const $arr = [1, 2, 3];  // list
const $n = null;         // undefined value (NaN in Desmos)
const $t = true;         // 1
const $f = false;        // 0
```

Each `const $name = ...` declaration creates an expression in the Desmos expression list. Declaring the same name twice in the same scope is a compile error.

### Unnamed expressions

A standalone expression statement containing a Desmos value creates an unnamed expression (`desmos.statement`):

```js
$x ** 2 + $y ** 2 == 1;  // equation
$x > $y;                 // inequality
```

Statement-only calls such as `desmos.scoped(() => { ... })` are not wrapped.

### Operators

Supported binary operators (`binary.ts`):

| JS operator | Desmos rendering |
| --- | --- |
| `+`, `-` | `+`, `-` |
| `*` | `\cdot` |
| `/` | fraction |
| `**` | power |
| `%` | `\operatorname{mod}(a,b)` |
| `<`, `>`, `<=`, `>=` | piecewise comparisons |
| `==`, `===`, `!=`, `!==` | equality/inequality indicators |
| `&&`, `\|\|` | boolean emulation via piecewise expressions |

Unary operators: `+`, `-`, `!` (not equal to zero). Bitwise/logical operators (`&`, `|`, `^`, `>>`, `<<`, `>>>`, `~`, `??`) are currently unsupported and throw a parse error.

```js
const $a = 13;
const $b = 7;
const $test = [$a + $b, $a - $b, $a * $b, $a / $b, $a ** $b, $a % $b];
```

### Conditional expressions

```js
const $d = $b ? $c : $a;    // piecewise {b=1: c, a}
```

### Functions

Arrow functions with `$`-prefixed parameters and an expression body create Desmos functions:

```js
const $f = ($x) => $x ** 2;   // f(x) = x^2
const $g = ($x, $y) => $x * $x + $y;
const $v = $f(3);             // call: f(3)
```

The body is not required to use the parameters (`const $k = ($x) => 1;` works). Parameters get their own local scope; duplicate names inside the same scope are errors. Functions can call each other and themselves (recursive functions are supported by Desmos).

### Calling and members

- `$f(args...)` calls a Desmos function.
- `$arr.length`, `$p.x`, `$p.y`, `$arr.join` and similar member accesses become `.length`, `.x`, `.y`, `.\operatorname{join}`.
- Method calls such as `$a.join($b)` become `a\operatorname{join}(b)`.
- `$arr[$i]` (computed member access) becomes list/matrix indexing `arr[i]`.

```js
const $q = { x: 1, y: 2 };
const $x = $q.x;
const $len = $arr.length;
const $v = $arr[$i];
```

### Built-in math functions

Use `desmos.math.<name>(...)`. Available names are listed in `functionNames` in `src/desmos-api/expression/math.ts`:

- Trigonometry: `sin`, `cos`, `tan`, `csc`, `sec`, `cot`, `asin`, `acos`, `atan`, `acsc`, `asec`, `acot`
- Hyperbolic: `sinh`, `cosh`, `tanh`, `csch`, `sech`, `coth`
- Exponential/log: `exp`, `ln`, `log`, `logn`, `nthroot`
- Rounding/sign/number theory: `ceil`, `floor`, `round`, `sign`, `mod`, `gcd`, `lcm`, `nPr`
- Complex: `real`, `imag`, `conj`, `arg`, `modulus`
- Statistics: `mean`, `median`, `min`, `max`, `quartile`, `quantile`, `stdev`, `stdevp`, `var`, `varp`, `mad`, `cov`, `covp`, `corr`, `spearman`, `stats`, `count`, `total`, `ttest`, `tscore`, `ittest`
- Lists/data: `repeat`, `join`, `sort`, `shuffle`, `unique`, `histogram`, `dotplot`, `boxplot`, `random`
- Distributions: `normaldist`, `tdist`, `poissondist`, `binomialdist`, `uniformdist`, `pdf`, `cdf`, `inversecdf`
- Geometry: `midpoint`, `distance`, `polygon`
- Colors: `rgb`, `hsv`, `tone`
- Calculus/aggregation: `deriv`, `int`, `sum`, `prod` (not implemented yet — currently produce an empty expression)

```js
const $k = desmos.math.sin($e);
```

> Note: only functions in `asIsFunctionNames`, `invertFunctionNames`, `handleLogn`, `handleNthroot`, `modulus` and `handleCumulative` get custom LaTeX. The rest are rendered as `\operatorname{name}(...)`, which is not correct for every Desmos built-in (e.g. colors or geometry) yet.

### Scopes

`desmos.scoped(() => { ... })` creates a nested scope in which variables may shadow outer ones. Variables declared inside a scope are still independent expressions in the graph:

```js
const $a = 1;

desmos.scoped(() => {
  const $a = 2;         // separate variable (own unique id)
  const $f = ($x) => $x * $a;
});

const $r = $a + 1;
```

### Unimplemented / planned API

`desmos.action`, `desmos.loop` are no-ops. See `TODO.md` for the full roadmap.

## Known limitations

- Only `const` declarations are transformed; `let`/`var` and mixed JS/Desmos declarations in one statement are not supported.
- Only single declarations per statement and expression-bodied arrow functions are supported.
- No support for folders, text, tables, images, sliders, styles, graph settings, ticker, `for` loops or actions yet.
- Errors are thrown as `ParseError`/`CompileError` and terminate the process; they do not reference source lines.
