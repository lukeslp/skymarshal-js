/**
 * DeletionManager - Safe deletion workflows for Bluesky content
 *
 * Provides controlled deletion of content from Bluesky with:
 * - Rejection of pending confirmation and unsupported backup requests
 * - Batch processing with progress tracking
 * - Graceful error handling
 * - AT-URI parsing and validation
 *
 * @module managers/deletion
 */

import { AuthManager } from './auth.js';
import { isValidAtUri } from '../utils/validation.js';
import type { ContentItem, ContentType } from '../models/index.js';

/**
 * Options for deletion operations
 */
export interface DeletionOptions {
  /** Reject deletion until the caller confirms externally and sets this to false */
  confirmationRequired?: boolean;
  /** Delete from remote Bluesky server; false performs no deletion */
  deleteFromRemote?: boolean;
  /** Unsupported: true rejects before deletion; create and save backups externally */
  createBackup?: boolean;
  /** Reserved for backup integration; currently unused */
  backupName?: string;
}

/**
 * Result of a deletion operation
 */
export interface DeletionResult {
  /** Number of items successfully deleted */
  success: number;
  /** Number of items that failed to delete */
  failed: number;
  /** Array of errors encountered */
  errors: Array<{ uri: string; error: string }>;
  /** Reserved for backup integration; currently never set */
  backupId?: string;
}

/**
 * Parsed AT-URI components
 */
export interface ParsedAtUri {
  /** Repository DID */
  repo: string;
  /** Collection name */
  collection: string;
  /** Record key */
  rkey: string;
}

/**
 * Custom error for validation failures
 * @deprecated Use SkymarshalValidationError from '@skymarshal/sdk' instead
 */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Custom error for network failures
 * @deprecated Use SkymarshalNetworkError from '@skymarshal/sdk' instead
 */
export class NetworkError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number
  ) {
    super(message);
    this.name = 'NetworkError';
  }
}

/**
 * Deletion Manager
 *
 * Handles remote deletion with batch operations and progress tracking.
 * Confirmation and backup creation must be handled by the caller.
 *
 * @example
 * ```ts
 * const auth = new AuthManager();
 * await auth.login('user.bsky.social', 'app-password');
 *
 * const deletion = new DeletionManager(auth);
 *
 * // After confirmation and saving any required backup externally
 * const result = await deletion.safeDelete(uri, {
 *   confirmationRequired: false,
 *   createBackup: false,
 *   deleteFromRemote: true
 * });
 *
 * // Batch delete with progress
 * await deletion.batchDelete(uris, (progress) => {
 *   console.log(`${Math.round(progress * 100)}% complete`);
 * });
 * ```
 */
export class DeletionManager {
  /**
   * Create a new DeletionManager
   *
   * @param auth - Authenticated AuthManager instance
   */
  constructor(private auth: AuthManager) {}

  /**
   * Parse AT-URI into components
   *
   * @param uri - AT-URI to parse (e.g., at://did:plc:xyz/app.bsky.feed.post/abc)
   * @returns Parsed components
   * @throws ValidationError if URI format is invalid
   *
   * @example
   * ```ts
   * parseAtUri('at://did:plc:xyz123/app.bsky.feed.post/abc456')
   * // { repo: 'did:plc:xyz123', collection: 'app.bsky.feed.post', rkey: 'abc456' }
   * ```
   */
  parseAtUri(uri: string): ParsedAtUri {
    if (!isValidAtUri(uri)) {
      throw new ValidationError('Invalid AT-URI format');
    }

    const match = uri.match(/^at:\/\/([^/]+)\/([^/]+)\/([^/]+)$/);
    if (!match) {
      throw new ValidationError('Invalid AT-URI format');
    }

    return {
      repo: match[1],
      collection: match[2],
      rkey: match[3],
    };
  }

