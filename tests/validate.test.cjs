"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const board = require("../js/leaderboard.js");

const root = path.join(__dirname, "..");
const shipped = JSON.parse(fs.readFileSync(path.join(root, "data", "leaderboard.json"), "utf8"));

function validBase() {
  return {
    last_crack_date: null,
    launch_date: "2026-01-01T00:00:00Z",
    last_update: "2026-12-09T00:00:00Z",
    current_release: "v13.1",
    full_breaks: [],
    partial_breaks: [],
    citations: [],
    pending_claims: [],
    hash_timestamps: [],
    downloads: []
  };
}

function fullBreak(handle) {
  return {
    handle: handle,
    summary: "Shown in a test fixture.",
    method_class: "fixture-method",
    awarded_at: "2026-06-01T00:00:00Z",
    writeup_sha256: "ab".repeat(32),
    writeup_url: null,
    payout_note: null
  };
}

const tests = [];
function test(name, fn) {
  tests.push([name, fn]);
}

test("shipped file is valid and has no warnings", function () {
  const result = board.validate(shipped);
  assert.strictEqual(result.ok, true, result.errors.join("; "));
  assert.deepStrictEqual(result.warnings, []);
  assert.strictEqual(result.data.current_release, "v13.1");
  assert.strictEqual(result.data.launch_date, "2026-12-11T00:00:00Z");
  assert.strictEqual(
    board.formatUtc(board.nextCheckIn(Date.parse(result.data.launch_date), Date.parse("2026-12-11T18:00:00Z"))),
    "11 Jun 2027, 00:00 UTC"
  );
  assert.strictEqual(result.data.last_crack_date, null);
  assert.deepStrictEqual(result.data.full_breaks, []);
  assert.deepStrictEqual(result.data.partial_breaks, []);
  assert.deepStrictEqual(result.data.citations, []);
  assert.deepStrictEqual(result.data.pending_claims, []);
  assert.deepStrictEqual(result.data.hash_timestamps, []);
  assert.strictEqual(result.data.downloads.length, 2);
  assert.strictEqual(
    result.data.downloads[0].label,
    "XD Fleet v13.1 challenge save (locked with a strong random phrase)"
  );
  assert.strictEqual(result.data.downloads[0].file, "downloads/xd-fleet-v13.1-challenge.json");
  assert.strictEqual(
    result.data.downloads[0].sha256,
    "cbca0cde19d2624b6be18910c571d1f5e71e4c88ca8210f839982d33a5521173"
  );
  assert.strictEqual(
    board.safeHref(result.data.downloads[0].file, "https://pionymous.github.io/"),
    "downloads/xd-fleet-v13.1-challenge.json"
  );
  assert.strictEqual(
    result.data.downloads[1].label,
    "XD Fleet v13.1 game, public source release"
  );
  assert.strictEqual(result.data.downloads[1].file, "downloads/XD-Fleet-v13.1-public.zip");
  assert.strictEqual(
    result.data.downloads[1].sha256,
    "422d92222b40701ed73ca5723c80ebdba64937fa235b31dbfe5bbe453a443123"
  );
  assert.strictEqual(
    board.safeHref(result.data.downloads[1].file, "https://pionymous.github.io/"),
    "downloads/XD-Fleet-v13.1-public.zip"
  );
  assert.ok(!/PLACEHOLDER/i.test(JSON.stringify(shipped)));
});

test("null last_crack_date counts from launch_date", function () {
  const origin = board.crackOrigin(validBase(), Date.parse("2026-12-09T00:00:00Z"));
  assert.strictEqual(origin.source, "launch");
  assert.strictEqual(origin.ms, Date.parse("2026-01-01T00:00:00Z"));
  assert.strictEqual(origin.future, false);
});

test("a last_crack_date counts from that instant", function () {
  const data = validBase();
  data.last_crack_date = "2026-11-01T12:00:00Z";
  const origin = board.crackOrigin(data, Date.parse("2026-12-09T00:00:00Z"));
  assert.strictEqual(origin.source, "last_crack");
  assert.strictEqual(origin.ms, Date.parse("2026-11-01T12:00:00Z"));
});

