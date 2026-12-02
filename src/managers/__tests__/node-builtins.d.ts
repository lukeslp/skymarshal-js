// Declarations for the Node built-in APIs used by these tests. Keep this subset
// local to the tests so the SDK does not require a Node types dependency.
declare module 'node:test' {
  type TestBody = () => void | Promise<void>;

  export function describe(name: string, body: TestBody): Promise<void>;
  export function it(name: string, body: TestBody): Promise<void>;
  export function beforeEach(body: TestBody): void;
}

declare module 'node:assert' {
  type AsyncAction = Promise<unknown> | (() => Promise<unknown>);
  type ErrorMatcher = RegExp | ((error: unknown) => boolean) | Readonly<Record<string, unknown>>;

  interface Assertions {
    strictEqual<T>(actual: unknown, expected: T, message?: string | Error): asserts actual is T;
    deepStrictEqual(actual: unknown, expected: unknown, message?: string | Error): void;
    ok(value: unknown, message?: string | Error): asserts value;
    rejects(action: AsyncAction, error?: ErrorMatcher, message?: string | Error): Promise<void>;
    doesNotReject(action: AsyncAction, message?: string | Error): Promise<void>;
  }

  const assert: Assertions;
  export default assert;
}

declare module 'node:assert/strict' {
  import assert from 'node:assert';
  export default assert;
}
