import "server-only";
import experienceData from "@/content/experience.json";
import { parseDate } from "@/lib/dates";
import type { Education, ExperienceData, Role } from "@/types/experience";

export { formatDateRange, formatYearRange, getDuration } from "@/lib/dates";

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(field: string, expectation: string): never {
  throw new Error(`experience.json: ${field} ${expectation}`);
}

function object(value: unknown, field: string): Obj {
  return isObject(value) ? value : fail(field, "must be an object");
}

function array(value: unknown, field: string): unknown[] {
  return Array.isArray(value) ? value : fail(field, "must be an array");
}

function text(value: unknown, field: string): string {
  return typeof value === "string" && value.trim() !== ""
    ? value
    : fail(field, "must be a non-empty string");
}

function optionalText(value: unknown, field: string): string | undefined {
  if (value === undefined) return undefined;
  if (value === null) fail(field, "must be a string; omit the key instead of using null");
  return text(value, field);
}

function textList(value: unknown, field: string): string[] {
  return array(value, field).map((item, i) => text(item, `${field}[${i}]`));
}

function date(value: unknown, field: string): string {
  const str = text(value, field);
  try {
    parseDate(str);
  } catch {
    fail(field, `must be YYYY or YYYY-MM with a month from 01 to 12 (got "${str}")`);
  }
  return str;
}

function parseRole(value: unknown, field: string): Role {
  const r = object(value, field);
  const company = object(r.company, `${field}.company`);
  const startDate = date(r.startDate, `${field}.startDate`);
  const endDate =
    r.endDate === undefined ? undefined : date(r.endDate, `${field}.endDate`);

  if (endDate !== undefined && parseDate(endDate) < parseDate(startDate)) {
    fail(`${field}.endDate`, `must not be before startDate (${startDate})`);
  }

  return {
    title: text(r.title, `${field}.title`),
    company: {
      name: text(company.name, `${field}.company.name`),
      url: optionalText(company.url, `${field}.company.url`),
      logo: optionalText(company.logo, `${field}.company.logo`),
    },
    startDate,
    endDate,
    location: text(r.location, `${field}.location`),
    description: text(r.description, `${field}.description`),
    highlights:
      r.highlights === undefined
        ? undefined
        : textList(r.highlights, `${field}.highlights`),
    tags: r.tags === undefined ? undefined : textList(r.tags, `${field}.tags`),
  };
}

function parseEducation(value: unknown, field: string): Education {
  const e = object(value, field);
  return {
    institution: text(e.institution, `${field}.institution`),
    degree: text(e.degree, `${field}.degree`),
    field: text(e.field, `${field}.field`),
    startDate: date(e.startDate, `${field}.startDate`),
    endDate: date(e.endDate, `${field}.endDate`),
    location: optionalText(e.location, `${field}.location`),
  };
}

/**
 * Checks experience data against the `ExperienceData` shape and returns it.
 * Throws an error that names the first bad field, e.g.
 * `experience.json: roles[2].company.url must be a string; ...`.
 */
export function validateExperience(data: unknown): ExperienceData {
  const root = object(data, "root");
  return {
    roles: array(root.roles, "roles").map((r, i) => parseRole(r, `roles[${i}]`)),
    education: array(root.education, "education").map((e, i) =>
      parseEducation(e, `education[${i}]`),
    ),
  };
}

/** A stable React key for a role. Includes the title, so two roles that start in the same month can't collide. */
export function getRoleKey(role: Role): string {
  return `${role.company.name}-${role.title}-${role.startDate}`;
}

let validated: ExperienceData | undefined;

export function getExperience(): ExperienceData {
  validated ??= validateExperience(experienceData);
  return validated;
}
