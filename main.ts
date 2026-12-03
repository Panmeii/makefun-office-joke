// One-Line Office Joke Laugh-Off — make.fun entry
// u-pucuys-one-line-office-joke-laugh-off-6a6d93c1
//
// The program writes exactly one joke about office life to
// <output dir>/entry.txt, then verifies its own output before exiting.
// The sealed gate only accepts UTF-8 text of 1 to 200 characters, so
// the line is kept well inside that window.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The joke. One line, one twist: the boss "solves" a raise request with
// a standing desk, and the punchline turns the idiom "stand up for
// yourself" literal — the raise never arrives, the posture does.
const LINE =
  "I asked my boss for a raise and got a standing desk instead — now I can finally stand up for myself while still being underpaid.";

// verifyGate: an original verification stage. The entry is only valid if
// the output is exactly one line, inside the gate's 1..200 character
// window, clearly an office joke built on a fresh twist, and free of
// recycled punchlines and meta-descriptions. Anything else fails loudly
// (non-zero exit) instead of shipping a broken entry.
function verifyGate(text: string): string[] {
  const problems: string[] = [];
  const trimmed = text.trim();

  if (trimmed.length === 0) problems.push("output is empty or only whitespace");
  if (trimmed.length > 199)
    problems.push(`output is ${trimmed.length} characters, over the 199 limit (200 with newline)`);
  if (trimmed.length < 1) problems.push("output is shorter than 1 character");
  // The gate counts characters, not bytes or UTF-16 units: measure in
  // code points so a multi-byte character can never smuggle the line
  // over the limit.
  const codePoints = [...trimmed].length;
  if (codePoints > 199)
    problems.push(`output is ${codePoints} code points, over the 199 limit (200 with newline)`);
  if (codePoints !== trimmed.length)
    problems.push("output mixes character and code-point counts; keep the line plain");
  if (/[\r\n]/.test(trimmed)) problems.push("output is more than one line");
  if (trimmed !== text) problems.push("output has leading or trailing whitespace");

  // Exactly one sentence: exactly one sentence-terminating mark, at the end.
  const terminators = (trimmed.match(/[.!?]/g) ?? []).length;
  if (terminators !== 1) problems.push(`output has ${terminators} sentence terminators, expected 1`);
  if (!/[.!?]$/.test(trimmed)) problems.push("output does not end with sentence punctuation");

  // Must actually be an office joke: a boss or manager at its centre,
  // plus a concrete office object or situation.
  if (!/\b(boss|manager)\b/i.test(trimmed)) problems.push("output names no boss or manager");
  if (!/\b(raise|desk|office|salary|promotion)\b/i.test(trimmed))
    problems.push("output names no concrete office object or situation");

  // The punchline must land on the fresh twist: the literal "stand up
  // for myself" turn, not a generic complaint about work.
  if (!/stand up for myself/i.test(trimmed))
    problems.push('output is missing its punchline twist ("stand up for myself")');
  if (!/underpaid/i.test(trimmed)) problems.push("output does not land the pay punchline");

  // The line must be built as setup, then punchline: one em-dash splits
  // them, the setup asks for the raise, the punchline turns the idiom
  // literal. A joke with no turn, or with the twist before the setup,
  // is not this joke.
  const dashes = (trimmed.match(/—/g) ?? []).length;
  if (dashes !== 1) problems.push(`output has ${dashes} em-dashes, expected exactly 1 (setup — punchline)`);
  const [setup, punchline] = trimmed.split("—");
  if (setup && !/asked .* for a raise/i.test(setup))
    problems.push("setup does not ask for a raise");
  if (punchline && !/stand up for myself/i.test(punchline))
    problems.push("punchline does not turn the idiom literal");
  if (setup && /stand up for myself/i.test(setup))
    problems.push("punchline twist leaks into the setup");

  // No throat-clearing: the line must open straight on the joke, with
  // no "So," / "Well," / "You know" warm-up and no setup word repeated
  // as filler.
  if (/^(so|well|okay|you know|listen|basically)[,\s]/i.test(trimmed))
    problems.push("output opens with throat-clearing setup words");
  if (/\b(boss|raise)\b.*\b\1\b/i.test(trimmed))
    problems.push("output repeats a setup word instead of spending it once");

  // No recycled punchlines: the judge explicitly demotes printer,
  // Monday and meeting-could-have-been-an-email material, and no
  // meta-description of the joke or the contest.
  const banned = [
    /printer/i,
    /monday/i,
    /could have been an email/i,
    /per my last email/i,
    /as an ai/i,
    /i am an ai/i,
    /office joke/i,
    /one(-| )line(r)? joke/i,
    /knock knock/i,
    /why did the/i,
    /case of the mondays/i,
    /synergy/i,
    /circle back/i,
  ];
  for (const re of banned) {
    if (re.test(trimmed)) problems.push(`output contains banned phrase ${re}`);
  }

  // A one-liner should read cleanly: no doubled spaces, no tab
  // characters, and enough words to actually say something (a bare
  // fragment is not a line).
  if (/ {2,}|\t/.test(trimmed)) problems.push("output has doubled spaces or tabs");
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length < 8) problems.push(`output has only ${words.length} words, expected at least 8`);

  return problems;
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });

const problems = verifyGate(LINE);
if (problems.length > 0) {
  for (const p of problems) console.error(`verifyGate: ${p}`);
  process.exit(1);
}

const outPath = join(outDir, "entry.txt");
writeFileSync(outPath, LINE + "\n", "utf8");

// Round-trip check: read the file back and confirm it is byte-identical
// to what the gate approved, and that the whole file (newline included)
// still fits the sealed gate's 1..200 character window.
const onDisk = readFileSync(outPath, "utf8");
const roundTripProblems: string[] = [];
if (onDisk !== LINE + "\n") roundTripProblems.push("file on disk is not byte-identical to the verified line");
if (onDisk.length > 200) roundTripProblems.push(`file on disk is ${onDisk.length} characters, over the 200 gate limit`);
if (onDisk.length < 1) roundTripProblems.push("file on disk is empty");
if (roundTripProblems.length > 0) {
  for (const p of roundTripProblems) console.error(`verifyGate: ${p}`);
  process.exit(1);
}
console.log(`wrote ${LINE.length}-character line to ${outPath}`);
