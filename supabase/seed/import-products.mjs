import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const dataPath = resolve(
  args.find((arg) => arg !== "--dry-run") ??
    fileURLToPath(new URL("./products.json", import.meta.url)),
);

if (args.filter((arg) => arg !== "--dry-run").length > 1) {
  throw new Error("Provide at most one JSON file path.");
}

const products = JSON.parse(await readFile(dataPath, "utf8"));
const dataSources = [
  "Open Beauty Facts (ODbL)",
  "Makeup API",
  "Official brand/manufacturer",
  "Skinsort",
  "Incidecoder",
  "Manually added",
];

function validateProducts(value) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("Product JSON must be a non-empty array.");
  }

  const ids = new Set();
  return value.map((product, index) => {
    const row = index + 1;
    for (const field of [
      "id",
      "legacyCode",
      "brand",
      "name",
      "category",
      "tier",
      "routineStep",
      "dataSource",
    ]) {
      if (typeof product[field] !== "string" || !product[field].trim()) {
        throw new Error(`Product at row ${row} has an invalid ${field}.`);
      }
    }
    if (typeof product.ingredientsRaw !== "string") {
      throw new Error(`Product at row ${row} has an invalid ingredientsRaw.`);
    }
    if (
      product.sourceNotes !== undefined &&
      typeof product.sourceNotes !== "string"
    ) {
      throw new Error(`Product at row ${row} has an invalid sourceNotes.`);
    }
    if (!dataSources.includes(product.dataSource)) {
      throw new Error(`Product at row ${row} has an unsupported dataSource.`);
    }
    if (
      product.ingredientsSource !== undefined &&
      !dataSources.includes(product.ingredientsSource)
    ) {
      throw new Error(
        `Product at row ${row} has an unsupported ingredientsSource.`,
      );
    }

    if (!["skincare", "makeup"].includes(product.category)) {
      throw new Error(`Product at row ${row} has an unsupported category.`);
    }
    if (!["drugstore", "high-end"].includes(product.tier)) {
      throw new Error(`Product at row ${row} has an unsupported tier.`);
    }
    if (
      product.paoMonths !== null &&
      (!Number.isInteger(product.paoMonths) || product.paoMonths < 0)
    ) {
      throw new Error(`Product at row ${row} has an invalid paoMonths.`);
    }
    if (ids.has(product.id)) {
      throw new Error(`Duplicate product id: ${product.id}`);
    }
    ids.add(product.id);

    return {
      id: product.id,
      legacy_code: product.legacyCode,
      brand: product.brand,
      name: product.name,
      category: product.category,
      tier: product.tier,
      routine_step: product.routineStep,
      pao_months: product.paoMonths,
      ingredients_raw: product.ingredientsRaw,
      data_source: product.dataSource,
      ingredients_source: product.ingredientsSource ?? product.dataSource,
      source_notes: product.sourceNotes?.trim() || null,
    };
  });
}

const rows = validateProducts(products);

if (dryRun) {
  console.log(
    `Validated ${rows.length} products from ${dataPath}; no database changes made.`,
  );
} else {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error(
      "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before importing products.",
    );
  }

  const supabase = createClient(url, serviceRoleKey);
  const batchSize = 100;
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    const batch = rows.slice(offset, offset + batchSize);
    const { error } = await supabase
      .from("products")
      .upsert(batch, { onConflict: "id" });

    if (error) {
      throw new Error(
        `Failed to import products ${offset + 1}-${offset + batch.length}: ${error.message}`,
      );
    }
    console.log(
      `Upserted ${offset + 1}-${offset + batch.length} of ${rows.length} products.`,
    );
  }
}
