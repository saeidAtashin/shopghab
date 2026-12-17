import assert from "node:assert/strict";
import test from "node:test";

type MemoryStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
};

function installStorage(): MemoryStorage {
  const store = new Map<string, string>();
  const storage: MemoryStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
  Object.assign(globalThis, {
    window: {
      localStorage: storage,
      dispatchEvent: () => true,
    },
  });
  return storage;
}

test("favorites and recent views stay on the signed-in phone", async () => {
  installStorage();
  const saved = await import("./saved-designs.ts");
  const phone = "09121234567";
  const other = "09351234567";

  assert.equal(
    saved.toggleFavorite(phone, { slug: "nebula", title: "سحابی", image: "/designed/nebula.png" }),
    true,
  );
  assert.equal(saved.isFavorite(phone, "nebula"), true);
  assert.equal(saved.isFavorite(other, "nebula"), false);

  saved.rememberDesign(phone, { slug: "nebula", title: "سحابی", image: "/designed/nebula.png" });
  saved.rememberDesign(phone, { slug: "rose", title: "گل", image: "/designed/rose.png" });
  saved.rememberDesign(phone, { slug: "nebula", title: "سحابی", image: "/designed/nebula.png" });

  const recent = saved.readSavedDesigns("recent", phone);
  assert.deepEqual(
    recent.map((item) => item.slug),
    ["nebula", "rose"],
  );
  assert.equal(saved.readSavedDesigns("recent", other).length, 0);

  saved.removeSavedDesign("favorites", phone, "nebula");
  assert.equal(saved.isFavorite(phone, "nebula"), false);
  saved.removeSavedDesign("recent", phone, "rose");
  assert.deepEqual(
    saved.readSavedDesigns("recent", phone).map((item) => item.slug),
    ["nebula"],
  );
});

test("recent views keep the newest 24 designs", async () => {
  installStorage();
  const saved = await import("./saved-designs.ts");
  const phone = "09120000000";
  for (let index = 0; index < 30; index += 1) {
    saved.rememberDesign(phone, {
      slug: `design-${index}`,
      title: `طرح ${index}`,
      image: "",
    });
  }
  const recent = saved.readSavedDesigns("recent", phone);
  assert.equal(recent.length, 24);
  assert.equal(recent[0]?.slug, "design-29");
  assert.equal(recent.at(-1)?.slug, "design-6");
});
