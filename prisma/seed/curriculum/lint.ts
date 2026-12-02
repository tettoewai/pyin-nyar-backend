/**
 * `content:lint` — pre-publish integrity checks over the curriculum corpus.
 *
 *   pnpm content:lint                 # summary per subject, exits non-zero on any error
 *   pnpm content:lint --report        # also list every finding
 *   pnpm content:lint --subject=MATH  # one subject only
 *
 * The checks are corpus-shaped but corpus-independent where it matters:
 *
 *   - empty image references (`![]()`) — a dead link once rendered;
 *   - an odd number of `$$` delimiters — math that will not render;
 *   - duplicate headings at the same level — extraction noise that turns into
 *     fake or missing lessons;
 *   - lessons with no body — a tree that looks complete but is not.
 *
 * It cannot gate a deploy: `curriculum/` is untracked, so Vercel never sees it
 * (R7). Run it locally before a seed or a publish.
 *
 * The GMS bundles are development fixtures, so this script is expected to fail
 * against them. The figures it prints are the baseline in PLAN.md Appendix D;
 * re-run it and rewrite that table when the shipping corpus arrives.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { GRADE_12_SUBJECTS } from "./catalog.js";
import type { SubjectDefinition } from "./catalog.js";
import { extractCurriculum } from "./extract.js";
import { buildHeadings, normalizeTitle, splitLines } from "./markdown.js";
import { defaultCurriculumDir } from "./seed-curriculum.js";

export interface EmptyImageRefFinding {
  /** 1-based line number for a human reading the markdown. */
  line: number;
  raw: string;
}

export interface DuplicateHeadingFinding {
  level: number;
  title: string;
  /** 1-based line numbers of every occurrence. */
  lines: number[];
}

export interface BodylessLessonFinding {
  chapter: string;
  lesson: string;
}

export interface SubjectLintReport {
  code: string;
  name: string;
  status: "linted" | "missing";
  emptyImageRefs: EmptyImageRefFinding[];
  mathDelimiters: { total: number; unbalanced: boolean };
  duplicateHeadings: DuplicateHeadingFinding[];
  bodylessLessons: BodylessLessonFinding[];
  totals: {
    imageRefs: number;
    headings: number;
    chapters: number;
    lessons: number;
    withBody: number;
  };
  errors: number;
}

const IMAGE_REF_RE = /!\[[^\]]*\]\(([^)]*)\)/g;
const MATH_DELIMITER_RE = /(^|[^\\])\$\$/g;

function collectEmptyImageRefs(lines: string[]): {
  refs: number;
  findings: EmptyImageRefFinding[];
} {
  let refs = 0;
  const findings: EmptyImageRefFinding[] = [];

  lines.forEach((text, index) => {
    for (const match of text.matchAll(IMAGE_REF_RE)) {
      refs += 1;
      if (match[1].trim() === "") {
        findings.push({ line: index + 1, raw: match[0] });
      }
    }
  });

  return { refs, findings };
}

function countMathDelimiters(lines: string[]): number {
  let total = 0;
  for (const text of lines) {
    total += [...text.matchAll(MATH_DELIMITER_RE)].length;
  }
  return total;
}

