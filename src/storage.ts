import { openDB } from "idb";
import { backup, initial, validate, type Library, type Card } from "./model";
const db = openDB("memories", 1, {
  upgrade(db, oldVersion) {
    if (oldVersion < 1) db.createObjectStore("library");
  },
});
let revision: string | undefined;
export async function load() {
  const record = await (await db).get("library", "current");
  if (record === undefined) {
    const data = initial();
    await save(data);
    return data;
  }
  revision = record.revision;
  return validate(backup, record.data);
}
export async function save(data: Library) {
  const tx = (await db).transaction("library", "readwrite");
  const current = await tx.store.get("current");
  if (current?.revision !== revision)
    throw Error(
      "Bibliothèque modifiée dans une autre fenêtre. Rechargez avant de continuer.",
    );
  const next = crypto.randomUUID();
  await Promise.all([
    tx.store.put({ revision: next, data }, "current"),
    tx.done,
  ]);
  revision = next;
}
export async function checkImages(cards: Card[]) {
  for (const c of cards)
    if (c.image) {
      const img = new Image();
      img.src = c.image;
      try {
        await img.decode();
      } catch {
        throw Error("Image illisible : " + c.title);
      }
    }
}
export function readImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(Error("Lecture impossible"));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}
