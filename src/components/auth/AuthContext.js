import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import {
    USER_STORAGE_KEY,
    clearAuthStorage,
    getAccessToken,
    getRefreshToken,
    isAccessTokenExpired,
    isRefreshTokenExpired,
    setAuthTokens,
} from '../../utils/authTokens';
import {
    refreshAccessToken,
    revokeSessionOnServer,
    setupHttpInterceptors,
} from '../../services/httpInterceptor';

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [accessToken, setAccessToken] = useState(null);
    const [refreshToken, setRefreshToken] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setupHttpInterceptors();

        let isMounted = true;

        const initAuth = async () => {
            const storedUser = localStorage.getItem(USER_STORAGE_KEY);
            if (!storedUser) {
                clearAuthStorage();
                if (isMounted) setLoading(false);
                return;
            }

            try {
                const parsedUser = JSON.parse(storedUser);
                const currentAccessToken = getAccessToken();
                const currentRefreshToken = getRefreshToken();

                if (currentAccessToken && !isAccessTokenExpired()) {
                    if (isMounted) {
                        setUser(parsedUser);
                        setAccessToken(currentAccessToken);
                        setRefreshToken(currentRefreshToken);
                    }
                } else if (currentRefreshToken && !isRefreshTokenExpired()) {
                    try {
                        const newAccessToken = await refreshAccessToken();
                        if (isMounted) {
                            setUser(parsedUser);
                            setAccessToken(newAccessToken);
                            setRefreshToken(getRefreshToken());
                        }
                    } catch (refreshErr) {
                        clearAuthStorage();
                        if (isMounted) {
                            setUser(null);
                            setAccessToken(null);
                            setRefreshToken(null);
                        }
                    }
                } else {
                    clearAuthStorage();
                    if (isMounted) {
                        setUser(null);
                        setAccessToken(null);
                        setRefreshToken(null);
                    }
                }
            } catch (error) {
                console.error("Failed to parse stored user data:", error);
                clearAuthStorage();
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        initAuth();

        const handleTokensUpdated = (event) => {
            setAccessToken(event?.detail?.accessToken || getAccessToken());
            setRefreshToken(event?.detail?.refreshToken || getRefreshToken());
        };

        const handleAuthLogout = () => {
            setUser(null);
            setAccessToken(null);
            setRefreshToken(null);
        };

        const handleStorageSync = (event) => {
            if (
                event.key === USER_STORAGE_KEY ||
                event.key === 'accessToken' ||
                event.key === 'refreshToken' ||
                event.key === null
            ) {
                const syncedUser = localStorage.getItem(USER_STORAGE_KEY);
                const syncedAccess = getAccessToken();
                const syncedRefresh = getRefreshToken();
                if (!syncedUser || !syncedAccess) {
                    setUser(null);
                    setAccessToken(null);
                    setRefreshToken(null);
                } else {
                    try {
                        setUser(JSON.parse(syncedUser));
                        setAccessToken(syncedAccess);
                        setRefreshToken(syncedRefresh);
                    } catch (err) {
                        setUser(null);
                    }
                }
            }
        };

        window.addEventListener('auth:tokens-updated', handleTokensUpdated);
        window.addEventListener('auth:logout', handleAuthLogout);
        window.addEventListener('storage', handleStorageSync);

        return () => {
            isMounted = false;
            window.removeEventListener('auth:tokens-updated', handleTokensUpdated);
            window.removeEventListener('auth:logout', handleAuthLogout);
            window.removeEventListener('storage', handleStorageSync);
        };
    }, []);

    const login = useCallback((userData, tokenPayload = null) => {
        const source = tokenPayload || userData || {};
        const nextAccessToken = source.accessToken || userData?.accessToken || null;
        const nextRefreshToken = source.refreshToken || userData?.refreshToken || null;

        const cleanUser = { ...(userData || {}) };
        delete cleanUser.accessToken;
        delete cleanUser.refreshToken;
        delete cleanUser.expiresIn;
        delete cleanUser.refreshExpiresIn;
        delete cleanUser.accessTokenExpiresAt;
        delete cleanUser.refreshTokenExpiresAt;

        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(cleanUser));

        if (nextAccessToken || nextRefreshToken) {
            setAuthTokens({
                accessToken: nextAccessToken,
                refreshToken: nextRefreshToken,
                expiresIn: source.expiresIn ?? userData?.expiresIn,
                refreshExpiresIn: source.refreshExpiresIn ?? userData?.refreshExpiresIn,
                accessTokenExpiresAt:
                    source.accessTokenExpiresAt ?? userData?.accessTokenExpiresAt,
                refreshTokenExpiresAt:
                    source.refreshTokenExpiresAt ?? userData?.refreshTokenExpiresAt,
            });
        }

        setUser(cleanUser);
        setAccessToken(nextAccessToken);
        setRefreshToken(nextRefreshToken);
    }, []);

    const logout = useCallback(async () => {
        const currentRefreshToken = getRefreshToken();
        const currentAccessToken = getAccessToken();

        clearAuthStorage();
        setUser(null);
        setAccessToken(null);
        setRefreshToken(null);

        await revokeSessionOnServer(currentRefreshToken, currentAccessToken);
    }, []);

    const refreshSession = useCallback(async () => {
        const newToken = await refreshAccessToken();
        setAccessToken(newToken);
        setRefreshToken(getRefreshToken());
        return newToken;
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                accessToken,
                refreshToken,
                login,
                logout,
                refreshSession,
                loading,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