test("elapsed time splits into days, hours, minutes, and seconds", function () {
  const parts = board.splitElapsed(90061000);
  assert.deepStrictEqual(parts, { days: 1, hours: 1, minutes: 1, seconds: 1 });
  assert.deepStrictEqual(board.splitElapsed(-50), { days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test("a non-object file is malformed", function () {
  const result = board.validate(["nope"]);
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors[0].indexOf("JSON object") !== -1);
});

test("a missing launch date is malformed", function () {
  const data = validBase();
  delete data.launch_date;
  const result = board.validate(data);
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some(function (error) { return error.indexOf("launch_date") !== -1; }));
});

test("a bad last_crack_date is malformed", function () {
  const data = validBase();
  data.last_crack_date = "next tuesday";
  const result = board.validate(data);
  assert.strictEqual(result.ok, false);
});

test("extra full breaks are dropped with a warning", function () {
  const data = validBase();
  data.full_breaks = [fullBreak("A"), fullBreak("B"), fullBreak("C"), fullBreak("D")];
  const result = board.validate(data);
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.data.full_breaks.length, 3);
  assert.strictEqual(result.data.full_breaks[2].handle, "C");
  assert.ok(result.warnings.some(function (warning) { return warning.indexOf("full_breaks") !== -1; }));
  assert.strictEqual(data.full_breaks.length, 4);
});

test("a bad partial entry is skipped", function () {
  const data = validBase();
  data.partial_breaks = [
    { handle: "MARK", summary: "Real shape.", severity: "high" },
    { handle: "MARK", summary: "Too low.", severity: "low" }
  ];
  const result = board.validate(data);
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.data.partial_breaks.length, 1);
  assert.ok(result.warnings.some(function (warning) { return warning.indexOf("severity") !== -1; }));
});

test("the next check-in is six months after launch, then every six months", function () {
  const launch = Date.parse("2026-01-01T00:00:00Z");
  assert.strictEqual(
    board.nextCheckIn(launch, Date.parse("2026-03-01T00:00:00Z")),
    Date.parse("2026-07-01T00:00:00Z")
  );
  assert.strictEqual(
    board.nextCheckIn(launch, Date.parse("2026-07-01T00:00:00Z")),
    Date.parse("2027-01-01T00:00:00Z")
  );
  assert.strictEqual(
    board.nextCheckIn(launch, Date.parse("2026-12-11T12:00:00Z")),
    Date.parse("2027-01-01T00:00:00Z")
  );
  assert.strictEqual(
    board.addMonthsUtc(Date.parse("2026-08-31T00:00:00Z"), 6),
    Date.parse("2027-02-28T00:00:00Z")
  );
});

test("a pending claim with a bad date is skipped", function () {
  const data = validBase();
  data.pending_claims = [
    { sha256: "ab".repeat(32), received_date: "2026-04-01T00:00:00Z", status: "received" },
    { sha256: "cd".repeat(32), received_date: "soon", status: "received" }
  ];
  const result = board.validate(data);
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.data.pending_claims.length, 1);
  assert.ok(result.warnings.some(function (warning) { return warning.indexOf("received_date") !== -1; }));
});

test("pending_claims must be an array", function () {
  const data = validBase();
  delete data.pending_claims;
  const result = board.validate(data);
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.some(function (error) { return error.indexOf("pending_claims") !== -1; }));
});

test("a short hash warns and stays", function () {
  const data = validBase();
  data.hash_timestamps = [{
    sha256: "abcd",
    posted_at: "2026-02-01T00:00:00Z",
    status: "posted"
  }];
  const result = board.validate(data);
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.data.hash_timestamps.length, 1);
  assert.ok(result.warnings.some(function (warning) { return warning.indexOf("64 hexadecimal") !== -1; }));
});

test("placeholder hashes do not warn", function () {
  const data = validBase();
  data.hash_timestamps = [{
    sha256: "PLACEHOLDER — replace with a 64-character hexadecimal SHA-256",
    posted_at: "2026-01-01T00:00:00Z",
    status: "PLACEHOLDER — example row, not a real post"
  }];
  data.downloads = [{
    label: "PLACEHOLDER — example download",
    file: "PLACEHOLDER-example.bin",
    sha256: "PLACEHOLDER — replace with the file's 64-character hexadecimal SHA-256"
  }];
  const result = board.validate(data);
  assert.strictEqual(result.ok, true);
  assert.deepStrictEqual(result.warnings, []);
});

test("only http and https write-up URLs are linkable", function () {
  const base = "https://pionymous.example/board/";
  assert.strictEqual(board.safeHref("javascript:alert(1)", base), null);
  assert.strictEqual(board.safeHref("data:text/html,hi", base), null);
  assert.strictEqual(board.safeHref("notes/writeup.html", base), "notes/writeup.html");
  assert.strictEqual(
    board.safeHref("https://example.test/writeup", base),
    "https://example.test/writeup"
  );
});

test("reward amounts stay in slot order", function () {
  assert.deepStrictEqual(board.FULL_SLOTS.map(function (slot) { return slot.usd; }), [100, 50, 25]);
  assert.deepStrictEqual(
    board.PARTIAL_COLOURS.map(function (colour) { return colour.name; }),
    ["Red", "Orange", "Yellow", "Green", "Blue", "Indigo", "Violet"]
  );
});

let failed = 0;
tests.forEach(function (entry) {
  try {
    entry[1]();
    console.log("ok  " + entry[0]);
  } catch (err) {
    failed += 1;
    console.error("FAIL " + entry[0]);
    console.error(err);
  }
});

if (failed) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log(tests.length + " passed");