function collectDuplicateHeadings(lines: string[]): {
  headings: number;
  findings: DuplicateHeadingFinding[];
} {
  const headings = buildHeadings(lines);
  const byKey = new Map<string, DuplicateHeadingFinding>();

  for (const heading of headings) {
    if (!heading.title) continue;
    const key = `${heading.level}:${heading.title}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.lines.push(heading.line + 1);
    } else {
      byKey.set(key, {
        level: heading.level,
        title: heading.title,
        lines: [heading.line + 1],
      });
    }
  }

  const findings = [...byKey.values()]
    .filter((entry) => entry.lines.length > 1)
    .sort((a, b) => b.lines.length - a.lines.length);

  return { headings: headings.length, findings };
}

export function lintSubject(
  subject: SubjectDefinition,
  markdown: string,
): SubjectLintReport {
  const lines = splitLines(markdown);
  const images = collectEmptyImageRefs(lines);
  const headingResult = collectDuplicateHeadings(lines);
  const mathTotal = countMathDelimiters(lines);

  const chapters = extractCurriculum(subject, markdown);
  const lessons = chapters.flatMap((chapter) => chapter.lessons);
  const bodylessLessons: BodylessLessonFinding[] = [];

  for (const chapter of chapters) {
    for (const lesson of chapter.lessons) {
      if (!lesson.content) {
        bodylessLessons.push({ chapter: chapter.title, lesson: lesson.title });
      }
    }
  }

  const mathUnbalanced = mathTotal % 2 !== 0;

  return {
    code: subject.code,
    name: subject.name,
    status: "linted",
    emptyImageRefs: images.findings,
    mathDelimiters: { total: mathTotal, unbalanced: mathUnbalanced },
    duplicateHeadings: headingResult.findings,
    bodylessLessons,
    totals: {
      imageRefs: images.refs,
      headings: headingResult.headings,
      chapters: chapters.length,
      lessons: lessons.length,
      withBody: lessons.filter((lesson) => lesson.content).length,
    },
    errors:
      images.findings.length +
      (mathUnbalanced ? 1 : 0) +
      headingResult.findings.length +
      bodylessLessons.length,
  };
}

function missingReport(subject: SubjectDefinition): SubjectLintReport {
  return {
    code: subject.code,
    name: subject.name,
    status: "missing",
    emptyImageRefs: [],
    mathDelimiters: { total: 0, unbalanced: false },
    duplicateHeadings: [],
    bodylessLessons: [],
    totals: {
      imageRefs: 0,
      headings: 0,
      chapters: 0,
      lessons: 0,
      withBody: 0,
    },
    errors: 1,
  };
}

export interface CorpusLintOptions {
  curriculumDir?: string;
  subjects?: SubjectDefinition[];
  logger?: { warn(message: string): void };
}

export interface CorpusLintResult {
  curriculumDir: string;
  subjects: SubjectLintReport[];
  errors: number;
}

export async function lintCorpus(
  options: CorpusLintOptions = {},
): Promise<CorpusLintResult> {
  const curriculumDir = options.curriculumDir ?? defaultCurriculumDir();
  const subjects = options.subjects ?? GRADE_12_SUBJECTS;
  const logger = options.logger ?? console;
  const reports: SubjectLintReport[] = [];

  for (const subject of subjects) {
    const filePath = resolve(curriculumDir, subject.file);
    if (!existsSync(filePath)) {
      logger.warn(
        `[content:lint] ${subject.code}: ${filePath} not found. ` +
          `Set CURRICULUM_DIR to the folder containing the bundles.`,
      );
      reports.push(missingReport(subject));
      continue;
    }

    const markdown = await readFile(filePath, "utf8");
    reports.push(lintSubject(subject, markdown));
  }

  return {
    curriculumDir,
    subjects: reports,
    errors: reports.reduce((sum, report) => sum + report.errors, 0),
  };
}

const LIST_LIMIT = 20;

function plural(count: number, one: string, many = `${one}s`): string {
  return count === 1 ? one : many;
}

function printReport(report: SubjectLintReport): void {
  console.log(`\n== ${report.code} — ${report.name} (${report.status}) ==`);

  if (report.status === "missing") {
    console.log("  file not found");
    return;
  }

  console.log(
    `  images:   ${report.totals.imageRefs} refs, ` +
      `${report.emptyImageRefs.length} empty`,
  );
  console.log(
    `  math:     ${report.mathDelimiters.total} \`$$\` delimiters, ` +
      (report.mathDelimiters.unbalanced ? "UNBALANCED" : "balanced"),
  );
  console.log(
    `  headings: ${report.totals.headings} headings, ` +
      `${report.duplicateHeadings.length} duplicate titles`,
  );
  console.log(
    `  lessons:  ${report.totals.lessons} lessons, ` +
      `${report.totals.withBody} with body, ` +
      `${report.bodylessLessons.length} bodyless`,
  );

  if (report.emptyImageRefs.length > 0) {
    console.log("  empty image refs:");
    for (const finding of report.emptyImageRefs.slice(0, LIST_LIMIT)) {
      console.log(`    - line ${finding.line}: ${finding.raw}`);
    }
    if (report.emptyImageRefs.length > LIST_LIMIT) {
      console.log(
        `    ... and ${report.emptyImageRefs.length - LIST_LIMIT} more`,
      );
    }
  }

  if (report.duplicateHeadings.length > 0) {
    console.log("  duplicate headings:");
    for (const finding of report.duplicateHeadings.slice(0, LIST_LIMIT)) {
      const marker = "#".repeat(finding.level);
      console.log(
        `    - ${marker} ${finding.title} x${finding.lines.length} ` +
          `(lines ${finding.lines.join(", ")})`,
      );
    }
    if (report.duplicateHeadings.length > LIST_LIMIT) {
      console.log(
        `    ... and ${report.duplicateHeadings.length - LIST_LIMIT} more`,
      );
    }
  }

  if (report.bodylessLessons.length > 0) {
    console.log("  lessons without a body:");
    for (const finding of report.bodylessLessons.slice(0, LIST_LIMIT)) {
      console.log(`    - ${finding.chapter} / ${finding.lesson}`);
    }
    if (report.bodylessLessons.length > LIST_LIMIT) {
      console.log(
        `    ... and ${report.bodylessLessons.length - LIST_LIMIT} more`,
      );
    }
  }
}

