import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html", host: "demo.pulsepass.app" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the PulsePass demo login", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>PulsePass — Démonstration corporate<\/title>/i);
  assert.match(html, /Choisissez votre perspective/);
  assert.match(html, /employee@pulsepass\.app/);
  assert.match(html, /Entreprise/);
  assert.match(html, /Salle/);
  assert.match(html, /manifest\.webmanifest/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("ships an installable PWA shell and all three role experiences", async () => {
  const [manifestText, serviceWorker, client] = await Promise.all([
    readFile(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"),
    readFile(new URL("../public/sw.js", import.meta.url), "utf8"),
    readFile(new URL("../app/pulse-pass-demo.tsx", import.meta.url), "utf8"),
  ]);

  const manifest = JSON.parse(manifestText);
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.short_name, "PulsePass");
  assert.ok(manifest.icons.length >= 2);
  assert.match(serviceWorker, /pulsepass-demo-v1/);
  assert.match(client, /function EmployeePortal/);
  assert.match(client, /function CompanyPortal/);
  assert.match(client, /function GymPortal/);
  assert.match(client, /navigator\.serviceWorker/);
});
