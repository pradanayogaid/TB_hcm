const TOKEN_KEY = 'tb_applicant_token';
const PENDING_KEY = 'tb_pending_job';

export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const setToken = token => sessionStorage.setItem(TOKEN_KEY, token);
export const clearSession = () => {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(PENDING_KEY);
};
export const getPendingJob = () => sessionStorage.getItem(PENDING_KEY);
export const setPendingJob = code => sessionStorage.setItem(PENDING_KEY, code);
export const clearPendingJob = () => sessionStorage.removeItem(PENDING_KEY);
