declare module "csstree-validator" {
  export interface CssErrorLocation {
    source?: string;
    start: { offset: number; line: number; column: number };
    end: { offset: number; line: number; column: number };
  }

  export interface CssError {
    name: string;
    message: string;
    offset?: number;
    line?: number;
    column?: number;
    loc?: CssErrorLocation;
  }

  /** Validate a CSS string and return the list of syntax/value errors. */
  export function validate(css: string, filename?: string): CssError[];
}
