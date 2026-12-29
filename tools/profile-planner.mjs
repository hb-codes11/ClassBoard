import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

// Expose the browser closure only inside this isolated profiling process.
const filename = fileURLToPath(new URL('../classboard/grade-planner.js', import.meta.url));
const source = readFileSync(filename, 'utf8');
const marker = 'window.initClassboardGradePlanner =';
assert(source.includes(marker), 'Grade planner entry point changed');
const planner = vm.runInNewContext(source.replace(marker, `
  return { state, computeSemesterResults, getCourseComponents, SEM1_COURSES, SEM2_COURSES, SEM3_COURSES };
  ${marker}`), {}, { filename });

for (const [semester, courses] of [['sem1', planner.SEM1_COURSES], ['sem2', planner.SEM2_COURSES], ['sem3', planner.SEM3_COURSES]]) {
  const marks = planner.state[semester].marks;
  const calculate = () => planner.computeSemesterResults(courses, semester);
  assert.equal(calculate().allComponentsFilled, false);
  for (const course of courses) {
    marks[course.code] = Object.fromEntries(planner.getCourseComponents(course));
  }
  const full = calculate();
  assert.equal(full.hasInvalidMark, false);
  assert.equal(full.allComponentsFilled, true);
  assert.equal(full.sgpa, 10);
  const course = courses.find(item => !item.isAudit && item.kind !== "Q" && item.credit > 0 && item.kind !== "P" && !item.isMentorship);
  const [label, max] = planner.getCourseComponents(course).reduce((a, b) => a[1] > b[1] ? a : b);
  let checksum = 0;
  for (let i = 0; i < 25000; i++) {
    marks[course.code][label] = i % (max + 1);
    checksum += calculate().weightedPoints;
  }
  assert(checksum > 0 && checksum < full.weightedPoints * 25000);
  console.log(semester, checksum);
}
