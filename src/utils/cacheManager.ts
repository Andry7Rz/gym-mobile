import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryKey } from '@tanstack/react-query';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

export const QUERY_CACHE_PREFIX = 'gymlab_query_cache:';
const VIDEO_CACHE_FOLDER = 'gymlab-videos';
const MAX_QUERY_CACHE_AGE_MS = 24 * 60 * 60 * 1000; // 24 horas

const PERSISTABLE_ROOT_KEYS = new Set<string>([
  'exercises',
  'my-routines',
  'my-profile',
  'analytics',
  'public-routines',
]);

interface PersistedQueryPayload {
  queryKey: QueryKey;
  data: unknown;
  updatedAt: number;
}

export interface DeviceCacheStats {
  videoCount: number;
  videoBytes: number;
  queryEntries: number;
  queryBytes: number;
  totalBytes: number;
  formattedSize: string;
  summaryLabel: string;
}

const activeDownloads = new Map<string, Promise<void>>();

function simpleHash(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

function buildDeterministicVideoFilename(remoteUrl: string): string {
  const cleanUrl = remoteUrl.split('?')[0] ?? remoteUrl;
  const segments = cleanUrl.split('/').filter(Boolean);
  const lastSegment = segments[segments.length - 1] ?? 'video.mp4';
  const safeBase = lastSegment
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.mp4$/i, '')
    .slice(0, 48);
  const hash = simpleHash(remoteUrl);
  return `${safeBase || 'exercise'}_${hash}.mp4`;
}

function getVideoCacheDirectory(): Directory {
  return new Directory(Paths.cache, VIDEO_CACHE_FOLDER);
}

function ensureVideoCacheDir(): Directory {
  const dir = getVideoCacheDirectory();
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

/**
 * Devuelve la URI local `file://` si el video `.mp4` ya fue cacheado en disco.
 * Si no existe localmente, devuelve la URL remota para reproducción inmediata y
 * lanza la descarga silenciosa en segundo plano para futuras aperturas sin consumo de datos.
 */
export async function getCachedVideoUri(remoteUrl: string): Promise<string> {
  const trimmed = remoteUrl.trim();
  if (!trimmed || Platform.OS === 'web' || !/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  try {
    const dir = getVideoCacheDirectory();
    const filename = buildDeterministicVideoFilename(trimmed);
    const localFile = new File(dir, filename);

    if (localFile.exists && localFile.size > 0) {
      return localFile.uri;
    }

    if (!activeDownloads.has(filename)) {
      const downloadPromise = (async () => {
        try {
          ensureVideoCacheDir();
          await File.downloadFileAsync(trimmed, localFile, { idempotent: true });
        } catch {
          // Si falla la descarga en segundo plano, limpiar posible archivo parcial
          try {
            if (localFile.exists) {
              localFile.delete();
            }
          } catch {
            // Ignorar error de limpieza
          }
        } finally {
          activeDownloads.delete(filename);
        }
      })();
      activeDownloads.set(filename, downloadPromise);
    }
  } catch {
    // En caso de error de sistema de archivos, continuar con la URL remota
  }

  return trimmed;
}

function isPersistableQueryKey(queryKey: QueryKey): boolean {
  if (!Array.isArray(queryKey) || queryKey.length === 0) return false;
  const root = queryKey[0];
  return typeof root === 'string' && PERSISTABLE_ROOT_KEYS.has(root);
}

function storageKeyForQuery(queryKey: QueryKey): string {
  const serialized = JSON.stringify(queryKey);
  return `${QUERY_CACHE_PREFIX}${simpleHash(serialized)}_${String(queryKey[0])}`;
}

/**
 * Hidrata en memoria las queries clave previamente guardadas en AsyncStorage
 * para que la app muestre datos al instante al abrirse.
 */
export async function hydrateQueryCache(queryClient: QueryClient): Promise<void> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const cacheKeys = allKeys.filter((k) => k.startsWith(QUERY_CACHE_PREFIX));
    if (cacheKeys.length === 0) return;

    const entries = await AsyncStorage.multiGet(cacheKeys);
    const now = Date.now();
    const expiredKeys: string[] = [];

    for (const [key, raw] of entries) {
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as Partial<PersistedQueryPayload>;
        if (
          !Array.isArray(parsed.queryKey) ||
          parsed.data === undefined ||
          typeof parsed.updatedAt !== 'number'
        ) {
          expiredKeys.push(key);
          continue;
        }
        if (now - parsed.updatedAt > MAX_QUERY_CACHE_AGE_MS) {
          expiredKeys.push(key);
          continue;
        }
        queryClient.setQueryData(parsed.queryKey, parsed.data, {
          updatedAt: parsed.updatedAt,
        });
      } catch {
        expiredKeys.push(key);
      }
    }

    if (expiredKeys.length > 0) {
      await AsyncStorage.multiRemove(expiredKeys).catch(() => undefined);
    }
  } catch {
    // Ignorar errores de hidratación
  }
}

