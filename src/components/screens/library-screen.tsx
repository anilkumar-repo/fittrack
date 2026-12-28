"use client";

import { CATEGORY_LABEL } from "@/components/app/exercise-picker";
import { GooeySearch } from "@/components/ui/gooey-search";
import Link from "next/link";
import { MOBILITY_MOVES, MOBILITY_ROUTINES } from "@/lib/mobility";
import { useCallback, useState } from "react";
import { ListPlus, Play, SlidersHorizontal, X } from "lucide-react";
import { getDemoVideoLink } from "@/lib/exercise-media";
import { Card } from "@/components/ui/card";
import { ListRow } from "@/components/ui/list-row";
import { ExerciseGuideModal, toGuideExercise } from "@/components/app/exercise-guide-modal";
import { growPicture } from "@/components/app/grow-picture";
import { ExerciseThumb } from "@/components/app/exercise-thumb";
import { useFitTrack } from "@/components/app/fit-track-provider";
import { DEFAULT_CHECK_IN, useWorkoutDay } from "@/components/app/use-workout-day";
import { Rozi } from "@/components/app/rozi";
import { AlphabetIndex, firstLetter, letterAnchorId } from "@/components/app/alphabet-index";
import { BODY_AREAS, type BodyArea, correctSearch, exerciseEquipmentIsAvailable, filterExerciseLibrary, getExerciseLibraryFilterOptions, rankSearchResults } from "@/lib/exercise-library";
import type { RoziMood } from "@/lib/rozi";
import { EXERCISE_LIBRARY } from "@/lib/templates";
import type { ExerciseDefinition } from "@/lib/types";
import { DeadliftLocked } from "@/components/app/deadlift-setting";
import { EmptyState } from "@/components/ui/empty-state";

/** Exercises shown before "See all": the whole A–Z list is a very long page. */
const FIRST_EXERCISES = 12;

const AREA_MOODS: Record<BodyArea, RoziMood> = { full: "full-body", upper: "upper-body", lower: "lower-body", core: "stretch" };

