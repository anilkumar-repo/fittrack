import assert from "node:assert/strict";
import test from "node:test";
import { getDemoVideoLink } from "./exercise-media.ts";

test("demo links search by exercise name and never invent a specific video", () => {
  const link = getDemoVideoLink({ id: "glute_bridge", name: "Glute bridge" });
  assert.equal(link.curated, false);
  assert.match(link.url, /^https:\/\/www\.youtube\.com\/results\?search_query=Glute%20bridge/);
});

test("exercise videos: woman figure gets the woman's video, man and neutral get the man's, missing means none", async () => {
  const { exerciseVideo } = await import("./exercise-media.ts");
  assert.deepEqual(exerciseVideo("goblet_squat", "female"), { src: "/exercises/v1/goblet_squat-f.mp4", poster: "/exercises/v1/goblet_squat-f.jpg" });
  assert.equal(exerciseVideo("goblet_squat", "male")?.src, "/exercises/v1/goblet_squat-m.mp4");
  assert.equal(exerciseVideo("goblet_squat", "neutral")?.src, "/exercises/v1/goblet_squat-m.mp4");
  assert.equal(exerciseVideo("floor_plank", "male"), null, "woman-only video: the man keeps the picture");
  assert.equal(exerciseVideo("floor_plank", "female")?.src, "/exercises/v1/floor_plank-f.mp4");
  assert.equal(exerciseVideo("glute_bridge", "female"), null, "no matching video");
});

test("every exercise video in the list has its files", async () => {
  const { existsSync } = await import("node:fs");
  const { EXERCISE_VIDEO_SIDES } = await import("./exercise-videos.ts");
  const { getExerciseDefinition } = await import("./templates.ts");
  for (const [id, sides] of Object.entries(EXERCISE_VIDEO_SIDES)) {
    assert.ok(getExerciseDefinition(id), `${id} is a library exercise`);
    for (const side of sides) for (const ext of ["mp4", "jpg"]) assert.ok(existsSync(`public/exercises/v1/${id}-${side}.${ext}`), `${id}-${side}.${ext}`);
  }
});
