
import { useAuth } from "@clerk/react";
import {
  AlertCircle,
  CalendarDays,
  Clock3,
  Download,
  FileVideo,
  HardDrive,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Trash2,
  Video,
  X
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";

const API_URL = "http://localhost:8080/api";

const formatDuration = (seconds) => {
  const total = Number(seconds || 0);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainingSeconds = total % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m ${remainingSeconds}s`;
};

const formatFileSize = (bytes) => {
  const size = Number(bytes || 0);
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;
  if (size < 1024 * 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  return `${(size / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

const Recordings = () => {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const [recordings, setRecordings] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedRecording, setSelectedRecording] = useState(null);
  const [playbackError, setPlaybackError] = useState("");

  const getAuthHeaders = useCallback(async () => {
    const token = await getToken();
    if (!token) {
      throw new Error("Authentication token not available. Please sign in again.");
    }
    return { Authorization: `Bearer ${token}` };
  }, [getToken]);

  const fetchRecordings = useCallback(async () => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setError("Please sign in to view your recordings.");
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError("");
      const headers = await getAuthHeaders();
      const response = await fetch(`${API_URL}/recordings`, {
        method: "GET",
        headers
      });
      if (!response.ok) {
        throw new Error(`Failed to load recordings (${response.status})`);
      }
      const data = await response.json();
      setRecordings(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load recordings.");
    } finally {
      setLoading(false);
    }
  }, [isLoaded, isSignedIn, getAuthHeaders]);

  useEffect(() => {
    fetchRecordings();
  }, [fetchRecordings]);

  useEffect(() => {
    if (!selectedRecording) return;
    const handleEscape = (event) => {
      if (event.key === "Escape") setSelectedRecording(null);
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [selectedRecording]);

  const filteredRecordings = useMemo(() => {
    const searchText = search.toLowerCase().trim();
    if (!searchText) return recordings;
    return recordings.filter((recording) =>
      (recording.title || "").toLowerCase().includes(searchText) ||
      (recording.fileName || "").toLowerCase().includes(searchText) ||
      String(recording.meetingId || "").toLowerCase().includes(searchText)
    );
  }, [recordings, search]);

  const handleWatch = (recording) => {
    if (!recording.fileUrl) {
      setError("Video URL is not available for this recording.");
      return;
    }
    setPlaybackError("");
    setSelectedRecording(recording);
  };

  const handleDownload = async (recording) => {
    try {
      setDownloadingId(recording.id);
      setError("");
      const headers = await getAuthHeaders();
      const response = await fetch(
        `${API_URL}/recordings/${recording.id}/download`,
        { method: "GET", headers }
      );
      if (!response.ok) throw new Error("Unable to download recording.");
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = recording.fileName || `recording-${recording.id}.webm`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      setError(err.message || "Download failed.");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (recording) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${recording.title || recording.fileName}"?`
    );
    if (!confirmed) return;
    try {
      setDeletingId(recording.id);
      setError("");
      const headers = await getAuthHeaders();
      const response = await fetch(
        `${API_URL}/recordings/${recording.id}`,
        { method: "DELETE", headers }
      );
      if (!response.ok) throw new Error("Unable to delete recording.");
      setRecordings((previous) =>
        previous.filter((item) => item.id !== recording.id)
      );
      if (selectedRecording?.id === recording.id) {
        setSelectedRecording(null);
      }
    } catch (err) {
      setError(err.message || "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  };

  if (!isLoaded || loading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f5f7fb] px-4">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-200/30 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-indigo-200/30 blur-3xl" />
        <div className="relative flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-10 py-12 shadow-sm">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50">
            <Loader2 size={30} className="animate-spin text-blue-600" />
          </div>
          <p className="text-base font-bold text-slate-800">Loading recordings</p>
          <p className="mt-2 text-sm text-slate-500">Please wait while we retrieve your recordings.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f5f7fb] px-4 py-7 text-slate-800 sm:px-8 sm:py-10">
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-200/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-indigo-200/25 blur-3xl" />

      <div className="relative mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 shadow-sm">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600 text-white">
                <Video size={14} />
              </span>
              <span className="text-xs font-bold tracking-wide text-slate-700">CONNECTMEET</span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span className="text-xs font-medium text-slate-500">Workspace</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
              Meeting Recordings
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500 sm:text-base">
              Watch, access, manage and download your saved meeting recordings.
            </p>
          </div>
          <button
            onClick={fetchRecordings}
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:self-center"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 shadow-sm">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p className="min-w-0 flex-1 break-words leading-6">{error}</p>
            <button
              type="button"
              onClick={() => setError("")}
              className="shrink-0 rounded-lg p-1 text-red-500 transition hover:bg-red-100"
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        <div className="mb-7 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-800">Your Recording Library</h2>
              <p className="mt-1 text-xs text-slate-500">Find and manage your saved meeting videos.</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition-all duration-200 focus-within:border-blue-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10 sm:w-96">
              <Search size={18} className="shrink-0 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by title, file name or meeting ID..."
                className="w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>

        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/[0.05] sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Recordings</p>
                <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{recordings.length}</p>
                <p className="mt-1 text-xs text-slate-400">Saved meeting videos</p>
              </div>
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
                <FileVideo size={25} />
              </div>
            </div>
          </div>
          <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-900/[0.05] sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500">Storage Used</p>
                <p className="mt-3 break-all text-3xl font-bold tracking-tight text-slate-900">
                  {formatFileSize(recordings.reduce((total, recording) => total + Number(recording.fileSize || 0), 0))}
                </p>
                <p className="mt-1 text-xs text-slate-400">Total recording file size</p>
              </div>
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                <HardDrive size={25} />
              </div>
            </div>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-slate-500">
            Showing <span className="font-bold text-slate-800">{filteredRecordings.length}</span>{" "}
            {filteredRecordings.length === 1 ? "recording" : "recordings"}
          </p>
          {search && (
            <span className="max-w-full break-all rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              Search: {search}
            </span>
          )}
        </div>

        {filteredRecordings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm sm:py-20">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
              <Video size={30} className="text-slate-400" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">No recordings found</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              {search ? "Try another search term." : "Your saved meeting recordings will appear here."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRecordings.map((recording) => (
              <div
                key={recording.id}
                className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-300 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/[0.05] sm:p-5"
              >
                <div className="flex min-w-0 flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white sm:h-14 sm:w-14">
                      <Video size={24} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-base font-bold text-slate-900 sm:text-lg">
                        {recording.title || "Meeting Recording"}
                      </h3>
                      <p className="mt-1 break-all text-xs text-slate-500 sm:text-sm">{recording.fileName}</p>
                      <div className="mt-4 grid grid-cols-1 gap-2 text-xs text-slate-500 sm:grid-cols-2 xl:grid-cols-4">
                        <span className="flex min-w-0 items-center gap-2">
                          <FileVideo size={14} className="shrink-0 text-blue-500" />
                          <span className="truncate">Meeting: {recording.meetingId}</span>
                        </span>
                        <span className="flex items-center gap-2">
                          <Clock3 size={14} className="shrink-0 text-blue-500" />
                          Duration: {formatDuration(recording.durationSeconds)}
                        </span>
                        <span className="flex items-center gap-2">
                          <HardDrive size={14} className="shrink-0 text-blue-500" />
                          Size: {formatFileSize(recording.fileSize)}
                        </span>
                        <span className="flex min-w-0 items-center gap-2">
                          <CalendarDays size={14} className="shrink-0 text-blue-500" />
                          <span className="truncate">
                            {recording.createdAt ? new Date(recording.createdAt).toLocaleString() : "Date unavailable"}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex w-full shrink-0 flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row lg:w-auto lg:border-t-0 lg:pt-0">
                    <button
                      onClick={() => handleWatch(recording)}
                      disabled={!recording.fileUrl}
                      className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-emerald-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 lg:flex-none"
                    >
                      <Play size={16} />
                      Watch
                    </button>
                    <button
                      onClick={() => handleDownload(recording)}
                      disabled={downloadingId === recording.id}
                      className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-blue-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 lg:flex-none"
                    >
                      {downloadingId === recording.id ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          Downloading...
                        </>
                      ) : (
                        <>
                          <Download size={16} />
                          Download
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(recording)}
                      disabled={deletingId === recording.id}
                      className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition-all duration-200 hover:border-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 lg:flex-none"
                    >
                      {deletingId === recording.id ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        <>
                          <Trash2 size={16} />
                          Delete
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 border-t border-slate-200/80 pt-5 text-center">
          <p className="text-xs font-medium text-slate-400">ConnectMeet · Your meetings, securely recorded.</p>
        </div>
      </div>

      {selectedRecording && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedRecording(null);
          }}
        >
          <div className="w-full max-w-5xl overflow-hidden rounded-2xl border border-white/10 bg-[#101827] shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-4 sm:px-6">
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-white sm:text-lg">
                  {selectedRecording.title || "Meeting Recording"}
                </h2>
                <p className="mt-1 truncate text-xs text-slate-400">
                  {selectedRecording.fileName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecording(null)}
                className="shrink-0 rounded-xl p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
                aria-label="Close video player"
              >
                <X size={22} />
              </button>
            </div>

            <div className="bg-black">
              <video
                key={selectedRecording.id}
                src={selectedRecording.fileUrl}
                controls
                autoPlay
                playsInline
                preload="metadata"
                className="aspect-video max-h-[70vh] w-full bg-black object-contain"
                onError={() => setPlaybackError("Unable to play this recording. Please check the Cloudinary video URL and video format.")}
              >
                Your browser does not support HTML video playback.
              </video>
            </div>

            {playbackError && (
              <div className="flex items-start gap-2 border-t border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <p>{playbackError}</p>
              </div>
            )}

            <div className="flex flex-col justify-between gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-6">
              <div className="text-xs text-slate-400">
                Duration: {formatDuration(selectedRecording.durationSeconds)}
                <span className="mx-2">·</span>
                {formatFileSize(selectedRecording.fileSize)}
              </div>
              <button
                onClick={() => handleDownload(selectedRecording)}
                disabled={downloadingId === selectedRecording.id}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                {downloadingId === selectedRecording.id ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Downloading...
                  </>
                ) : (
                  <>
                    <Download size={16} />
                    Download Recording
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Recordings;
