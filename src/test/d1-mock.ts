/**
 * Minimal D1 mock for integration tests: records every prepared statement
 * and its bound params, and answers with canned rows via a handler.
 */
export type QueryResult = { results?: unknown[]; first?: unknown };

type MockStatement = {
  __sql: string;
  __params: unknown[];
  bind: (...params: unknown[]) => MockStatement;
  all: () => Promise<{ results: unknown[] }>;
  first: () => Promise<unknown>;
  run: () => Promise<{ success: true }>;
};

export function createDbMock(
  handler: (sql: string, params: unknown[]) => QueryResult = () => ({})
) {
  const calls: { sql: string; params: unknown[] }[] = [];

  const record = (sql: string, params: unknown[]): QueryResult => {
    calls.push({ sql, params });
    return handler(sql, params);
  };

  const statement = (sql: string, params: unknown[]): MockStatement => ({
    __sql: sql,
    __params: params,
    bind: (...bound: unknown[]) => statement(sql, bound),
    all: async () => ({ results: record(sql, params).results ?? [] }),
    first: async () => record(sql, params).first ?? null,
    run: async () => {
      record(sql, params);
      return { success: true };
    },
  });

  return {
    db: {
      prepare: (sql: string) => statement(sql, []),
      batch: async (statements: MockStatement[]) =>
        statements.map((s) => ({
          results: record(s.__sql, s.__params).results ?? [],
          success: true,
        })),
    } as unknown as D1Database,
    calls,
  };
}
