"use client";

export type Attachment = { id: number; field: string; fileName: string; size: number };

type Props = {
  id: string;
  label: string;
  accept?: string;
  files: File[];
  existing: Attachment[];
  disabled?: boolean;
  onFiles: (f: File[]) => void;
  onRemoveExisting?: (id: number) => void;
};

export default function FileUpload({ id, label, accept = ".jpg,.jpeg,.png,.pdf", files, existing, disabled, onFiles, onRemoveExisting }: Props) {
  return (
    <div className="w-full">
      {!disabled && (
        <div className="flex items-center gap-2">
          <label htmlFor={id} className="btn btn-line cursor-pointer">
            파일 선택
          </label>
          <input
            id={id}
            aria-label={label}
            type="file"
            multiple
            accept={accept}
            className="sr-only"
            onChange={(e) => {
              onFiles([...files, ...Array.from(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
          <span className="text-[12px] text-gray-500">jpg · png · pdf, 10MB 이하</span>
        </div>
      )}
      <ul className="mt-1.5 space-y-1 text-[13px]">
        {existing.map((a) => (
          <li key={a.id} className="flex items-center gap-2">
            <a className="text-brand hover:underline" href={`/api/files/${a.id}`} download>
              📎 {a.fileName}
            </a>
            <span className="text-gray-400">({Math.ceil(a.size / 1024)}KB)</span>
            {!disabled && onRemoveExisting && (
              <button type="button" className="text-red-500" aria-label={`${a.fileName} 삭제`} onClick={() => onRemoveExisting(a.id)}>
                ✕
              </button>
            )}
          </li>
        ))}
        {files.map((f, i) => (
          <li key={i} className="flex items-center gap-2 text-gray-700">
            {f.name} <span className="text-gray-400">(새 파일)</span>
            <button type="button" className="text-red-500" aria-label={`${f.name} 빼기`} onClick={() => onFiles(files.filter((_, j) => j !== i))}>
              ✕
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