  /**
   * Delete a single item from remote Bluesky server
   *
   * Requires authentication. Parses AT-URI and calls the deleteRecord API.
   *
   * @param uri - AT-URI of the item to delete
   * @throws Error if not authenticated
   * @throws ValidationError if URI format is invalid
   * @throws NetworkError if API request fails
   *
   * @example
   * ```ts
   * await deleteFromRemote('at://did:plc:xyz/app.bsky.feed.post/abc')
   * ```
   */
  async deleteFromRemote(uri: string): Promise<void> {
    // Check authentication
    if (!this.auth.isAuthenticated()) {
      throw new Error('Authentication required for remote deletion');
    }

    // Parse AT-URI
    const { repo, collection, rkey } = this.parseAtUri(uri);

    try {
      // Use the BskyAgent to delete the record
      await this.auth.agent.com.atproto.repo.deleteRecord({
        repo,
        collection,
        rkey,
      });
    } catch (error) {
      // Handle 404 gracefully (already deleted)
      if (error && typeof error === 'object' && 'status' in error && error.status === 404) {
        return; // Already deleted, consider it successful
      }

      throw new NetworkError(
        `Failed to delete from remote: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error && typeof error === 'object' && 'status' in error
          ? (error.status as number)
          : undefined
      );
    }
  }

  /**
   * Delete multiple items from remote server with progress tracking
   *
   * Processes deletions sequentially without confirmation or automatic backup.
   * Calls progress callback after each item.
   *
   * @param uris - Array of AT-URIs to delete
   * @param onProgress - Optional callback for progress updates (0-1)
   * @returns Deletion result with success/failure counts
   *
   * @example
   * ```ts
   * await batchDelete(
   *   uris,
   *   (progress) => console.log(`${Math.round(progress * 100)}% complete`)
   * )
   * ```
   */
  async batchDelete(
    uris: string[],
    onProgress?: (progress: number) => void
  ): Promise<DeletionResult> {
    const result: DeletionResult = {
      success: 0,
      failed: 0,
      errors: [],
    };

    if (!uris || uris.length === 0) {
      return result;
    }

    let processed = 0;

    for (const uri of uris) {
      try {
        await this.deleteFromRemote(uri);
        result.success++;
      } catch (error) {
        result.failed++;
        result.errors.push({
          uri,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }

      processed++;

      // Call progress callback
      if (onProgress) {
        onProgress(processed / uris.length);
      }
    }

    return result;
  }

  /**
   * Delete only when no confirmation or automatic backup is requested
   *
   * The caller must obtain confirmation and save any required backup externally.
   * Pending confirmation and unsupported backup requests reject before deletion.
   *
   * @param uri - AT-URI of the item to delete
   * @param options - Deletion options
   * @returns Deletion result
   * @throws ValidationError if confirmationRequired or createBackup is true
   *
   * @example
   * ```ts
   * // After confirmation and saving any required backup externally
   * await safeDelete(uri, {
   *   confirmationRequired: false,
   *   createBackup: false,
   *   deleteFromRemote: true
   * })
   * ```
   */
  async safeDelete(uri: string, options: DeletionOptions = {}): Promise<DeletionResult> {
    const { confirmationRequired = false, createBackup = false, deleteFromRemote = true } = options;

    if (confirmationRequired) {
      throw new ValidationError('Confirmation is required before deletion; confirm externally and set confirmationRequired to false');
    }
    if (createBackup) {
      throw new ValidationError('Automatic backup creation is not supported; create and save a backup externally before deletion');
    }

    const result: DeletionResult = {
      success: 0,
      failed: 0,
      errors: [],
    };

    // Delete from remote if requested
    if (deleteFromRemote) {
      try {
        await this.deleteFromRemote(uri);
        result.success = 1;
      } catch (error) {
        result.failed = 1;
        result.errors.push({
          uri,
          error: `Remote deletion failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        });
      }
    }

    return result;
  }

  /**
   * Preview deletion without executing (dry run)
   *
   * Returns what would be deleted without actually deleting anything.
   * Useful for confirmation dialogs.
   *
   * @param items - Content items to preview deletion for
   * @returns Preview object with counts and estimates
   *
   * @example
   * ```ts
   * const preview = previewDeletion(items);
   * console.log(`Will delete ${preview.count} items: ${preview.breakdown.posts} posts, ${preview.breakdown.likes} likes`);
   * ```
   */
  previewDeletion(items: ContentItem[]): {
    count: number;
    breakdown: {
      posts: number;
      replies: number;
      likes: number;
      reposts: number;
      comments: number;
      all: number;
    };
  } {
    const preview = {
      count: items.length,
      breakdown: {
        posts: 0,
        replies: 0,
        likes: 0,
        reposts: 0,
        comments: 0,
        all: 0,
      },
    };

    items.forEach((item) => {
      const type = item.contentType;

      // Map ContentType to breakdown keys
      if (type === 'posts') {
        preview.breakdown.posts++;
      } else if (type === 'replies') {
        preview.breakdown.replies++;
      } else if (type === 'likes') {
        preview.breakdown.likes++;
      } else if (type === 'reposts') {
        preview.breakdown.reposts++;
      } else if (type === 'comments') {
        preview.breakdown.comments++;
      } else if (type === 'all') {
        preview.breakdown.all++;
      }
    });

    return preview;
  }
}

export default DeletionManager;
