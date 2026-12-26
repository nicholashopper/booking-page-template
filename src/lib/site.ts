/** Public facts about where the page lives. Safe in the browser. */

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

/** The folder the page sits in, "" for most. GitHub Pages uses one: you.github.io/book needs "/book" before every link and picture. */
export const BASE_PATH = folder(siteUrl);

/**
 * The owner's Google helper (docs/simple-hosting.md). When this is set the page has no server of its own:
 * it is built as plain files, and the helper does the work that src/app/api does otherwise.
 */
export const HELPER_URL = process.env.NEXT_PUBLIC_HELPER_URL?.trim() || "";

function folder(address: string) {
  try {
    return new URL(address).pathname.replace(/\/$/, "");
  } catch {
    throw new Error(`NEXT_PUBLIC_SITE_URL should be the whole address, like https://sam-rivera.pages.dev. Right now it is "${address}".`);
  }
}

/** The private part comes after the #, which browsers never send to the host. Folders end in / when the page is plain files. */
export const managePath = (token: string) => `${BASE_PATH}/manage${HELPER_URL ? "/" : ""}#${token}`;
