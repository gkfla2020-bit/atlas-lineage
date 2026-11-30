export declare const PRIVATE_VARS: string[];
export declare function publicEnv(): NodeJS.ProcessEnv;
export declare function publicEnv<E extends Record<string, string | undefined>>(env: E): Partial<E>;
export declare function servesPrivate(base: string): Promise<boolean>;
export declare function assertPublicServer(base: string): Promise<void>;
