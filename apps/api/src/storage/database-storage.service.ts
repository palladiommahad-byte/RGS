import { createHmac, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService, type BucketName } from './storage.service';

/**
 * Files in PostgreSQL, for hosts without a disk or S3 storage (Vercel): same interface as
 * the S3 storage. Links are signed by the API itself and served by FilesController.
 */
@Injectable()
export class DatabaseStorageService extends StorageService {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  override onApplicationBootstrap(): void {
    // No buckets to create.
  }

  override async ensureBuckets(): Promise<void> {
    // No buckets to create.
  }

  override async put(bucket: BucketName, key: string, body: Buffer, contentType: string): Promise<void> {
    const data = { contentType, body: new Uint8Array(body), createdAt: new Date() };
    await this.prisma.storedFile.upsert({
      where: { bucket_key: { bucket, key } },
      create: { bucket, key, ...data },
      update: data,
    });
  }

  override async get(bucket: BucketName, key: string): Promise<Buffer> {
    const file = await this.prisma.storedFile.findUnique({ where: { bucket_key: { bucket, key } }, select: { body: true } });
    if (!file) throw new Error(`No such file ${bucket}/${key}`);
    return Buffer.from(file.body);
  }

  override async copy(bucket: BucketName, fromKey: string, toKey: string): Promise<void> {
    const file = await this.prisma.storedFile.findUnique({ where: { bucket_key: { bucket, key: fromKey } } });
    if (!file) throw new Error(`No such file ${bucket}/${fromKey}`);
    await this.put(bucket, toKey, Buffer.from(file.body), file.contentType);
  }

  override async delete(bucket: BucketName, keys: (string | null | undefined)[]): Promise<void> {
    const list = keys.filter((k): k is string => !!k);
    if (!list.length) return;
    try {
      await this.prisma.storedFile.deleteMany({ where: { bucket, key: { in: list } } });
    } catch (e) {
      this.logger.warn(`Could not delete files from ${bucket}: ${String(e)}`);
    }
  }

  /** A link to this site (no host: the browser adds it), valid for `ttlSeconds`. */
  override async signedUrl(bucket: BucketName, key: string, ttlSeconds = env().SIGNED_URL_TTL_SECONDS): Promise<string> {
    const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
    const q = new URLSearchParams({ bucket, key, exp: String(exp), sig: sign(bucket, key, exp) });
    return `/api/v1/files?${q.toString()}`;
  }

  override async listOlderThan(bucket: BucketName, prefix: string, before: Date): Promise<string[]> {
    const files = await this.prisma.storedFile.findMany({
      where: { bucket, key: { startsWith: prefix }, createdAt: { lt: before } },
      select: { key: true },
    });
    return files.map((f) => f.key);
  }

  /** The file behind a link made by `signedUrl`, or null when the link is wrong or expired. */
  async open(bucket: string, key: string, exp: number, sig: string): Promise<{ body: Buffer; contentType: string } | null> {
    if (!Number.isSafeInteger(exp) || exp < Date.now() / 1000) return null;
    const expected = Buffer.from(sign(bucket, key, exp));
    const given = Buffer.from(sig);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    const file = await this.prisma.storedFile.findUnique({ where: { bucket_key: { bucket, key } } });
    return file && { body: Buffer.from(file.body), contentType: file.contentType };
  }
}

function sign(bucket: string, key: string, exp: number): string {
  // Prefixed, so a file signature can never be confused with another use of the secret.
  return createHmac('sha256', env().JWT_ACCESS_SECRET).update(JSON.stringify(['file-link', bucket, key, exp])).digest('base64url');
}
