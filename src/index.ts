import { loadConfig } from "./config.js";
import { fetchAllFeeds } from "./fetch.js";

const config = await loadConfig(process.env.CONFIG_PATH ?? "config.yaml");
const articles = await fetchAllFeeds(config);
for (const a of articles) {
  console.log(`${a.publishedAt.toISOString()}  [${a.source}]  ${a.title}`);
}