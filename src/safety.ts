import purify from "dompurify";
export const url = /^(https:\/\/[^\s]+|mailto:[^\s]+|tel:[+\d -]+)$/i;
purify.addHook("uponSanitizeAttribute", (_, a) => {
  if (a.attrName === "href" && !url.test(a.attrValue)) a.keepAttr = false;
  if (a.attrName === "style")
    a.attrValue = a.attrValue
      .split(";")
      .map((v) => v.trim())
      .filter((v) =>
        /^(text-align:\s*(left|center|right)|font-size:\s*(?:[89]|[12]\d|3[0-6])(?:px|pt)|color:\s*(?:#[\da-f]{6}|rgb\([\d, ]+\))|font-weight:\s*(?:bold|700)|font-style:\s*italic|text-decoration:\s*(?:underline|line-through))$/i.test(
          v,
        ),
      )
      .join(";");
});
export const clean = (s: string) =>
  purify.sanitize(s, {
    ALLOWED_TAGS: [
      "p",
      "br",
      "strong",
      "b",
      "i",
      "em",
      "u",
      "s",
      "a",
      "ol",
      "ul",
      "li",
      "span",
    ],
    ALLOWED_ATTR: ["style", "href"],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
