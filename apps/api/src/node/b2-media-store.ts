import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { extname } from "node:path";
import type { ByteRange, MediaStore } from "../types";
import { CONTENT_TYPES } from "./file-media-store";

type Options = {
  /** The endpoint from the bucket details, for example s3.us-west-004.backblazeb2.com (no https://). */
  endpoint: string;
  keyId: string;
  applicationKey: string;
  bucket: string;
  /** Set for S3 services other than B2 (Cloudflare R2 uses "auto"). When missing, the region comes from a B2 endpoint. */
  region?: string;
};

/**
 * Media files in a Backblaze B2 bucket, through its S3-compatible API. Files stay in the bucket after a restart,
 * and the API still serves them, so the website's links do not change.
 */
export function b2MediaStore(options: Options): MediaStore {
  // Accept the endpoint with or without "https://" and a trailing slash.
  options = { ...options, endpoint: options.endpoint.trim().replace(/^https?:\/\//, "").replace(/\/+$/, "") };
  // B2's region is the part of the endpoint between "s3." and ".backblazeb2.com", for example us-west-004.
  const region = options.region ?? /^s3\.([a-z0-9-]+)\.backblazeb2\.com$/.exec(options.endpoint)?.[1];
  if (!region) throw new Error("B2_ENDPOINT must look like s3.us-west-004.backblazeb2.com");

  const client = new S3Client({
    region,
    endpoint: `https://${options.endpoint}`,
    credentials: { accessKeyId: options.keyId, secretAccessKey: options.applicationKey },
  });

  const contentType = (key: string) => CONTENT_TYPES[extname(key)] ?? "application/octet-stream";

  return {
    async put(key, data) {
      await client.send(new PutObjectCommand({ Bucket: options.bucket, Key: key, Body: new Uint8Array(data), ContentType: contentType(key) }));
    },

    async size(key) {
      try {
        const head = await client.send(new HeadObjectCommand({ Bucket: options.bucket, Key: key }));
        return head.ContentLength ?? null;
      } catch {
        return null;
      }
    },

    async get(key, range?: ByteRange) {
      try {
        const head = await client.send(new HeadObjectCommand({ Bucket: options.bucket, Key: key }));
        const object = await client.send(
          new GetObjectCommand({ Bucket: options.bucket, Key: key, Range: range ? `bytes=${range.start}-${range.end}` : undefined }),
        );
        if (!object.Body) return null;
        return {
          body: object.Body.transformToWebStream(),
          size: head.ContentLength ?? 0,
          contentType: head.ContentType ?? contentType(key),
          etag: head.ETag ?? `"${key}"`,
        };
      } catch {
        return null;
      }
    },

    async list() {
      const names: string[] = [];
      let token: string | undefined;
      do {
        const page = await client.send(new ListObjectsV2Command({ Bucket: options.bucket, ContinuationToken: token }));
        for (const item of page.Contents ?? []) if (item.Key) names.push(item.Key);
        token = page.IsTruncated ? page.NextContinuationToken : undefined;
      } while (token);
      return names;
    },

    async delete(key) {
      await client.send(new DeleteObjectCommand({ Bucket: options.bucket, Key: key }));
    },
  };
}
