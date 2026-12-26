import { createContext, useContext, useState, ReactNode, useEffect, useRef } from "react";
import { generateVideoThumbnail } from "@/utils/videoThumbnail";
import {
    isFileSystemAccessSupported,
    loadFileHandles,
    saveFileHandle,
    removeFileHandle,
    showFilePicker,
    clearFileHandles,
    unlockFileHandle,
    ExtendedFile,
    FileSystemFileHandle,
    LockedFile,
    UnlockStatus,
} from "@/utils/filePersistence";
import { showInfo } from "@/utils/toast";
import { useSelector } from "react-redux";
import { RootState } from "@/lib/store";



type FileContextType = {
    files: ExtendedFile[];
    
    thumbnails: Record<string, string>; // Map of file name to thumbnail data URL
    setFiles: (files: ExtendedFile[]) => Promise<void>;
    
    removeFile: (id: string) => void;
    getThumbnail: (file: File) => string | null;
    isPersistenceSupported: boolean;
    requestFilePicker: (append?: boolean) => Promise<ExtendedFile[]>;
    /** Remembers picked or dropped films, so they survive a refresh. */
    rememberHandles: (handles: FileSystemFileHandle[]) => Promise<ExtendedFile[]>;
    /** Films we remember but need a click to open again, after a refresh. */
    lockedFiles: LockedFile[];
    /** Call it from a click: the browser may ask the person first. */
    unlockFile: (id: string) => Promise<UnlockStatus>;
    /** Lets go of every film that is still locked. */
    forgetLockedFiles: () => Promise<void>;
    showPermissionPrompt: () => void;
    isInitialFilesLoaded: boolean;
};

const FileContext = createContext<FileContextType>({
    files: [],
    thumbnails: {},
    setFiles: async () => { },
    removeFile: () => { },
    getThumbnail: () => null,
    isPersistenceSupported: false,
    requestFilePicker: async () => [],
    rememberHandles: async () => [],
    lockedFiles: [],
    unlockFile: async () => "missing",
    forgetLockedFiles: async () => { },
    showPermissionPrompt: () => { },
    isInitialFilesLoaded: false,
});

