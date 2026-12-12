export function injectTreatmentBootstrap(
  html: string,
  data: Record<string, unknown>
): string {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  const bootstrap = `<script>window.__vivaciTreatmentBootstrap=${json};</script>`;
  return html.replace("</head>", `${bootstrap}\n</head>`);
}

export function injectJsonBootstrap(
  html: string,
  id: string,
  data: Record<string, unknown>
): string {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return html.replace("</head>", `<script id="${id}" type="application/json">${json}</script>\n</head>`);
}

export function injectSiteBootstrap(
  html: string,
  data: {
    locale: "sv" | "en";
    catalog: Record<string, unknown>;
    replacements: Array<[string, string]>;
    content: Record<string, unknown>;
  }
): string {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  const script = `<script id="vivaci-site-bootstrap" type="application/json">${json}</script>`;
  return html.replace("</head>", `${script}\n</head>`);
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function applyHtmlReplacements(
  html: string,
  pairs: Array<[string, string]>
): string {
  const replacements = new Map(
    pairs
      .filter(([source, translated]) => source && translated)
      .map(([source, translated]) => [escapeHtmlText(source), escapeHtmlText(translated)])
  );

  const translateText = (raw: string) => {
    const trimmed = raw.trim();
    const translated = replacements.get(trimmed);
    if (!translated) return raw;
    return raw.replace(trimmed, translated);
  };

  const protectedBlocks: string[] = [];
  let output = html.replace(
    /<(script|style|noscript)\b[\s\S]*?<\/\1>/gi,
    (block) => {
      const marker = `__VIVACI_PROTECTED_${protectedBlocks.length}__`;
      protectedBlocks.push(block);
      return marker;
    }
  );
  output = output.replace(/>([^<>]+)</g, (_match, text: string) => `>${translateText(text)}<`);
  output = output.replace(
    /\b(placeholder|aria-label|title)=(['"])(.*?)\2/gi,
    (match, name: string, quote: string, value: string) => {
      const translated = replacements.get(value);
      return translated ? `${name}=${quote}${translated}${quote}` : match;
    }
  );
  return output.replace(/__VIVACI_PROTECTED_(\d+)__/g, (_match, index: string) => {
    return protectedBlocks[Number(index)] ?? "";
  });
}
