import { factorySpace } from "micromark-factory-space";
import { markdownLineEnding, markdownSpace } from "micromark-util-character";
import { codes, constants, types } from "micromark-util-symbol";
import type {
  Construct,
  Effects,
  Exiter,
  Extension,
  State,
  TokenizeContext,
  Tokenizer,
} from "micromark-util-types";
import type { Plugin } from "unified";

const tokenizeBlockQuoteStart: Tokenizer = function (
  this: TokenizeContext,
  effects: Effects,
  ok: State,
  nok: State,
): State {
  const start: State = (code) => {
    if (code === codes.greaterThan) {
      const state = this.containerState;

      if (!state) {
        return nok(code);
      }

      if (!state.open) {
        effects.enter(types.blockQuote, { _container: true });
        state.open = true;
      }

      effects.enter(types.blockQuotePrefix);
      effects.enter(types.blockQuoteMarker);
      effects.consume(code);
      effects.exit(types.blockQuoteMarker);
      return after;
    }

    return nok(code);
  };

  const after: State = (code) => {
    if (markdownSpace(code)) {
      effects.enter(types.blockQuotePrefixWhitespace);
      effects.consume(code);
      effects.exit(types.blockQuotePrefixWhitespace);
      effects.exit(types.blockQuotePrefix);
      return ok;
    }

    effects.exit(types.blockQuotePrefix);

    // Allow `>` on its own and nesting (`>>`)
    if (
      code === null ||
      markdownLineEnding(code) ||
      code === codes.greaterThan
    ) {
      return ok(code);
    }

    return nok(code);
  };

  return start;
};

const tokenizeBlockQuoteContinuation: Tokenizer = function (
  this: TokenizeContext,
  effects: Effects,
  ok: State,
  nok: State,
): State {
  const contBefore: State = (code) =>
    effects.attempt(strictBlockQuote, ok, nok)(code);

  const contStart: State = (code) => {
    if (markdownSpace(code)) {
      return factorySpace(
        effects,
        contBefore,
        types.linePrefix,
        this.parser.constructs.disable.null?.includes("codeIndented")
          ? undefined
          : constants.tabSize,
      )(code);
    }

    return contBefore(code);
  };

  return contStart;
};

const exitBlockQuote: Exiter = function (effects: Effects): undefined {
  effects.exit(types.blockQuote);
};

const strictBlockQuote: Construct = {
  continuation: { tokenize: tokenizeBlockQuoteContinuation },
  exit: exitBlockQuote,
  // Must differ from "blockQuote", which is disabled below
  name: "blockQuoteStrict",
  tokenize: tokenizeBlockQuoteStart,
};

/**
 * Micromark extension requiring whitespace after the block quote marker.
 */
export const micromarkStrictBlockQuote: Extension = {
  disable: { null: ["blockQuote"] },
  document: { [codes.greaterThan]: strictBlockQuote },
};

/**
 * Remark plugin to register the {@link micromarkStrictBlockQuote} extension
 */
export const remarkStrictBlockQuote: Plugin = function () {
  const data = this.data() as { micromarkExtensions?: Extension[] };
  const micromarkExtensions =
    data.micromarkExtensions ?? (data.micromarkExtensions = []);
  micromarkExtensions.push(micromarkStrictBlockQuote);
};
