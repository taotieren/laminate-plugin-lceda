import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ProtocolError,
  connect,
  createEnvelope,
  disconnect,
  execute,
  initialize,
  readLcedaContext,
  registerLaminateApi,
} from '../dist/index.js';

test('initialize reports read-only capabilities', async () => {
  const capabilities = await initialize();
  assert.deepEqual(capabilities, {
    features: ['health', 'project_info'],
    supportsWrite: false,
  });
});

test('execute sends a validated envelope and returns data', async () => {
  let received;
  connect({
    async call(envelope) {
      received = envelope;
      return { data: { ok: true } };
    },
  });
  const result = await execute('project_info', { path: '/tmp/demo.eprj3' });
  assert.deepEqual(result, { ok: true });
  assert.equal(received.schema_version, '0.1.0');
  assert.equal(received.command.name, 'project_info');
  assert.deepEqual(received.params, { path: '/tmp/demo.eprj3' });
  assert.equal(received.dry_run, false);
  disconnect();
});

test('execute rejects unknown commands before transport', async () => {
  await assert.rejects(
    () => execute('drop_database', {}),
    (error) => error instanceof ProtocolError && error.code === -32602,
  );
});

test('execute requires a connected transport', async () => {
  disconnect();
  await assert.rejects(
    () => execute('health'),
    (error) => error instanceof ProtocolError && error.code === -32000,
  );
});

test('createEnvelope rejects unsafe params', () => {
  const unsafe = JSON.parse('{"__proto__":{}}');
  assert.throws(
    () => createEnvelope('health', unsafe, 'x'),
    (error) => error instanceof ProtocolError && error.code === -32602,
  );
});

test('readLcedaContext extracts project and page names', async () => {
  const eda = {
    dmt_Project: {
      async getCurrentProjectInfo() {
        return { uuid: 'project-1' };
      },
    },
    dmt_Schematic: {
      async getAllSchematicsInfo() {
        return [{ name: 'Main', page: [{ name: 'Sheet1' }] }];
      },
    },
  };
  assert.deepEqual(await readLcedaContext(eda), {
    projectId: 'project-1',
    schematicName: 'Main',
    pageName: 'Sheet1',
  });
});

test('readLcedaContext rejects unavailable editor APIs', async () => {
  await assert.rejects(() => readLcedaContext({}), /document APIs are unavailable/);
});

test('registerLaminateApi exposes external entry points', () => {
  const registered = [];
  const eda = {
    sys_ExternalApi: {
      register(namespace, name, callFn) {
        registered.push({ namespace, name, callFn });
      },
    },
  };
  const result = registerLaminateApi(eda);
  assert.equal(result.namespace, 'laminate');
  assert.deepEqual(
    registered.map((entry) => entry.name),
    ['initialize', 'execute', 'readContext'],
  );
  assert.ok(registered.every((entry) => typeof entry.callFn === 'function'));
});

test('registerLaminateApi rejects missing external API', () => {
  assert.throws(() => registerLaminateApi({}), /sys_ExternalApi.register is unavailable/);
});
