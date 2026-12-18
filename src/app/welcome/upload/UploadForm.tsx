"use client";

import { useActionState, useState, useTransition } from "react";
import { Field } from "@/components/forms/Field";
import { FormAlert } from "@/components/forms/FormAlert";
import { filesProblem, MAX_FILES } from "@/domain/pilot/files";
import { say } from "@/i18n";
import type { Messages } from "@/i18n/en";
import { uploadReport, type UploadState } from "./actions";

/** Phone photos are several MB: shrink them on the phone before sending, to save data. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function UploadForm({
  m,
  defaultName,
  consentText,
  draftLabel,
  testBuild,
}: {
  m: Messages["upload"];
  defaultName: string;
  consentText: string;
  draftLabel: string;
  testBuild: boolean;
}) {
  const [state, action] = useActionState<UploadState, FormData>(uploadReport, {
    fullName: defaultName,
  });
  const [preparing, startPreparing] = useTransition();
  const [localError, setLocalError] = useState<string | null>(null);
  const errors = state.errors ?? {};
  const fileError = localError ?? errors.files;

  return (
    <form
      noValidate
      className="flex grow flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startPreparing(async () => {
          const chosen = form
            .getAll("files")
            .filter((f): f is File => f instanceof File && f.size > 0);
          const ready = await Promise.all(chosen.map(shrink));
          const problem = filesProblem(
            ready.map((f) => ({ type: f.type, size: f.size })),
            m.errors,
          );
          setLocalError(chosen.length ? problem : null);
          if (problem && chosen.length) return;
          form.delete("files");
          for (const f of ready) form.append("files", f);
          action(form);
        });
      }}
    >
      <FormAlert message={state.error} />
      <Field
        id="fullName"
        name="fullName"
        label={m.nameLabel}
        autoComplete="name"
        defaultValue={state.fullName}
        hint={m.nameHint}
        error={errors.fullName}
        required
      />
      <div className="flex flex-col gap-2">
        <label htmlFor="files" className="text-[15px] font-extrabold">
          {m.fileLabel}
        </label>
        <input
          id="files"
          name="files"
          type="file"
          multiple
          accept="application/pdf,image/jpeg,image/png,image/webp"
          aria-describedby={`files-hint${fileError ? " files-error" : ""}`}
          aria-invalid={fileError ? true : undefined}
          className="rounded-[18px] bg-page p-4 text-sm file:mr-3 file:min-h-11 file:rounded-full file:border-0 file:bg-ink file:px-4 file:font-extrabold file:text-white"
        />
        <span id="files-hint" className="text-[13px] leading-snug text-muted">
          {say(m.fileHint, { max: MAX_FILES })}
        </span>
        {fileError && (
          <span id="files-error" role="alert" className="text-sm font-semibold text-[#a13b00]">
            {fileError}
          </span>
        )}
      </div>
      {testBuild && (
        <p className="rounded-[18px] border-2 border-dashed border-violet bg-violet-light px-4 py-3 text-[13px] leading-snug">
          <strong>{m.testBuild}</strong> {m.testBuildNote}
        </p>
      )}
      <div className="flex flex-col gap-1">
        <label
          htmlFor="consent"
          className="flex cursor-pointer items-start gap-3 py-1 text-sm leading-relaxed"
        >
          <input
            id="consent"
            name="consent"
            type="checkbox"
            value="yes"
            aria-describedby={errors.consent ? "consent-error" : undefined}
            className="mt-0.5 size-6 shrink-0 accent-ink"
          />
          <span>{consentText}</span>
        </label>
        <span className="pl-9 text-xs font-semibold text-muted">{draftLabel}</span>
        {errors.consent && (
          <span
            id="consent-error"
            role="alert"
            className="pl-9 text-sm font-semibold text-[#a13b00]"
          >
            {errors.consent}
          </span>
        )}
      </div>
      <div className="grow" />
      <button
        type="submit"
        disabled={preparing}
        aria-disabled={preparing}
        className="flex min-h-[58px] w-full items-center justify-center rounded-full bg-brand px-6 text-[17px] font-extrabold text-ink disabled:opacity-70"
      >
        {preparing ? m.sending : m.share}
      </button>
    </form>
  );
}
