declare module 'papaparse' {
  export interface ParseResult<T> {
    data: T[]
  }

  export interface ParseConfig<T> {
    header?: boolean
    skipEmptyLines?: boolean
    complete?: (results: ParseResult<T>) => void
    error?: (error: unknown) => void
  }

  export function parse<T>(input: Blob | string, config: ParseConfig<T>): ParseResult<T>
  export function parse<T>(input: Blob | string, config: ParseConfig<T> & { complete?: never }): ParseResult<T>
  export function unparse(data: unknown): string
  const Papa: {
    parse: typeof parse
    unparse: typeof unparse
  }
  export default Papa
}
