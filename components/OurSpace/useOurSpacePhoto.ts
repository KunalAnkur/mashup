"use client";

import { useState } from "react";
import {
  ourSpaceErrorType,
  useCompleteUploadMutation,
  useStartUploadMutation,
  useUpdateMeMutation,
} from "@/lib/store/api/ourSpaceApi";

/** Longest side sent to the bucket. guardian keeps 512 px, so more would only cost upload time. */
const MAX_SIDE = 1600;

export type PhotoError = "invalid" | "tooMany" | "generic";

/**
 * Shrinks the picked photo in the browser and re-encodes it as JPEG. Re-encoding through a
 * canvas also drops the EXIF block, so the location a phone wrote into the file never leaves
 * the device. Throws for files the browser can't read (HEIC on most desktop browsers).
 */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode"))), "image/jpeg", 0.9),
  );
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const problemOf = (e: unknown): PhotoError => {
  const type = ourSpaceErrorType(e);
  return type === "UPLOAD_LIMIT" ? "tooMany" : type === "PHOTO_INVALID" || type === "PHOTO_TOO_LARGE" ? "invalid" : "generic";
};

/**
 * pick → shrink → post straight to the private bucket → guardian checks and stores it.
 * Resolves with the upload id, or throws a PhotoError.
 */
function usePhotoSender() {
  const [startUpload] = useStartUploadMutation();
  const [completeUpload] = useCompleteUploadMutation();
  return async (kind: "avatar" | "memory_photo", file: File): Promise<string> => {
    let blob: Blob;
    try {
      blob = await shrink(file);
    } catch {
      throw "invalid" as PhotoError;
    }
    try {
      const form = await startUpload({ kind, content_type: "image/jpeg", bytes: blob.size }).unwrap();
      const body = new FormData();
      Object.entries(form.fields).forEach(([name, value]) => body.append(name, value));
      body.append("file", blob, "photo.jpg");
      const posted = await fetch(form.url, { method: "POST", body });
      if (!posted.ok) throw new Error(`upload ${posted.status}`);

      // S3 can take a moment to show a new file; one retry covers it.
      try {
        await completeUpload(form.upload_id).unwrap();
      } catch (e) {
        if (ourSpaceErrorType(e) !== "UPLOAD_NOT_RECEIVED") throw e;
        await wait(1200);
        await completeUpload(form.upload_id).unwrap();
      }
      return form.upload_id;
    } catch (e) {
      throw problemOf(e);
    }
  };
}

/**
 * The photo on "Add a memory". It starts uploading as soon as it is picked, so Save is quick;
 * `preview` is the local picture for the polaroid meanwhile.
 */
export function useMemoryPhoto() {
  const send = usePhotoSender();
  const [state, setState] = useState<{
    file: File;
    preview: string;
    uploadId: string | null;
    busy: boolean;
    error: PhotoError | null;
  } | null>(null);

  const choose = (file: File) => {
    const preview = URL.createObjectURL(file);
    setState((old) => {
      if (old) URL.revokeObjectURL(old.preview);
      return { file, preview, uploadId: null, busy: true, error: null };
    });
    send("memory_photo", file).then(
      (uploadId) => setState((cur) => (cur?.file === file ? { ...cur, uploadId, busy: false } : cur)),
      (error: PhotoError) => setState((cur) => (cur?.file === file ? { ...cur, busy: false, error } : cur)),
    );
  };

  const clear = () =>
    setState((old) => {
      if (old) URL.revokeObjectURL(old.preview);
      return null;
    });

  return { photo: state, choose, clear };
}

/**
 * Your own Our space photo: pick → shrink → post straight to the private bucket → guardian
 * checks it → it becomes your photo. `revertToGoogle` goes back to the Google photo.
 */
export function useOurSpacePhoto() {
  const send = usePhotoSender();
  const [updateMe] = useUpdateMeMutation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PhotoError | null>(null);

  /** Null when the photo is saved, otherwise what went wrong (also kept in `error`). */
  const choose = async (file: File): Promise<PhotoError | null> => {
    setBusy(true);
    setError(null);
    try {
      const uploadId = await send("avatar", file);
      await updateMe({ photo_upload_id: uploadId }).unwrap();
      return null;
    } catch (e) {
      const problem: PhotoError = typeof e === "string" ? (e as PhotoError) : problemOf(e);
      setError(problem);
      return problem;
    } finally {
      setBusy(false);
    }
  };

  const revertToGoogle = async (): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await updateMe({ photo_upload_id: null }).unwrap();
      return true;
    } catch {
      setError("generic");
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { busy, error, choose, revertToGoogle, clearError: () => setError(null) };
}

/** What the file picker offers. HEIC is listed so iPhones can pick it; Safari can read it. */
export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif";