/**
 * Escucha las queries exitosas clave de TanStack Query y las persiste en AsyncStorage.
 */
export function attachQueryCachePersistence(queryClient: QueryClient): () => void {
  const cache = queryClient.getQueryCache();

  return cache.subscribe((event) => {
    if (event.type !== 'updated') return;
    const query = event.query;
    if (query.state.status !== 'success' || query.state.data === undefined) return;
    if (!isPersistableQueryKey(query.queryKey)) return;

    const storageKey = storageKeyForQuery(query.queryKey);
    const payload: PersistedQueryPayload = {
      queryKey: query.queryKey,
      data: query.state.data,
      updatedAt: query.state.dataUpdatedAt || Date.now(),
    };

    AsyncStorage.setItem(storageKey, JSON.stringify(payload)).catch(() => undefined);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0.0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 0.1) {
    return `${mb.toFixed(1)} MB`;
  }
  const kb = bytes / 1024;
  if (kb >= 1) {
    return `${Math.round(kb)} KB`;
  }
  return `${bytes} B`;
}

/**
 * Calcula el espacio real ocupado por videos `.mp4` en disco y queries en AsyncStorage.
 */
export async function getDeviceCacheStats(): Promise<DeviceCacheStats> {
  let videoCount = 0;
  let videoBytes = 0;

  if (Platform.OS !== 'web') {
    try {
      const dir = getVideoCacheDirectory();
      if (dir.exists) {
        const items = dir.list();
        for (const item of items) {
          if (item instanceof File) {
            videoCount += 1;
            videoBytes += Math.max(0, item.size ?? 0);
          }
        }
      }
    } catch {
      // Ignorar errores de lectura de disco
    }
  }

  let queryEntries = 0;
  let queryBytes = 0;

  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const cacheKeys = allKeys.filter((k) => k.startsWith(QUERY_CACHE_PREFIX));
    if (cacheKeys.length > 0) {
      const pairs = await AsyncStorage.multiGet(cacheKeys);
      for (const [k, v] of pairs) {
        if (v !== null) {
          queryEntries += 1;
          queryBytes += k.length + v.length;
        }
      }
    }
  } catch {
    // Ignorar errores de AsyncStorage
  }

  const totalBytes = videoBytes + queryBytes;
  const formattedSize = formatBytes(totalBytes);
  const videoLabel =
    videoCount === 1 ? '1 video guardado' : `${videoCount} videos guardados`;
  const summaryLabel = `${videoLabel} · ${formattedSize} en caché`;

  return {
    videoCount,
    videoBytes,
    queryEntries,
    queryBytes,
    totalBytes,
    formattedSize,
    summaryLabel,
  };
}

/**
 * Borra la carpeta de videos cacheados, limpia las claves de caché de queries en AsyncStorage
 * y limpia la memoria del QueryClient sin cerrar la sesión JWT ni borrar preferencias.
 */
export async function clearDeviceCache(queryClient?: QueryClient): Promise<void> {
  if (Platform.OS !== 'web') {
    try {
      const dir = getVideoCacheDirectory();
      if (dir.exists) {
        dir.delete();
      }
    } catch {
      // Ignorar si la carpeta ya no existe
    }
  }

  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const cacheKeys = allKeys.filter((k) => k.startsWith(QUERY_CACHE_PREFIX));
    if (cacheKeys.length > 0) {
      await AsyncStorage.multiRemove(cacheKeys);
    }
  } catch {
    // Ignorar errores de limpieza en AsyncStorage
  }

  if (queryClient) {
    queryClient.clear();
  }
}
