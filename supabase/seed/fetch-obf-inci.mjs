import { readFile, rename, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const limitArg = args.find((arg) => arg.startsWith("--limit="));
const onlyArg = args.find((arg) => arg.startsWith("--only="));
const optionArgs = ["--dry-run", limitArg, onlyArg].filter(Boolean);
const dataPaths = args.filter((arg) => !optionArgs.includes(arg));
const defaultPath = fileURLToPath(new URL("./products.json", import.meta.url));
const dataPath = resolve(dataPaths[0] ?? defaultPath);
const limit = limitArg ? Number(limitArg.slice("--limit=".length)) : Infinity;
const only = onlyArg?.slice("--only=".length).trim();
const USER_AGENT =
  "GlowLogic-UACS-StudentProject/1.0 (Open Beauty Facts ingredient enrichment)";
const SOURCE = "Open Beauty Facts (ODbL)";
const REQUEST_DELAY_MS = 600;

if (dataPaths.length > 1) {
  throw new Error("Provide at most one JSON file path.");
}
if (!(limit > 0) || (!Number.isInteger(limit) && limit !== Infinity)) {
  throw new Error("--limit must be a positive integer.");
}

const sleep = (ms) =>
  new Promise((resolveSleep) => setTimeout(resolveSleep, ms));

function normalize(value = "") {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function brandMatches(productBrand, candidateBrands) {
  const expectedBrand = normalize(productBrand);
  return candidateBrands
    .split(",")
    .some((candidateBrand) => normalize(candidateBrand) === expectedBrand);
}

function nameSimilarity(productName, candidateName) {
  const productTokens = new Set(
    normalize(productName).split(" ").filter(Boolean),
  );
  const candidateTokens = new Set(
    normalize(candidateName).split(" ").filter(Boolean),
  );
  if (!productTokens.size || !candidateTokens.size) return 0;

  const sharedTokens = [...productTokens].filter((token) =>
    candidateTokens.has(token),
  ).length;
  return (
    sharedTokens / (productTokens.size + candidateTokens.size - sharedTokens)
  );
}

function searchQueries(brand, name) {
  const simplifiedName = name
    .replace(/\b\d+(?:[.,]\d+)?\s*%/g, " ")
    .replace(/\bSPF\s*\d+\+?/gi, " ")
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:ml|g|oz)\b/gi, " ");
  const usefulTokens = normalize(simplifiedName)
    .split(" ")
    .filter(
      (token) =>
        !["a", "an", "and", "for", "in", "of", "the", "to", "with"].includes(
          token,
        ),
    );
  const queries = [`${brand} ${name}`, usefulTokens.join(" ")];
  return [...new Set(queries.map((query) => query.trim()).filter(Boolean))];
}

async function lookupOpenBeautyFacts(brand, name) {
  if (/\b\d+(?:[.,]\d+)?\s*%?\s*\/\s*\d+(?:[.,]\d+)?\s*%?\b/.test(name)) {
    return {
      ingredients: "",
      reason: "product name lists multiple numeric variants",
    };
  }

  const normalizedBrand = normalize(brand);
  const foundByCode = new Map();

  for (const [queryIndex, query] of searchQueries(brand, name).entries()) {
    const url = new URL("https://world.openbeautyfacts.org/cgi/search.pl");
    url.search = new URLSearchParams({
      search_terms: query,
      search_simple: "1",
      action: "process",
      json: "1",
      page_size: "50",
    });

    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok)
      throw new Error(`Open Beauty Facts returned HTTP ${response.status}.`);

    const data = await response.json();
    for (const item of data.products ?? []) {
      if (!item.product_name) continue;

      const normalizedCandidateName = normalize(item.product_name);
      const embeddedBrandMatch = normalizedCandidateName.startsWith(
        `${normalizedBrand} `,
      );
      if (
        !(item.brands && brandMatches(brand, item.brands)) &&
        !embeddedBrandMatch
      ) {
        continue;
      }

      const comparableName = embeddedBrandMatch
        ? normalizedCandidateName.slice(normalizedBrand.length).trim()
        : item.product_name;
      const candidate = {
        name: item.product_name,
        ingredients: (
          item.ingredients_text_en ||
          item.ingredients_text ||
          ""
        ).trim(),
        score: nameSimilarity(name, comparableName),
        code: item.code,
      };
      if (candidate.ingredients && candidate.score >= 0.8) {
        foundByCode.set(candidate.code ?? candidate.name, candidate);
      }
    }

    if (queryIndex < searchQueries(brand, name).length - 1) {
      await sleep(REQUEST_DELAY_MS);
    }
  }

  const candidates = [...foundByCode.values()].sort(
    (left, right) => right.score - left.score,
  );

  if (!candidates.length)
    return { ingredients: "", reason: "no confident match" };
  if (
    candidates.length > 1 &&
    Math.abs(candidates[0].score - candidates[1].score) < 0.01
  ) {
    return { ingredients: "", reason: "ambiguous product-name match" };
  }

  return { ingredients: candidates[0].ingredients, code: candidates[0].code };
}

const products = JSON.parse(await readFile(dataPath, "utf8"));
if (!Array.isArray(products))
  throw new Error("Product JSON must contain an array.");
const alreadyPopulated = products.filter((product) =>
  product.ingredientsRaw?.trim(),
).length;

const productsToCheck = products
  .map((product, index) => ({ product, index }))
  .filter(
    ({ product }) =>
      !product.ingredientsRaw?.trim() &&
      (!only ||
        normalize(`${product.brand} ${product.name}`).includes(
          normalize(only),
        )),
  )
  .slice(0, limit);

let matched = 0;
let failed = 0;
for (let index = 0; index < productsToCheck.length; index++) {
  const { product, index: productIndex } = productsToCheck[index];
  const progress = `[${productIndex + 1}/${products.length}]`;

  try {
    const result = await lookupOpenBeautyFacts(product.brand, product.name);
    if (result.ingredients) {
      matched++;
      console.log(
        `${progress} ${dryRun ? "Would add" : "Found"}: ${product.brand} - ${product.name} (OBF ${result.code})`,
      );
      if (!dryRun) {
        product.ingredientsRaw = result.ingredients;
        product.dataSource = SOURCE;
      }
    } else {
      console.log(
        `${progress} Left blank: ${product.brand} - ${product.name} (${result.reason})`,
      );
    }
  } catch (error) {
    failed++;
    console.log(
      `${progress} Request failed (left blank): ${product.brand} - ${product.name} (${error.message})`,
    );
  }

  if (index < productsToCheck.length - 1) await sleep(REQUEST_DELAY_MS);
}

if (!dryRun && matched > 0) {
  const temporaryPath = `${dataPath}.tmp`;
  await writeFile(
    temporaryPath,
    `${JSON.stringify(products, null, 2)}\n`,
    "utf8",
  );
  await rename(temporaryPath, dataPath);
}

console.log(
  `\n${dryRun ? "Dry run" : "Done"}: ${matched} matched, ${failed} request failures, ${alreadyPopulated} already populated.`,
);
if (dryRun) console.log("No files were changed.");