interface CliArgs {
  report: boolean;
  subject?: string;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { report: false };
  for (const arg of argv) {
    if (arg === "--report") args.report = true;
    else if (arg.startsWith("--subject=")) {
      args.subject = arg.slice("--subject=".length).toUpperCase();
    }
  }
  return args;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const subjects = args.subject
    ? GRADE_12_SUBJECTS.filter((subject) => subject.code === args.subject)
    : GRADE_12_SUBJECTS;

  if (subjects.length === 0) {
    console.error(`[content:lint] unknown subject code: ${args.subject}`);
    process.exit(1);
  }

  const result = await lintCorpus({ subjects });

  console.log(`content:lint — ${result.curriculumDir}\n`);
  for (const report of result.subjects) {
    const state = report.errors === 0 ? "ok  " : `${report.errors} err`;
    console.log(
      `${report.code.padEnd(5)} ${state.padEnd(8)} ` +
        `${String(report.totals.chapters).padStart(3)} chapters  ` +
        `${String(report.totals.lessons).padStart(4)} lessons  ` +
        `${String(report.totals.withBody).padStart(4)} with body`,
    );
  }

  if (args.report) {
    for (const report of result.subjects) printReport(report);
  }

  const emptyRefs = result.subjects.reduce(
    (sum, report) => sum + report.emptyImageRefs.length,
    0,
  );
  const duplicateHeadings = result.subjects.reduce(
    (sum, report) => sum + report.duplicateHeadings.length,
    0,
  );
  const bodyless = result.subjects.reduce(
    (sum, report) => sum + report.bodylessLessons.length,
    0,
  );
  const unbalanced = result.subjects.filter(
    (report) => report.mathDelimiters.unbalanced,
  ).length;

  console.log(
    `\n${emptyRefs} empty ${plural(emptyRefs, "image ref")}, ` +
      `${unbalanced} unbalanced \`$$\`, ` +
      `${duplicateHeadings} duplicate ${plural(duplicateHeadings, "heading")}, ` +
      `${bodyless} ${plural(bodyless, "lesson")} without a body`,
  );

  if (result.errors > 0) {
    console.error(
      `\ncontent:lint: FAIL — ${result.errors} ` +
        `${plural(result.errors, "finding")}. Run with --report for detail.`,
    );
    process.exit(1);
  }

  console.log("\ncontent:lint: PASS");
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
