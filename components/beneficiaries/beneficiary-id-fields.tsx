import { useState } from "react";
import { Camera, Upload } from "lucide-react";

const maxImageBytes = 1024 * 1024;

async function resizeIdImage(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return null;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
  } finally {
    bitmap.close();
  }
}

const sides = [
  { name: "idFront", label: "Front of ID" },
  { name: "idBack", label: "Back of ID" },
] as const;

function IdImageField({ name, label, error }: { name: typeof sides[number]["name"]; label: string; error?: string }) {
  const [camera, setCamera] = useState(false);
  const [message, setMessage] = useState("");

  async function prepareImage(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.setCustomValidity("");
    setMessage("");
    if (!file || file.size <= maxImageBytes) return;
    input.setCustomValidity("Preparing the ID image. Please wait.");
    setMessage("Preparing the ID image…");
    const resized = await resizeIdImage(file).catch(() => null);
    if (!input.isConnected || input.files?.[0] !== file) return;
    if (!resized || resized.size > maxImageBytes) {
      const errorMessage = "Choose a JPEG, PNG, or WebP image that is 1 MB or smaller.";
      input.setCustomValidity(errorMessage);
      setMessage(errorMessage);
      return;
    }
    const files = new DataTransfer();
    files.items.add(new File([resized], `${name}.jpg`, { type: "image/jpeg" }));
    input.files = files.files;
    input.setCustomValidity("");
    setMessage("Image resized and ready to save.");
  }
  return (
    <div className="rounded-xl border border-[#D9E5F5] bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={name} className="text-sm font-semibold text-[#172B4D]">{label}</label>
        <button
          type="button"
          aria-pressed={camera}
          onClick={() => {
            setMessage("");
            setCamera((current) => !current);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9E5F5] px-2 py-1 text-xs font-semibold text-[#0B4599] hover:bg-blue-50"
        >
          {camera ? <Upload className="size-3.5" aria-hidden="true" /> : <Camera className="size-3.5" aria-hidden="true" />}
          {camera ? "Switch to upload" : "Switch to camera"}
        </button>
      </div>
      <label className="mt-2 block text-xs text-slate-600" htmlFor={name}>{camera ? "Capture with the device camera" : "Choose an image from your device"}</label>
      <input
        key={camera ? "camera" : "upload"}
        id={name}
        name={name}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture={camera ? "environment" : undefined}
        onChange={(event) => void prepareImage(event.currentTarget)}
        aria-describedby={error ? `${name}-error` : undefined}
        className="mt-2 block w-full rounded-lg border border-[#D9E5F5] p-2 text-xs text-slate-700"
      />
      {message && <p role="status" className="mt-2 text-xs text-slate-600">{message}</p>}
      {error && <p id={`${name}-error`} className="mt-2 text-xs font-medium text-rose-700">{error}</p>}
    </div>
  );
}

export function BeneficiaryIdFields({ fieldErrors }: { fieldErrors?: Record<string, string> }) {
  return (
    <fieldset className="mt-6 border-t border-[#D9E5F5] pt-4">
      <h3 className="text-base font-bold text-[#0B1A3E]">Valid ID images</h3>
      <p className="mt-1 text-xs text-slate-600">Optional. Upload or capture either side. JPEG, PNG, or WebP, up to 1 MB per image.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {sides.map(({ name, label }) => <IdImageField key={name} name={name} label={label} error={fieldErrors?.[name]} />)}
      </div>
    </fieldset>
  );
}
