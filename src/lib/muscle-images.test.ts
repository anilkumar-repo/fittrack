import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { FIGURE_OPTIONS, figureFor, isFigureChoice } from "./figure.ts";
import { musclePicture, personPicture, pictureFileNames, sidePicture, sidePictureFileNames, startingSide } from "./muscle-images.ts";

test("every pictured figure has a plain picture and one for every muscle group", () => {
  for (const name of [...pictureFileNames(), ...sidePictureFileNames()]) assert.ok(existsSync(new URL(`../../public/figures/${name}`, import.meta.url)), `missing public/figures/${name}`);
});

test("one-sided muscle groups use a single view, for every figure", () => {
  assert.deepEqual(musclePicture("female", "chest"), { src: "/figures/v4/female-chest.webp", width: 489, height: 820 });
  assert.equal(musclePicture("male", "hips")?.src, "/figures/v4/male-glutes.webp");
  assert.equal(musclePicture("male", "arms")?.width, 978);
  assert.equal(musclePicture("female")?.src, "/figures/v4/female-base.webp");
});

test("figure choice: two people with a picture; no choice (or the old neutral) never hides the pregnancy question by guessing", () => {
  assert.deepEqual(FIGURE_OPTIONS.map((option) => option.id), ["female", "male"]);
  for (const { id } of FIGURE_OPTIONS) assert.ok(existsSync(new URL(`../../public${personPicture(id)}`, import.meta.url)), `missing ${id} person`);
  assert.equal(isFigureChoice("neutral"), false);
  assert.equal(figureFor("male", "female", true), "male", "a real choice always wins");
  assert.equal(figureFor(null, "male"), "male");
  assert.equal(figureFor(null, "male", true), "female", "a saved pregnancy answer keeps counting");
  for (const sex of [undefined, "other", "female"]) assert.equal(figureFor(null, sex), "female");
});

test("the turnable figure starts on the side where the muscle group is seen", () => {
  assert.equal(startingSide("hamstrings"), "back");
  assert.equal(startingSide("chest"), "front");
  assert.equal(startingSide(), "front");
  assert.equal(sidePicture("male", "back", "hips")?.src, "/figures/v4/male-glutes-back.webp");
  // A view where the muscle cannot be seen shows the plain body.
  assert.equal(sidePicture("female", "back", "chest")?.src, "/figures/v4/female-base-back.webp");
  assert.equal(sidePicture("male", "front", "hamstrings")?.src, "/figures/v4/male-base-front.webp");
});

test("side view: every listed figure has its plain side picture and a side mask for every muscle group", async () => {
  const { SIDE_VIEW_FIGURES } = await import("./muscle-images.ts");
  const regions = ["shoulders", "chest", "back", "arms", "forearms", "core", "glutes", "quads", "hamstrings", "calves"];
  for (const figure of SIDE_VIEW_FIGURES) {
    assert.ok(existsSync(new URL(`../../public/figures/v4/${figure}-base-side.webp`, import.meta.url)), `${figure}: missing plain side picture`);
    for (const region of regions) assert.ok(existsSync(new URL(`../../public/figures/masks/v1/${figure}-${region}-side.webp`, import.meta.url)), `${figure}: missing ${region} side mask`);
  }
});
