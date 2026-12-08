import test from 'node:test';import assert from 'node:assert/strict';import {resolveMode} from './mode.mjs';
test('offline build ignores account query',()=>{for(const query of ['', '?mode=account','?mode=local','?mode=account&other=1'])assert.equal(resolveMode(query),'local')});
test('server capability must be explicit',()=>{assert.equal(resolveMode('?mode=account',true),'account');assert.equal(resolveMode('',true),'local');assert.equal(resolveMode('?mode=account','true'),'local')});
