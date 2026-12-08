import { Definition, Image, Root } from "mdast";
import { Plugin } from "unified";
import { SKIP, visit } from "unist-util-visit";

interface PluginOptions {
  proxyURL?: string;
}

/**
 * Remark plugin that proxies images using January
 *
 * Defaults to using https://proxy.stoatusercontent.com when no proxyURL is passed.
 */
export const remarkProxyImage: Plugin<[PluginOptions?], Root> = (
  options: PluginOptions = {},
) => {
  const { proxyURL = "https://proxy.stoatusercontent.com" } = options;

  const transform = (link: string, proxy: string) => {
    try {
      const url = URL.parse(link);
      if (!url) throw "Invalid URL";
      if (url.protocol !== "https:")
        throw `Not accepting protocol ${url.protocol}`;

      return `${proxy}/proxy?url=${encodeURIComponent(link)}`;
    } catch (error: unknown) {
      console.error(
        `[remark-proxy-image] Rejecting to proxy URL "${link}", reason: "${error}"`,
      );
      return null;
    }
  };

  return (tree) => {
    const definitions = new Map<string, Definition>();

    visit(tree, "definition", (node) => {
      const id = String(node.identifier).toUpperCase();
      if (!definitions.has(id)) {
        definitions.set(id, node);
      }
    });

    visit(tree, "image", (node) => {
      node.url = transform(node.url, proxyURL) ?? "";
    });

    visit(tree, "imageReference", (node, index, parent) => {
      const definition = definitions.get(String(node.identifier).toUpperCase());
      if (!definition || !parent || index === undefined) return;

      const image: Image = {
        type: "image",
        url: transform(definition.url, proxyURL) ?? "",
        ...(node.alt !== undefined ? { alt: node.alt } : {}),
        ...(definition.title !== undefined ? { title: definition.title } : {}),
        ...(node.position !== undefined ? { position: node.position } : {}),
        ...(node.data !== undefined ? { data: node.data } : {}),
      };

      parent.children[index] = image;
      return SKIP;
    });
  };
};
