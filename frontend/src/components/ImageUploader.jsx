import { useCallback, useRef, useState } from "react";
import axios from "axios";
import { UploadSimple, X, ImageSquare } from "@phosphor-icons/react";
import { toast } from "sonner";
import { API } from "@/lib/constants";

export default function ImageUploader({ images, setImages }) {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  const uploadFiles = useCallback(
    async (files) => {
      if (!files || files.length === 0) return;
      setUploading(true);
      try {
        const uploaded = [];
        for (const file of files) {
          if (!file.type.startsWith("image/")) {
            toast.error(`${file.name} is not an image`);
            continue;
          }
          const form = new FormData();
          form.append("file", file);
          const { data } = await axios.post(`${API}/upload`, form, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          uploaded.push({
            id: data.id,
            url: `${API.replace("/api", "")}${data.url}`,
            filename: data.filename,
          });
        }
        if (uploaded.length) {
          setImages((prev) => [...prev, ...uploaded]);
          toast.success(`${uploaded.length} photo${uploaded.length > 1 ? "s" : ""} uploaded`);
        }
      } catch (e) {
        toast.error("Upload failed. Please retry.");
      } finally {
        setUploading(false);
      }
    },
    [setImages]
  );

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    uploadFiles(Array.from(e.dataTransfer.files || []));
  };

  const onChange = (e) => uploadFiles(Array.from(e.target.files || []));

  const remove = (id) => setImages((prev) => prev.filter((i) => i.id !== id));

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        data-testid="image-uploader-dropzone"
        className={`cursor-pointer rounded-lg border border-dashed p-8 text-center transition-colors ${
          dragOver
            ? "border-[#D4AF37] bg-[#141414]"
            : "border-[#2A2A2A] hover:border-[#D4AF37] bg-[#0f0f0f]"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={onChange}
          data-testid="image-uploader-input"
        />
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full border border-[#2A2A2A] flex items-center justify-center text-[#D4AF37]">
            <UploadSimple size={22} weight="bold" />
          </div>
          <div>
            <div className="text-sm text-[#F5F5F5]">
              {uploading ? "Uploading…" : "Drop on-site photos or click to browse"}
            </div>
            <div className="text-xs text-[#7a7a7a] mt-1">JPG · PNG · WEBP · up to 10 MB each</div>
          </div>
        </div>
      </div>

      {images.length > 0 && (
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {images.map((img) => (
            <div
              key={img.id}
              className="relative group rounded-md overflow-hidden border border-[#2A2A2A] aspect-square bg-[#0f0f0f]"
              data-testid={`uploaded-image-${img.id}`}
            >
              <img src={img.url} alt={img.filename} className="w-full h-full object-cover" />
              <button
                onClick={() => remove(img.id)}
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[#0A0A0A]/80 text-[#F5F5F5] hover:text-[#D4AF37] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                data-testid={`remove-image-${img.id}`}
              >
                <X size={14} weight="bold" />
              </button>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-1.5 flex items-center gap-1.5">
                <ImageSquare size={12} className="text-[#D4AF37]" />
                <span className="text-[10px] text-[#C7C7C7] truncate">{img.filename}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
