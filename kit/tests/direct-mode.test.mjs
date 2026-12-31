// B166.1: the direct mode rules say how it turns on and off and what still stops; the line and title match flucastr-state.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');

const autonomy = read('kit/directives/autonomy.md');
const section = autonomy.match(/^## Direct mode\n([\s\S]*?)(?=^## |(?![\s\S]))/m)?.[1];
assert.ok(section, 'autonomy.md lacks the "Direct mode" section');

const needs = (pattern, what) => assert.match(section, pattern, `"Direct mode" does not say ${what}`);
needs(/Take <ID> in direct mode.*any language.*approval/, 'that the phrase is the approval, in any language');
needs(/documented base branch/, 'which base branch is approved');
needs(/adding the line `Direct mode: on`.*docs\/tasks\/<ID>\.md/, 'how it turns on');
needs(/Turn off direct mode.*removes that line.*closing the task/, 'how it turns off');
needs(/wording and behaviour.*recommendation.*`Ruling`.*final report/, 'what it decides and where it shows');
needs(/still stops.*"Stop and ask only when"/, 'that the stop list still applies');
needs(/visual difference/, 'that a visual difference still stops');
needs(/undocumented base branch/, 'that an undocumented base still stops');
needs(/uncommitted product changes of another task/, "that another task's changes still stop");
needs(/New tasks are only proposed/, 'that new tasks are only proposed');

// B165.3: the branch rule does not ask again for a documented base in direct mode.
const p4 = read('kit/directives/planner.md').split('\n').find((line) => line.startsWith('§P4 '));
assert.match(p4 ?? '', /in direct mode.*U34 is that confirmation.*without asking/, 'planner.md §P4 still asks for the base in direct mode');

// flucastr-state reads the same line and points to the same title.
const state = read('kit/bin/flucastr-state');
assert.ok(state.includes("'Direct mode: on'"), 'flucastr-state does not read the line the rules write');
assert.ok(state.includes('follow "Direct mode" in the kit\'s autonomy directive'), 'flucastr-state does not point to the section');

console.log('direct mode rules: on, off and stops checked (not a real model session)');
