import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AuthManager } from '../auth.js';
import { DeletionManager } from '../deletion.js';

const uri = 'at://did:plc:test/app.bsky.feed.post/123';

function setup() {
  const deleted: unknown[] = [];
  const auth = {
    isAuthenticated: () => true,
    agent: {
      com: {
        atproto: {
          repo: {
            deleteRecord: async (record: unknown) => { deleted.push(record); },
          },
        },
      },
    },
  } as unknown as AuthManager;
  return { manager: new DeletionManager(auth), deleted };
}

describe('DeletionManager.safeDelete', () => {
  it('rejects pending confirmation before calling the deletion API', async () => {
    const { manager, deleted } = setup();
    await assert.rejects(manager.safeDelete(uri, { confirmationRequired: true }), {
      name: 'ValidationError',
      message: /Confirmation is required/,
    });
    assert.deepStrictEqual(deleted, []);
  });

  it('rejects automatic backup requests before calling the deletion API', async () => {
    const { manager, deleted } = setup();
    await assert.rejects(manager.safeDelete(uri, { createBackup: true }), {
      name: 'ValidationError',
      message: /Automatic backup creation is not supported/,
    });
    assert.deepStrictEqual(deleted, []);
  });

  it('rejects combined confirmation and backup requests without deleting', async () => {
    const { manager, deleted } = setup();
    await assert.rejects(manager.safeDelete(uri, {
      confirmationRequired: true,
      createBackup: true,
    }));
    assert.deepStrictEqual(deleted, []);
  });

  it('deletes when the caller explicitly clears both safeguards', async () => {
    const { manager, deleted } = setup();
    const result = await manager.safeDelete(uri, {
      confirmationRequired: false,
      createBackup: false,
    });
    assert.deepStrictEqual(result, { success: 1, failed: 0, errors: [] });
    assert.deepStrictEqual(deleted, [{
      repo: 'did:plc:test', collection: 'app.bsky.feed.post', rkey: '123',
    }]);
  });

  it('preserves default remote deletion', async () => {
    const { manager, deleted } = setup();
    const result = await manager.safeDelete(uri);
    assert.strictEqual(result.success, 1);
    assert.strictEqual(deleted.length, 1);
  });

  it('makes no remote deletion when deleteFromRemote is false', async () => {
    const { manager, deleted } = setup();
    const result = await manager.safeDelete(uri, { deleteFromRemote: false });
    assert.deepStrictEqual(result, { success: 0, failed: 0, errors: [] });
    assert.deepStrictEqual(deleted, []);
  });
});
