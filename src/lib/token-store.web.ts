// The web version is for previews and tests. Scripts on the page can read this storage, so use a
// cookie they can't read if you publish a web app.
const key = 'session-token';

export const loadToken = async (): Promise<string | null> => sessionStorage.getItem(key);

export const saveToken = async (token: string) => sessionStorage.setItem(key, token);

export const deleteToken = async () => sessionStorage.removeItem(key);
