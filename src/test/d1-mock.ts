/**
 * Minimal D1 mock for integration tests: records every prepared statement
 * and its bound params, and answers with canned rows via a handler.
 */
export type QueryResult = { results?: unknown[]; first?: unknown };

export function createDbMock(handler: (sql: string, params: unknown[]) => QueryResult = () => ({})) {
  const calls: { sql: string; params: unknown[] }[] = [];

  const statement = (sql: string) => {
    const execute = (params: unknown[]) => {
      calls.push({ sql, params });
      const result = handler(sql, params);
      return {
        all: async () => ({ results: result.results ?? [] }),
        first: async () => result.first ?? null,
        run: async () => ({ success: true }),
      };
    };
    return {
      bind: (...params: unknown[]) => execute(params),
      all: async () => execute([]).all(),
      first: async () => execute([]).first(),
    };
  };

  return {
    db: { prepare: statement } as unknown as D1Database,
    calls,
  };
}
