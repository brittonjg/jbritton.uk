import fs from "fs";
import { fileURLToPath } from "url";
import { describe, expect, it } from "vitest";
import experienceJson from "@/content/experience.json";
import { getExperience, getRoleKey, validateExperience } from "./experience";

const badFixture = JSON.parse(
  fs.readFileSync(
    fileURLToPath(new URL("./__fixtures__/experience-invalid.json", import.meta.url)),
    "utf-8",
  ),
);

const REMOVE = Symbol("remove");
type Path = Array<string | number>;

/** Copies the real data and sets (or removes) one field, to break it one field at a time. */
function withField(path: Path, value: unknown): unknown {
  const data = structuredClone(experienceJson) as unknown;
  let node = data as Record<string | number, unknown>;
  for (const key of path.slice(0, -1)) {
    node = node[key] as Record<string | number, unknown>;
  }
  const last = path.at(-1);
  if (last === undefined) throw new Error("withField needs a non-empty path");
  if (value === REMOVE) delete node[last];
  else node[last] = value;
  return data;
}

describe("experience.json", () => {
  it("passes the validator", () => {
    expect(() => validateExperience(experienceJson)).not.toThrow();
  });

  it("is what getExperience() returns", () => {
    const data = getExperience();
    expect(data.roles.length).toBe(experienceJson.roles.length);
    expect(data.education.length).toBe(experienceJson.education.length);
  });

  it("has no null company URLs: the key is omitted instead", () => {
    for (const role of getExperience().roles) {
      expect(role.company.url === undefined || typeof role.company.url === "string").toBe(true);
    }
    expect(JSON.stringify(experienceJson)).not.toContain('"url": null');
  });

  it("gives every role a unique React key", () => {
    const keys = getExperience().roles.map(getRoleKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("validateExperience", () => {
  it("fails the bad fixture, naming the field", () => {
    expect(() => validateExperience(badFixture)).toThrow(
      /experience\.json: roles\[1\]\.company\.url must be a string; omit the key instead of using null/,
    );
  });

  it("returns typed data for a valid role with only the required fields", () => {
    const data = validateExperience({
      roles: [
        {
          title: "Engineer",
          company: { name: "Co" },
          startDate: "2020",
          location: "London",
          description: "Did things.",
        },
      ],
      education: [],
    });
    expect(data.roles[0]?.company).toEqual({ name: "Co", url: undefined, logo: undefined });
    expect(data.roles[0]?.endDate).toBeUndefined();
  });

  it.each([
    ["not an object", null, /root must be an object/],
    ["roles missing", { education: [] }, /roles must be an array/],
    ["education missing", { roles: [] }, /education must be an array/],
  ])("rejects %s", (_label, data, message) => {
    expect(() => validateExperience(data)).toThrow(message);
  });

  it.each<[string, Path, unknown, RegExp]>([
    ["roles[0].title", ["roles", 0, "title"], REMOVE, /roles\[0\]\.title must be a non-empty string/],
    ["roles[0].company", ["roles", 0, "company"], "Cuvva", /roles\[0\]\.company must be an object/],
    ["roles[0].company.name", ["roles", 0, "company", "name"], "", /roles\[0\]\.company\.name must be a non-empty string/],
    ["roles[1].company.url", ["roles", 1, "company", "url"], 7, /roles\[1\]\.company\.url must be a non-empty string/],
    ["roles[0].location", ["roles", 0, "location"], REMOVE, /roles\[0\]\.location must be a non-empty string/],
    ["roles[0].description", ["roles", 0, "description"], 3, /roles\[0\]\.description must be a non-empty string/],
    ["roles[0].highlights", ["roles", 0, "highlights"], "one", /roles\[0\]\.highlights must be an array/],
    ["roles[0].highlights[1]", ["roles", 0, "highlights", 1], 5, /roles\[0\]\.highlights\[1\] must be a non-empty string/],
    ["roles[0].tags", ["roles", 0, "tags"], [null], /roles\[0\]\.tags\[0\] must be a non-empty string/],
    ["roles[0].startDate", ["roles", 0, "startDate"], "2025-13", /roles\[0\]\.startDate must be YYYY or YYYY-MM.*"2025-13"/],
    ["roles[1].endDate", ["roles", 1, "endDate"], "Oct 2025", /roles\[1\]\.endDate must be YYYY or YYYY-MM/],
    ["roles[1].endDate order", ["roles", 1, "endDate"], "2019-01", /roles\[1\]\.endDate must not be before startDate/],
    ["education[0].institution", ["education", 0, "institution"], REMOVE, /education\[0\]\.institution must be a non-empty string/],
    ["education[0].endDate", ["education", 0, "endDate"], REMOVE, /education\[0\]\.endDate must be a non-empty string/],
  ])("names %s when it's wrong", (_label, path, value, message) => {
    expect(() => validateExperience(withField(path, value))).toThrow(message);
  });
});

describe("getRoleKey", () => {
  it("differs for two roles at one company that start in the same month", () => {
    const base = getExperience().roles[0];
    if (!base) throw new Error("experience.json has no roles");
    const a ={ ...base, title: "Engineer" };
    const b = { ...base, title: "Tech Lead" };
    expect(getRoleKey(a)).not.toBe(getRoleKey(b));
  });
});
