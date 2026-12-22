import { createClient, setting, type CookbookConnectionOptions } from "../_shared/config.js";
import { isDirectRun, runMain } from "../_shared/run-main.js";

export async function modelStatusRecipe(
  options: CookbookConnectionOptions & { probe?: boolean } = {},
): Promise<unknown> {
  const configured =
    options.probe === undefined ? setting("OPENCLAW_MODEL_STATUS_PROBE") : undefined;
  if (configured !== undefined && configured !== "0" && configured !== "1") {
    throw new Error("OPENCLAW_MODEL_STATUS_PROBE must be 0 or 1");
  }
  const oc = createClient(options);
  try {
    const probe = options.probe ?? configured === "1";
    return await oc.models.status({ probe });
  } finally {
    await oc.close();
  }
}

if (isDirectRun(import.meta.url)) {
  await runMain("model-status", () => modelStatusRecipe());
}
