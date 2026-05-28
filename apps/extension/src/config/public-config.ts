const publicBackendOrigin = import.meta.env.WXT_PUBLIC_BACKEND_ORIGIN ?? 'http://localhost:3000';
const publicBuildVersion = import.meta.env.WXT_PUBLIC_EXTENSION_BUILD_VERSION ?? '0.0.0';

export const publicConfig = {
  backendOrigin: publicBackendOrigin,
  extensionBuildVersion: publicBuildVersion,
} as const;
