import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { DeletionManager } from '../deletion.js';
describe('DeletionManager', () => {
    const uri = 'at://did:plc:owner/app.bsky.feed.post/3jzfcijpj2z2a';
    let deleteCalls;
    let manager;
    beforeEach(() => {
        deleteCalls = 0;
        const auth = {
            isAuthenticated: () => true,
            agent: {
                com: {
                    atproto: {
                        repo: {
                            deleteRecord: async () => { deleteCalls++; },
                        },
                    },
                },
            },
        };
        manager = new DeletionManager(auth);
    });
    describe('safeDelete', () => {
        it('should wait for confirmation before deleting or reporting a backup failure', async () => {
            const result = await manager.safeDelete(uri, {
                confirmationRequired: true,
                createBackup: true,
            });
            assert.strictEqual(deleteCalls, 0);
            assert.deepStrictEqual(result, { success: 0, failed: 0, errors: [] });
        });
        it('should report a failure and skip deletion when a requested backup is unavailable', async () => {
            const result = await manager.safeDelete(uri, { createBackup: true });
            assert.strictEqual(deleteCalls, 0);
            assert.strictEqual(result.success, 0);
            assert.strictEqual(result.failed, 1);
            assert.deepStrictEqual(result.errors, [{ uri, error: 'Backup creation is unavailable' }]);
        });
    });
});
//# sourceMappingURL=deletion.test.js.map