export function LibraryScreen() {
  const { currentDate, planningProfile } = useFitTrack();
  const { session: todaySession, plan } = useWorkoutDay(currentDate, DEFAULT_CHECK_IN);
  const [guideExercise, setGuideExercise] = useState<ExerciseDefinition | null>(null);
  const [libraryFilter, setLibraryFilter] = useState("All");
  // The A–Z rail floats at mid-screen: show it only once the exercise list reaches it, so it never covers the tiles.
  const [listInView, setListInView] = useState(false);
  const listRef = useCallback((node: HTMLUListElement | null) => {
    if (!node) { setListInView(false); return; }
    const observer = new IntersectionObserver(([entry]) => setListInView(entry.isIntersecting), { rootMargin: "0px 0px -50% 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const [libraryArea, setLibraryArea] = useState<BodyArea>("full");
  const [librarySearch, setLibrarySearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [libraryMuscleFilter, setLibraryMuscleFilter] = useState("");
  const [libraryPatternFilter, setLibraryPatternFilter] = useState("");
  const [libraryEquipmentFilter, setLibraryEquipmentFilter] = useState("");
  const [libraryDifficultyFilter, setLibraryDifficultyFilter] = useState("");
  const libraryOptions = getExerciseLibraryFilterOptions(EXERCISE_LIBRARY, planningProfile);
  const libraryResults = filterExerciseLibrary(EXERCISE_LIBRARY, planningProfile, {
    query: librarySearch,
    category: libraryFilter,
    muscleGroup: libraryMuscleFilter,
    movementPattern: libraryPatternFilter,
    equipment: libraryEquipmentFilter,
    difficulty: libraryDifficultyFilter,
    area: libraryArea,
  });

  // How many exercises each category pill would show with the other filters kept ("Strength 34").
  const categoryCount = (category: string) => filterExerciseLibrary(EXERCISE_LIBRARY, planningProfile, {
    query: librarySearch, category, muscleGroup: libraryMuscleFilter, movementPattern: libraryPatternFilter,
    equipment: libraryEquipmentFilter, difficulty: libraryDifficultyFilter, area: libraryArea,
  }).length;
  // A–Z order, so the side letter strip can jump straight to a letter. Searching: best matches first instead.
  const searching = librarySearch.trim().length > 0;
  // Locked deadlifts are left out of the list, so a search for them says why and what is left (2026-12-24).
  const lockedSearch = /deadlift|\brdls?\b|romanian/i.test(correctSearch(librarySearch)) && (!planningProfile.deadliftEnabled || planningProfile.deadliftLightOnly === true);
  const ranked = searching
    ? rankSearchResults(libraryResults, librarySearch)
    : [...libraryResults].sort((a, b) => a.name.localeCompare(b.name)).map((exercise) => ({ exercise, best: true }));
  const sortedResults = ranked.map((item) => item.exercise);
  const shortened = !searching && !showAll && sortedResults.length > FIRST_EXERCISES;
  const shownResults = shortened ? sortedResults.slice(0, FIRST_EXERCISES) : sortedResults;
  const mixed = searching && ranked.some((item) => item.best) && ranked.some((item) => !item.best);
  const letters = searching ? [] : [...new Set(sortedResults.map((exercise) => firstLetter(exercise.name)))];
  const extraFilters = [libraryMuscleFilter, libraryPatternFilter, libraryEquipmentFilter, libraryDifficultyFilter].filter(Boolean).length;
  const anyFilter = Boolean(librarySearch) || libraryFilter !== "All" || libraryArea !== "full" || extraFilters > 0;
  const clearFilters = () => { setLibrarySearch(""); setLibraryFilter("All"); setLibraryArea("full"); setLibraryMuscleFilter(""); setLibraryPatternFilter(""); setLibraryEquipmentFilter(""); setLibraryDifficultyFilter(""); };

  return (
    <>
      <section className={`library ${searching ? "is-searching" : ""}`}>
        <GooeySearch value={librarySearch} onChange={setLibrarySearch} placeholder="Exercises, muscles, equipment" label="Search exercises, muscles, or equipment" collapsedLabel="Search exercises"
          trailing={librarySearch ? <button type="button" className="gooey-clear" onClick={() => setLibrarySearch("")} aria-label="Clear search"><X aria-hidden="true" /></button> : null} />
        <div className="area-cards" role="group" aria-label="Body area">{BODY_AREAS.map((area) => {
          const count = filterExerciseLibrary(EXERCISE_LIBRARY, planningProfile, { area: area.id }).length;
          return (
            <button key={area.id} type="button" className={`area-card area-${area.id} ${libraryArea === area.id ? "selected" : ""}`} aria-pressed={libraryArea === area.id} onClick={() => setLibraryArea(area.id)}>
              <span className="area-text"><strong>{area.label}</strong><small>{count} {count === 1 ? "move" : "moves"}</small></span>
              <Rozi mood={AREA_MOODS[area.id]} size={96} className="area-rozi" />
            </button>
          );
        })}
          <Link href="/mobility" className="area-card area-mobility">
            <span className="area-text"><strong>Stretch &amp; mobility</strong><small>{MOBILITY_MOVES.length} moves · {MOBILITY_ROUTINES.length} routines</small></span>
            <Rozi mood="mobility" size={96} className="area-rozi" />
          </Link>
        </div>
        <Card padding="md" className="library-routines">
          <ListRow href="/routines" title="My routines" detail="Build and save your own workouts" leading={<span className="profile-link-icon"><ListPlus aria-hidden="true" /></span>} />
        </Card>
        <div className="library-chips" role="group" aria-label="Category">{["All", "Strength", "Core", "Conditioning"].map((filter) => <button key={filter} type="button" className={libraryFilter === filter ? "selected" : ""} aria-pressed={libraryFilter === filter} onClick={() => setLibraryFilter(filter)}>{CATEGORY_LABEL[filter] ?? filter}<span className="chip-count">{categoryCount(filter)}</span></button>)}</div>
        <details className="library-more">
          <summary><SlidersHorizontal aria-hidden="true" /> More filters{extraFilters > 0 ? ` (${extraFilters})` : ""}</summary>
          <div className="library-selects">
            <label>Muscle group<select value={libraryMuscleFilter} onChange={(event) => setLibraryMuscleFilter(event.target.value)}><option value="">All muscles</option>{libraryOptions.muscleGroups.map((muscle) => <option key={muscle.key} value={muscle.key}>{muscle.label}</option>)}</select></label>
            <label>Movement<select value={libraryPatternFilter} onChange={(event) => setLibraryPatternFilter(event.target.value)}><option value="">All movements</option>{libraryOptions.movementPatterns.map((pattern) => <option key={pattern.key} value={pattern.key}>{pattern.label}</option>)}</select></label>
            <label>Equipment<select value={libraryEquipmentFilter} onChange={(event) => setLibraryEquipmentFilter(event.target.value)}><option value="">Any equipment</option>{libraryOptions.equipment.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
            <label>Level<select value={libraryDifficultyFilter} onChange={(event) => setLibraryDifficultyFilter(event.target.value)}><option value="">All levels</option>{libraryOptions.difficulties.map((difficulty) => <option key={difficulty} value={difficulty}>{difficulty[0].toUpperCase() + difficulty.slice(1)}</option>)}</select></label>
          </div>
        </details>
        <div className="library-count"><span>{libraryResults.length} {libraryResults.length === 1 ? "exercise" : "exercises"}</span>{anyFilter && <button type="button" className="text-button" onClick={clearFilters}>Clear filters</button>}</div>

        {lockedSearch && <div className="locked-note"><DeadliftLocked /> <Link href="/settings?section=safety">Open Safety rules</Link></div>}
        {libraryResults.length ? <ul ref={listRef} className="library-list grouped has-alpha">{shownResults.flatMap((exercise, index) => {
          const equipmentReady = exerciseEquipmentIsAvailable(exercise, planningProfile);
          const letter = firstLetter(exercise.name);
          const best = ranked[index].best;
          const startsLetter = index === 0 || firstLetter(sortedResults[index - 1].name) !== letter;
          const head = searching
            ? (mixed && (index === 0 || ranked[index - 1].best !== best) ? [<li key={`head-${best ? "best" : "also"}`} className="letter-head">{best ? "Best matches" : "Also matches"}</li>] : [])
            : startsLetter ? [<li key={`head-${letter}`} className="letter-head" id={letterAnchorId("lib", letter)} data-letter={letter} aria-hidden="true">{letter}</li>] : [];
          return [...head, (
            <li key={exercise.id} className="library-row">
              {/* A–Z list, option C (2026-12-01): the row opens the exercise; the ▶ beside it opens the video directly,
                  and the equipment line is a small badge. */}
              <button className="exercise-row" onClick={(event) => growPicture(event.currentTarget, () => setGuideExercise(toGuideExercise(exercise)))}>
                <ExerciseThumb exercise={exercise} />
                <span className="exercise-text"><strong>{exercise.name}</strong><small>{exercise.targetMuscles.slice(0, searching ? 3 : 2).join(" · ")}</small>
                  <span className={`library-badge ${equipmentReady ? "ok" : "needs"}`}>{equipmentReady ? (exercise.requiredEquipment?.length ? "You have it" : "No gear") : `Needs ${exercise.equipment.toLowerCase()}`}</span></span>
              </button>
              <a className="library-play" href={getDemoVideoLink(exercise).url} target="_blank" rel="noopener noreferrer" aria-label={`Watch a video of ${exercise.name}`}><Play aria-hidden="true" /></a>
            </li>
          )];
        })}</ul> : !lockedSearch && <div className="panel"><EmptyState mood="grumpy" title="No matching exercises" text="Rozi looked everywhere. Try a different word or clear the filters." action={{ label: "Clear filters", onClick: clearFilters }} /></div>}
        {shortened && <button type="button" className="button button-subtle full-width" onClick={() => setShowAll(true)}>See all {sortedResults.length} exercises</button>}
        {libraryResults.length > 0 && !searching && !shortened && listInView && <AlphabetIndex letters={letters} prefix="lib" />}
      </section>
      {guideExercise && <ExerciseGuideModal exercise={guideExercise} workout={{ date: currentDate, session: todaySession, plan }} onOpen={(exercise) => setGuideExercise(toGuideExercise(exercise))} onClose={() => setGuideExercise(null)} />}
    </>
  );
}