export const FileProvider = ({ children }: { children: ReactNode }) => {
    const [files, setFiles] = useState<ExtendedFile[]>([]);
    const [lockedFiles, setLockedFiles] = useState<LockedFile[]>([]);
    const [thumbnails, setThumbnails] = useState<Record<string, string>>({}); // Store blob URLs
    const thumbnailBlobsRef = useRef<Record<string, Blob>>({}); // Track Blobs for cleanup
    const processingRef = useRef<Set<string>>(new Set());
    const [isPersistenceSupported, setIsPersistenceSupported] = useState(false);
    const [isInitialFilesLoaded, setIsInitialFilesLoaded] = useState(false);
    const permissionPromptShownRef = useRef(false);
    const playlist = useSelector((state: RootState) => state.room.playlist);
    // Check if File System Access API is supported
    useEffect(() => {
        setIsPersistenceSupported(isFileSystemAccessSupported());
    }, []);

    // Track if files have been loaded initially
    const filesLoadedRef = useRef(false);

    useEffect(() => {
        if (!playlist.length) return;
        const selectedFile = playlist.find(file => file.selected);
        if (selectedFile?.source !== 'file') return;
        const file = files.find(file => file.id === selectedFile.id);
        if (!file) return;
        file.selected = true;
        setFiles(files);
    }, [playlist]);
    // Load persisted files on mount - always try to load on mount
    useEffect(() => {
        const loadPersistedFiles = async () => {
            if (!isFileSystemAccessSupported()) {
                filesLoadedRef.current = true;
                setIsInitialFilesLoaded(true);
                return;
            }

            try {
                const { files: persistedFiles, locked } = await loadFileHandles();
                setLockedFiles(locked);
                if (persistedFiles.length > 0) {
                    persistedFiles[0].selected = true;
                    setFiles(persistedFiles);
                }
            } catch (error) {
                console.error('FileContext: Error loading persisted files:', error);
            } finally {
                filesLoadedRef.current = true;
                setIsInitialFilesLoaded(true);
            }
        };

        // Always load on mount (page refresh scenario)
        loadPersistedFiles();
    }, []); // Only run on mount

    // Coming back to a tab with no open film: another tab may have picked or unlocked one.
    // With a film open there is nothing to do, and replacing it would lose the person's choice.
    const hasFiles = files.length > 0;
    useEffect(() => {
        if (hasFiles || !isPersistenceSupported) return;
        const handleVisibilityChange = async () => {
            if (document.visibilityState !== 'visible') return;
            const { files: persistedFiles, locked } = await loadFileHandles();
            setLockedFiles(locked);
            if (persistedFiles.length > 0) {
                persistedFiles[0].selected = true;
                setFiles((current) => (current.length > 0 ? current : persistedFiles));
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [hasFiles, isPersistenceSupported]);

    const rememberHandles = async (handles: FileSystemFileHandle[]): Promise<ExtendedFile[]> => {
        const newFiles: ExtendedFile[] = [];
        for (const handle of handles) {
            try {
                const file = await handle.getFile();
                const id = crypto.randomUUID();
                newFiles.push({ id, selected: false, onlyAudio: file.type.startsWith('audio/'), file } as ExtendedFile);
                await saveFileHandle(handle, id);
            } catch (error) {
                console.error('Error getting or saving a picked file:', error);
            }
        }
        return newFiles;
    };

    const unlockFile = async (id: string): Promise<UnlockStatus> => {
        const status = await unlockFileHandle(id);
        if (status === 'refused') return status;
        // One yes can cover every film we remember: bring back all that open now.
        const { files: openFiles, locked } = await loadFileHandles();
        setLockedFiles(locked);
        if (status === 'open') {
            setFiles((current) => {
                const known = new Set(current.map((f) => f.id));
                return [...current, ...openFiles.filter((f) => !known.has(f.id))].map((f) => ({
                    ...f,
                    selected: f.id === id,
                }));
            });
        }
        return status;
    };

    const forgetLockedFiles = async () => {
        await Promise.all(lockedFiles.map((f) => removeFileHandle(f.id)));
        setLockedFiles([]);
    };

    // Request file picker using File System Access API
    const requestFilePicker = async (append: boolean = false): Promise<ExtendedFile[]> => {
        if (!isFileSystemAccessSupported()) {
            throw new Error('File System Access API is not supported');
        }

        try {
            const handles = await showFilePicker();

            // If appending, preserve existing handles; otherwise clear all
            if (!append && handles.length > 0) {
                try {
                    console.log(`requestFilePicker: Clearing old file handle(s) before saving ${handles.length} new one(s)`);
                    const cleared = await clearFileHandles();
                    if (cleared) {
                        console.log('requestFilePicker: ✓ Successfully cleared all previously stored files');
                        // Small delay to ensure database operations complete and space is reclaimed
                        await new Promise(resolve => setTimeout(resolve, 200));
                    } else {
                        console.warn('requestFilePicker: Warning - clearFileHandles returned false');
                    }
                } catch (error) {
                    console.error('requestFilePicker: Error clearing previous files:', error);
                }
            }

            return await rememberHandles(handles);
        } catch (error: unknown) {
            if (
                typeof error === "object" &&
                error !== null &&
                "name" in error &&
                (error as { name?: unknown }).name === "AbortError"
            ) {
                // User cancelled
                return [];
            }
            throw error;
        }
    };

    // Show permission prompt
    const showPermissionPrompt = () => {
        if (permissionPromptShownRef.current) {
            return;
        }

        permissionPromptShownRef.current = true;
        
        const message = `📁 Allow file access to keep your videos after refresh`;

        // Show toast notification instead of alert
        showInfo(message, 5000);
        
        // Reset after 5 seconds to allow showing again if needed
        setTimeout(() => {
            permissionPromptShownRef.current = false;
        }, 5000);
    };

    const removeFile = async (id: string) => {
        // Find the file to remove by id
        const removedFile = files.find((file) => file.id === id);
        if (!removedFile) {
            await removeFileHandle(id);
            setLockedFiles((current) => current.filter((f) => f.id !== id));
            return;
        }

        // Remove from persistence FIRST if supported
        if (isFileSystemAccessSupported()) {
            try {
                await removeFileHandle(removedFile.id);
                console.log(`removeFile: Removed file handle for ${removedFile.file.name} from IndexedDB`);
            } catch (error) {
                console.error("Error removing file from persistence:", error);
            }
        }

        const fileName = removedFile.file.name;

        // Revoke and remove thumbnail + processing refs, keyed by file name
        const thumbnailUrl = thumbnails[fileName];
        if (thumbnailUrl && thumbnailUrl.startsWith("blob:")) {
            URL.revokeObjectURL(thumbnailUrl);
        }

        setThumbnails((prev) => {
            const next = { ...prev };
            delete next[fileName];
            return next;
        });
        delete thumbnailBlobsRef.current[fileName];
        processingRef.current.delete(fileName);

        // Update local files state (remove the file) - do this LAST
        const updatedFiles = files.filter((file) => file.id !== id);
        setFiles(updatedFiles);
    };

    // Helper to check if a file is a video (by MIME type or extension)
    const isVideoFile = (file: File): boolean => {
        // Check MIME type
        if (file.type.startsWith('video/')) {
            return true;
        }
        
        // Check file extension as fallback (for files with incorrect or missing MIME types)
        const videoExtensions = /\.(mp4|mkv|webm|avi|mov|mpeg|mpg|3gp|wmv|flv|m3u8|ogv|m4v)$/i;
        return videoExtensions.test(file.name);
    };

    // Generate thumbnails for new video files
    useEffect(() => {
        const generateThumbnailsForNewFiles = async () => {
            const newThumbnails: Record<string, string> = {};
            
            for (const extendedFile of files) {
                const file = extendedFile.file;
                // Only generate thumbnail for video files that don't have one yet and aren't being processed
                if (
                    isVideoFile(file) && 
                    !thumbnails[file.name] && 
                    !processingRef.current.has(file.name)
                ) {
                    processingRef.current.add(file.name);
                    
                    try {
                        // Always generate thumbnail (no IndexedDB lookup)
                        console.log(`Generating thumbnail for ${file.name} (type: ${file.type})`);
                        const thumbnailBlob = await generateVideoThumbnail(file, 1, 336, 188);
                        
                        if (thumbnailBlob) {
                            // Create blob URL from the Blob
                            const blobUrl = URL.createObjectURL(thumbnailBlob);
                            newThumbnails[file.name] = blobUrl;
                            thumbnailBlobsRef.current[file.name] = thumbnailBlob;
                            console.log(`✓ Thumbnail generated and blob URL created for ${file.name}`);
                        } else {
                            console.warn(`✗ Failed to generate thumbnail for ${file.name}`);
                        }
                    } catch (error) {
                        console.error('Error generating thumbnail for', file.name, error);
                    } finally {
                        processingRef.current.delete(file.name);
                    }
                }
            }

            if (Object.keys(newThumbnails).length > 0) {
                setThumbnails((prev) => ({ ...prev, ...newThumbnails }));
            }
        };

        generateThumbnailsForNewFiles();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [files]);

    // Helper to get thumbnail for a file
    const getThumbnail = (file: File): string | null => {
        return thumbnails[file.name] || null;
    };

    // Remembered films are deleted only when someone removes them (removeFile, forgetLockedFiles).
    // This also runs when another film is selected, so it must not touch what is stored.
    const updateFiles = async (newFiles: ExtendedFile[]) => {
        const names = new Set(newFiles.map((f) => f.file.name));
        const gone = Object.keys(thumbnails).filter((name) => !names.has(name));
        if (gone.length > 0) {
            gone.forEach((name) => {
                URL.revokeObjectURL(thumbnails[name]);
                delete thumbnailBlobsRef.current[name];
            });
            setThumbnails((prev) => Object.fromEntries(Object.entries(prev).filter(([name]) => names.has(name))));
        }
        setFiles(newFiles);
    };

    return (
        <FileContext.Provider
            value={{
                files,
                thumbnails,
                setFiles: updateFiles,
                removeFile,
                getThumbnail,
                isPersistenceSupported,
                requestFilePicker,
                rememberHandles,
                lockedFiles,
                unlockFile,
                forgetLockedFiles,
                showPermissionPrompt,
                isInitialFilesLoaded,
            }}
        >
            {children}
        </FileContext.Provider>
    );
};

export const useFileContext = () => useContext(FileContext);
