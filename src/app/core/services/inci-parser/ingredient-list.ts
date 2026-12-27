const ZERO_WIDTH_CHARACTERS = /[\u00ad\u200b-\u200d\u2060\ufeff]/g;

/**
 * Separators between ingredients: commas and semicolons outside brackets,
 * except commas inside numbers such as "1,2-hexanediol" or "0,5%".
 */
const INGREDIENT_SEPARATOR =
  /(?:;|,(?!(?<=\d,)(?:\d+(?:,\d+)*-[a-z]|\d+\s*%)))(?![^()]*\))/;

/** Brackets that belong to a chemical name, such as "bis(tripeptide-1)". */
const NAME_BRACKETS = /\b(poly|bis|tri|tris|tetrakis) ?\(([^()]*)\)/g;

export interface Ingredient {
  name: string;
  /** Names given in brackets, such as "water" in "Aqua (Water)". */
  bracketed: string[];
  /** Whether the label has a Colour Index number, which marks a pigment. */
  isColorant: boolean;
}

/** Splits a raw ingredient list into cleaned ingredients, in label order. */
export function readIngredients(
  ingredientsRaw: string | null | undefined,
): Ingredient[] {
  if (!ingredientsRaw?.trim()) return [];

  return ingredientsRaw
    .replace(ZERO_WIDTH_CHARACTERS, "")
    .toLowerCase()
    .replace(/\bc\.?i\.? ?(?=\d{5}\b)/g, "ci ")
    .split(INGREDIENT_SEPARATOR)
    .map((label) => readLabel(label))
    .filter(({ name }) => /[a-z]{2,}/.test(name));
}

function readLabel(label: string): Ingredient {
  const bracketed: string[] = [];
  let name = label.replace(NAME_BRACKETS, "$1<$2>");
  while (/\([^()]*\)/.test(name)) {
    name = name.replace(/\(([^()]*)\)/g, (_match, content: string) => {
      bracketed.push(...content.split(/[,;/]/).map((part) => clean(part)));
      return " ";
    });
  }
  return {
    name: clean(name),
    bracketed: bracketed.filter(Boolean),
    isColorant: /\bci \d{5}\b/.test(label),
  };
}

function clean(text: string): string {
  const name = text
    .replace(/[()]/g, " ")
    .replace(/</g, "(")
    .replace(/>/g, ")")
    .replace(/\b\d+(?:[.,]\d+)?\s*%/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(
      /^(?:and |(?:may contain|(?:(?:in)?active )?ingredients?)\s*:\s*)/,
      "",
    )
    .replace(/[.*]+$/, "")
    .trim();
  return name === "alcohol denat" ? "alcohol denat." : name;
}
