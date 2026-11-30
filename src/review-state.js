'use strict';

const fs = require('node:fs');
const path = require('node:path');

function stateDirectory(root, create) {
  const dir = path.join(root, '.hit-review');
  if (create) fs.mkdirSync(dir, { recursive: true });
  const stat = fs.lstatSync(dir, { throwIfNoEntry: false });
  if (stat && !stat.isDirectory()) throw Error('.hit-review must be a regular directory.');
  return dir;
}

function readRecord(file) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return undefined;
  if (!stat.isFile()) throw Error('Expected a regular review record: ' + path.basename(file));
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

const validChange = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(value);

function readApproval(root, change) {
  if (change !== undefined && !validChange(change)) throw Error('Invalid change name.');
  const directory = stateDirectory(root, false);
  const current = () => readRecord(path.join(directory, 'intent-approval.json'));
  const named = change && readRecord(path.join(directory, 'approval-' + change + '.json'));
  const approval = named || current();
  if (change && approval?.change !== change) return undefined;
  if (approval && (!Array.isArray(approval.inputs) || (approval.scope !== undefined && !Array.isArray(approval.scope)) || !/^[0-9a-f-]{36}$/.test(approval.id) ||
      (approval.change !== undefined && (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(approval.change) ||
        !/^[a-f0-9]{64}$/.test(approval.planHash))))) {
    throw Error('Invalid approval record.');
  }
  return approval;
}

module.exports = { readApproval, readRecord, stateDirectory, validChange };
