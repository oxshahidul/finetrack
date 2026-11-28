import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Trash2, Pencil, ArrowUp, ArrowDown, Eye, EyeOff, Upload, Star, Images,
} from "lucide-react";
import toast from "react-hot-toast";
import { bannerService, apiRoot } from "../../services";
import {
  Button, Input, ConfirmDialog, Badge, EmptyState, Spinner,
} from "../ui";
import { cn } from "../../utils";

const MAX_MB = 5;

/**
 * Login-page slideshow manager (admin). Embeds inside the Settings page.
 */
export default function BannerManager() {
  const queryClient = useQueryClient();
  const fileRef = useRef(null);
  const replaceRef = useRef(null);
  const [preview, setPreview] = useState(null);   // objectURL for pending upload
  const [pendingFile, setPendingFile] = useState(null);
  const [title, setTitle] = useState("");
  const [replacing, setReplacing] = useState(null); // banner being image-replaced
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data: banners = [], isLoading } = useQuery({
    queryKey: ["banners-admin"],
    queryFn: bannerService.adminList,
  });

  const invalidate = () => {
    queryClient.invalidateQueries(["banners-admin"]);
    queryClient.invalidateQueries(["banners"]);
  };

  const createMutation = useMutation({
    mutationFn: ({ file, title: t }) => bannerService.create(file, t),
    onSuccess: () => { toast.success("Slide added."); invalidate(); resetPicker(); },
    onError: (err) => toast.error(err?.message || "Upload failed."),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => bannerService.update(id, payload),
    onSuccess: () => { toast.success("Updated."); invalidate(); },
    onError: (err) => toast.error(err?.message || "Update failed."),
  });

  const replaceMutation = useMutation({
    mutationFn: ({ id, file }) => bannerService.updateFile(id, file),
    onSuccess: () => { toast.success("Image replaced."); invalidate(); closeReplace(); },
    onError: (err) => toast.error(err?.message || "Replace failed."),
  });

  const deleteMutation = useMutation({
    mutationFn: bannerService.remove,
    onSuccess: () => { toast.success("Slide deleted."); invalidate(); setConfirmDelete(null); },
    onError: (err) => toast.error(err?.message || "Delete failed."),
  });

  const resetPicker = () => {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setPendingFile(null);
    setTitle("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const closeReplace = () => {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setReplacing(null);
    if (replaceRef.current) replaceRef.current.value = "";
  };

  const pickFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`Image must be under ${MAX_MB} MB.`);
      e.target.value = "";
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setPendingFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const submitNew = () => {
    if (!pendingFile) return toast.error("Choose an image first.");
    createMutation.mutate({ file: pendingFile, title });
  };

  const submitReplace = () => {
    if (!pendingFile || !replacing) return toast.error("Choose an image first.");
    replaceMutation.mutate({ id: replacing._id, file: pendingFile });
  };

  const openReplace = (b) => {
    setReplacing(b);
    setPendingFile(null);
    setPreview(null);
    setTitle(b.title || "");
  };

  const shown = banners.filter((b) => b.isActive !== false).length;

  return (
    <div className="space-y-4">
      {/* ---- Add new slide ---- */}
      <div className="rounded-xl border border-dashed border-border bg-accent/30 p-4 space-y-3">
        <p className="text-sm font-medium flex items-center gap-1.5">
          <Plus className="h-4 w-4" /> Add slide
        </p>
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <div className="relative h-20 w-36 rounded-lg border border-border bg-card overflow-hidden flex items-center justify-center shrink-0">
            {preview ? (
              <img src={preview} alt="Preview" className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs text-muted-foreground">Preview</span>
            )}
          </div>
          <div className="flex-1 w-full space-y-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={pickFile}
              className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:py-2 file:text-primary-foreground file:text-sm file:font-medium hover:file:bg-primary/90 cursor-pointer"
            />
            <Input
              placeholder="Caption / title (optional) — shown over the image"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" onClick={submitNew} disabled={createMutation.isPending || !pendingFile}>
                {createMutation.isPending ? <Spinner className="mr-2 h-4 w-4" /> : <Upload className="h-4 w-4 mr-1.5" />}
                {createMutation.isPending ? "Uploading…" : "Add to slideshow"}
              </Button>
              <p className="text-xs text-muted-foreground">JPG / PNG / WEBP · max {MAX_MB} MB</p>
            </div>
          </div>
        </div>
      </div>

      {/* ---- Existing slides ---- */}
      <div>
        <p className="text-sm font-medium mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5"><Images className="h-4 w-4" /> Slides ({banners.length})</span>
          <Badge variant="info">{shown} active on login page</Badge>
        </p>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : banners.length === 0 ? (
          <EmptyState icon={Images} title="No slides yet" description="Upload the first image above — e.g. bu-university." />
        ) : (
          <div className="space-y-2">
            {banners.map((b, i) => (
              <div
                key={b._id}
                className={cn(
                  "flex flex-wrap items-center gap-3 rounded-xl border border-border px-3 py-2.5",
                  b.isActive === false && "opacity-60 bg-accent/30"
                )}
              >
                <span className="w-5 text-xs text-muted-foreground tabular-nums text-center shrink-0">{i + 1}</span>
                <div className="h-12 w-20 rounded-lg overflow-hidden bg-accent shrink-0 border border-border">
                  <img
                    src={b.image.startsWith("http") ? b.image : `${apiRoot.replace(/\/api$/, "")}${b.image}`}
                    alt={b.title || `Slide ${i + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-[120px]">
                  <p className="text-sm font-medium truncate">{b.title || "Untitled slide"}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{b.image}</p>
                </div>
                {i === 0 && b.isActive !== false && (
                  <Badge variant="warning"><Star className="h-3 w-3 mr-0.5 fill-current" /> First</Badge>
                )}
                <Badge variant={b.isActive !== false ? "success" : "muted"}>
                  {b.isActive !== false ? "Visible" : "Hidden"}
                </Badge>
                <div className="flex flex-wrap gap-1">
                  <Button
                    size="sm" variant="ghost" title="Move up" disabled={i === 0}
                    onClick={() => updateMutation.mutate({ id: b._id, payload: { move: "up" } })}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm" variant="ghost" title="Move down" disabled={i === banners.length - 1}
                    onClick={() => updateMutation.mutate({ id: b._id, payload: { move: "down" } })}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm" variant="ghost"
                    title={b.isActive !== false ? "Hide from login page" : "Show on login page"}
                    onClick={() => updateMutation.mutate({ id: b._id, payload: { isActive: b.isActive === false } })}
                  >
                    {b.isActive !== false ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </Button>
                  <Button size="sm" variant="ghost" title="Replace image" onClick={() => openReplace(b)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm" variant="ghost" title="Delete"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setConfirmDelete(b)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground mt-2">
          These images rotate automatically on the login page's left panel.
        </p>
      </div>

      {/* ---- Replace image modal ---- */}
      {replacing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeReplace}>
          <div
            className="bg-card rounded-2xl border border-border shadow-xl w-full max-w-md p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-semibold">Replace image</h3>
            <div className="h-40 w-full rounded-xl overflow-hidden bg-accent border border-border">
              <img src={preview || replacing.image} alt="Current" className="h-full w-full object-contain" />
            </div>
            <input
              ref={replaceRef}
              type="file"
              accept="image/*"
              onChange={pickFile}
              className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:py-2 file:text-primary-foreground file:text-sm file:font-medium hover:file:bg-primary/90 cursor-pointer"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={closeReplace}>Cancel</Button>
              <Button size="sm" onClick={submitReplace} disabled={replaceMutation.isPending || !pendingFile}>
                {replaceMutation.isPending ? "Replacing…" : "Replace"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => deleteMutation.mutate(confirmDelete._id)}
        title="Delete slide?"
        description="This image will be removed from the login page slideshow permanently."
        confirmLabel="Delete"
      />
    </div>
  );
}
